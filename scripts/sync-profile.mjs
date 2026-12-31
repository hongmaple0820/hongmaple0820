import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { GAME_VAULT_URL, extractGameCountFromHtml, applyLiveGameCount } from "./live-metrics.mjs";

export const SOURCE_URL = "https://scale-os.hongmaple.top/api/works?group=all";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const README_PATH = resolve(ROOT, "README.md");
const GROUPS = new Set(["flagship", "opensource", "online"]);
const FEATURED_ORDER = ["scale-engine", "memloom", "maple-os", "maple-skills", "magpie-plugin-pack", "dsh-plugin-pack", "maple-strike"];
const ONLINE_ORDER = ["model-atlas", "maplesky", "chessverse", "ai-game-vault", "beacon-of-ash", "holiday-engine", "ai-news"];
const EMOJI = /(?:\p{Emoji_Presentation}|\p{Regional_Indicator}|\p{Emoji}\uFE0F|[#*0-9]\uFE0F?\u20E3)/u;
const MARKERS = { featured: "WORKS:FEATURED", online: "WORKS:ONLINE" };

export function escapeHtml(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function requireHttps(value, label, nullable = false) {
  if (nullable && value === null) return;
  let url;
  try { url = new URL(value); } catch { throw new TypeError(label + " must be an HTTPS URL"); }
  if (url.protocol !== "https:") throw new TypeError(label + " must use HTTPS");
}
export function validateWorksPayload(payload) {
  if (!payload || payload.ok !== true || payload.source !== "scale-os" || payload.schemaVersion !== "1.0") {
    throw new TypeError("Unexpected works API envelope");
  }
  if (!Array.isArray(payload.works) || payload.works.length === 0) throw new TypeError("Works list is empty");
  const seen = new Set();
  for (const [index, work] of payload.works.entries()) {
    const label = "works[" + index + "]";
    if (!work || typeof work !== "object" || typeof work.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(work.id)) {
      throw new TypeError(label + " has an invalid id");
    }
    if (seen.has(work.id)) throw new TypeError("Duplicate work id: " + work.id);
    seen.add(work.id);
    if (!GROUPS.has(work.group)) throw new TypeError(label + " has an invalid group");
    for (const field of ["name", "tagline", "category", "badge", "screenshotAlt"]) {
      if (typeof work[field] !== "string" || !work[field].trim() || EMOJI.test(work[field])) {
        throw new TypeError(label + "." + field + " is empty or contains emoji");
      }
    }
    requireHttps(work.siteUrl, label + ".siteUrl");
    requireHttps(work.screenshotUrl, label + ".screenshotUrl");
    requireHttps(work.githubUrl, label + ".githubUrl", true);
    if (!Array.isArray(work.tags) || !Array.isArray(work.stats)) throw new TypeError(label + " tags/stats must be arrays");
    for (const tag of work.tags) {
      if (typeof tag !== "string" || !tag.trim() || EMOJI.test(tag)) throw new TypeError(label + " has an invalid tag");
    }
    for (const stat of work.stats) {
      if (!stat || typeof stat.value !== "string" || typeof stat.label !== "string" || EMOJI.test(stat.value + stat.label)) {
        throw new TypeError(label + " has an invalid stat");
      }
    }
  }
  return payload;
}
function sortByPriority(items, order) {
  const rank = new Map(order.map((id, index) => [id, index]));
  return [...items].sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999));
}
function renderCard(work) {
  const site = escapeHtml(work.siteUrl);
  const titleUrl = escapeHtml(work.githubUrl || work.siteUrl);
  const screenshot = escapeHtml(work.screenshotUrl);
  const stats = [work.badge].concat(work.stats.slice(0, 3).map((item) => item.value + " " + item.label))
    .filter(Boolean).map((item) => "<code>" + escapeHtml(item) + "</code>").join(" ");
  const tags = work.tags.slice(0, 4).map(escapeHtml).join(" · ");
  const links = ['<a href="' + site + '">在线体验</a>'];
  const badges = [];
  if (work.githubUrl) {
    const source = escapeHtml(work.githubUrl);
    links.push('<a href="' + source + '">源代码</a>');
    const parsed = new URL(work.githubUrl);
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parsed.hostname === "github.com" && parts.length === 2) {
      const slug = escapeHtml(parts[0] + "/" + parts[1]);
      badges.push('<a href="' + source + '/stargazers"><img src="https://img.shields.io/github/stars/' + slug + '?style=flat-square&color=B74735&label=stars" alt="' + slug + ' GitHub stars" /></a>');
      badges.push('<img src="https://img.shields.io/github/last-commit/' + slug + '?style=flat-square&color=E17B4A&label=updated" alt="' + slug + ' latest commit" />');
      links.push('<a href="' + source + '/issues">反馈与讨论</a>');
    }
  }
  return [
    '    <td width="50%" valign="top">',
    '      <a href="' + site + '"><img src="' + screenshot + '" alt="' + escapeHtml(work.screenshotAlt) + '" width="100%" /></a>',
    '      <h3><a href="' + titleUrl + '">' + escapeHtml(work.name) + '</a></h3>',
    '      <p><strong>' + escapeHtml(work.category) + '</strong></p>',
    badges.length ? "      <p>" + badges.join(" ") + "</p>" : "",
    '      <p>' + escapeHtml(work.tagline) + '</p>',
    '      <p>' + stats + '</p>',
    '      <p><sub>' + tags + '</sub></p>',
    '      <p>' + links.join(" · ") + '</p>',
    "    </td>"
  ].filter(Boolean).join("\n");
}
export function renderWorkTable(works) {
  if (!Array.isArray(works) || works.length === 0) throw new TypeError("Cannot render an empty works list");
  const rows = [];
  for (let index = 0; index < works.length; index += 2) {
    const left = renderCard(works[index]);
    const right = works[index + 1] ? renderCard(works[index + 1]) : '    <td width="50%"></td>';
    rows.push("  <tr>\n" + left + "\n" + right + "\n  </tr>");
  }
  return ["<table>", ...rows, "</table>",
    "<p><sub>项目介绍、入口与预览素材同步自作者官网公开作品矩阵；项目细节以对应仓库与站点为准。</sub></p>"
  ].join("\n");
}
export function replaceManagedBlock(readme, marker, body) {
  const start = "<!-- " + marker + ":START -->";
  const end = "<!-- " + marker + ":END -->";
  if (readme.split(start).length !== 2 || readme.split(end).length !== 2) {
    throw new Error("Expected exactly one marker pair for " + marker);
  }
  const startIndex = readme.indexOf(start);
  const endIndex = readme.indexOf(end);
  if (endIndex < startIndex) throw new Error("Marker order is invalid for " + marker);
  return readme.slice(0, startIndex + start.length) + "\n" + body.trim() + "\n" + readme.slice(endIndex);
}
export function renderProfileReadme(readme, payload) {
  validateWorksPayload(payload);
  const featured = sortByPriority(payload.works.filter((work) => work.group !== "online"), FEATURED_ORDER);
  const online = sortByPriority(payload.works.filter((work) => work.group === "online"), ONLINE_ORDER);
  if (featured.length < 4 || online.length < 3) throw new Error("Works catalog is incomplete; profile was not changed");
  let next = replaceManagedBlock(readme, MARKERS.featured, renderWorkTable(featured));
  next = replaceManagedBlock(next, MARKERS.online, renderWorkTable(online));
  if (EMOJI.test(next)) throw new Error("Generated README contains emoji");
  return next;
}
async function main() {
  const response = await fetch(SOURCE_URL, {
    headers: { Accept: "application/json", "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error("Works API returned HTTP " + response.status);
  const type = response.headers.get("content-type") || "";
  if (!type.toLowerCase().includes("application/json")) throw new Error("Works API did not return JSON");
  let payload = validateWorksPayload(await response.json());
  const gamePage = await fetch(GAME_VAULT_URL, {
    headers: { Accept: "text/html", "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(20000)
  });
  if (!gamePage.ok) throw new Error("AI Game Vault returned HTTP " + gamePage.status);
  const gameCount = extractGameCountFromHtml(await gamePage.text());
  payload = applyLiveGameCount(payload, gameCount);
  console.log("Verified AI Game Vault count from live page title: " + gameCount);
  const readme = await readFile(README_PATH, "utf8");
  const next = renderProfileReadme(readme, payload);
  if (next === readme) {
    console.log("Profile README is current; checked " + payload.works.length + " works.");
    return;
  }
  await writeFile(README_PATH, next, "utf8");
  console.log("Updated profile README from " + payload.works.length + " canonical works.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
