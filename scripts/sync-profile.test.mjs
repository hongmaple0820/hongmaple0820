import test from "node:test";
import assert from "node:assert/strict";
import { escapeHtml, renderProfileReadme, renderWorkTable, replaceManagedBlock, validateWorksPayload } from "./sync-profile.mjs";

function work(id, group) {
  return {
    id, name: "Project " + id, group: group || "flagship", badge: "v1.0",
    category: "Developer tool", tagline: "A real project description.",
    siteUrl: "https://example.com/" + id, githubUrl: "https://github.com/example/" + id,
    screenshotUrl: "https://example.com/" + id + ".webp", screenshotAlt: id + " product preview",
    tags: ["Open source", "Tools"], stats: [{ value: "3", label: "features" }]
  };
}
function payload(works) {
  return { ok: true, source: "scale-os", schemaVersion: "1.0", works };
}
const template = [
  "# Profile",
  "<!-- WORKS:FEATURED:START -->", "old featured block", "<!-- WORKS:FEATURED:END -->",
  "## Online",
  "<!-- WORKS:ONLINE:START -->", "old online block", "<!-- WORKS:ONLINE:END -->"
].join("\n");

test("escapes HTML text and attributes", () => {
  assert.equal(escapeHtml('<script a="b">x & y</script>'), "&lt;script a=&quot;b&quot;&gt;x &amp; y&lt;/script&gt;");
});
test("validates schema, HTTPS URLs and unique ids", () => {
  assert.equal(validateWorksPayload(payload([work("one")])).works.length, 1);
  assert.throws(() => validateWorksPayload(payload([work("same"), work("same", "online")])), /Duplicate work id/);
  const bad = work("bad"); bad.siteUrl = "javascript:alert(1)";
  assert.throws(() => validateWorksPayload(payload([bad])), /must use HTTPS/);
});
test("renders real preview, source, issues and dynamic repository badges", () => {
  const html = renderWorkTable([work("one")]);
  assert.match(html, /example\.com\/one\.webp/);
  assert.match(html, /github\.com\/example\/one\/issues/);
  assert.match(html, /github\/stars\/example\/one/);
  assert.match(html, /github\/last-commit\/example\/one/);
});
test("replaces only managed sections and sorts curated featured works", () => {
  const data = payload([
    work("maple-skills", "opensource"), work("scale-engine", "opensource"),
    work("memloom"), work("magpie-plugin-pack", "opensource"),
    work("atlas", "online"), work("chessverse", "online"), work("maplesky", "online")
  ]);
  const result = renderProfileReadme(template, data);
  assert.ok(result.indexOf("Project scale-engine") < result.indexOf("Project maple-skills"));
  assert.match(result, /Project atlas/);
  assert.doesNotMatch(result, /old featured block|old online block/);
});
test("rejects emoji and missing marker pairs", () => {
  for (const glyph of ["🚀", "👩‍💻", "🇸🇬", "©️"]) {
    const bad = work("bad"); bad.tagline = "Bad copy " + glyph;
    assert.throws(() => validateWorksPayload(payload([bad])), /emoji/);
  }
  assert.throws(() => replaceManagedBlock("# no markers", "WORKS:FEATURED", "x"), /marker pair/);
});

test("escapes every rendered field and keeps untrusted text out of HTML", () => {
  const item = work("safe");
  item.name = '<img src=x onerror="alert(1)">';
  item.tagline = "<script>alert(1)</script>";
  item.screenshotAlt = '" onerror="alert(1)';
  item.tags = ["<b>unsafe</b>"];
  const html = renderWorkTable([item]);
  assert.ok(html.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'));
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(html.includes('&quot; onerror=&quot;alert(1)'));
  assert.doesNotMatch(html, /<script>|<img src=x onerror=/);
});

test("rejects empty catalogs, incomplete groups and malformed marker layouts", () => {
  assert.throws(() => validateWorksPayload(payload([])), /empty/);
  const incomplete = payload([work("one"), work("two"), work("three")]);
  assert.throws(() => renderProfileReadme(template, incomplete), /catalog is incomplete/);
  assert.throws(() => replaceManagedBlock("<!-- X:START -->a<!-- X:END --><!-- X:START -->b", "X", "x"), /exactly one marker pair/);
  assert.throws(() => replaceManagedBlock("<!-- X:END --><!-- X:START -->", "X", "x"), /order is invalid/);
});

test("preserves all content outside the two generated portfolio blocks", () => {
  const source = "# Intro\nkeep this\n" + template + "\n# Footer\nkeep that";
  const data = payload([
    work("scale-engine"), work("memloom"), work("maple-os"), work("maple-skills"),
    work("online-a", "online"), work("online-b", "online"), work("online-c", "online")
  ]);
  const result = renderProfileReadme(source, data);
  assert.ok(result.startsWith("# Intro\nkeep this\n"));
  assert.ok(result.endsWith("\n# Footer\nkeep that"));
});

test("rejects non-HTTPS screenshots and malformed tag/stat entries", () => {
  const badScreenshot = work("bad-shot");
  badScreenshot.screenshotUrl = "http://example.com/preview.webp";
  assert.throws(() => validateWorksPayload(payload([badScreenshot])), /must use HTTPS/);
  const badTag = work("bad-tag");
  badTag.tags = [" "];
  assert.throws(() => validateWorksPayload(payload([badTag])), /invalid tag/);
  const badStat = work("bad-stat");
  badStat.stats = [{ value: 3, label: "features" }];
  assert.throws(() => validateWorksPayload(payload([badStat])), /invalid stat/);
});

