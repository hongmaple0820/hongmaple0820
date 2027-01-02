import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  summarize,
  renderStatsCard,
  renderLangsCard,
  renderActivityGraphCard,
  renderContributionSnakeCard
} from "./profile-stats.mjs";

const fixture = {
  data: {
    user: {
      login: "hongmaple0820", name: "鸿枫", followers: { totalCount: 15 }, repositories: { totalCount: 30 },
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: 1831,
          weeks: [
            { contributionDays: [{ date: "2026-01-01", contributionCount: 3 }, { date: "2026-01-02", contributionCount: 0 }] },
            { contributionDays: [{ date: "2026-01-03", contributionCount: 5 }, { date: "2026-01-04", contributionCount: 2 }] }
          ]
        }
      },
      repoList: {
        nodes: [
          { name: "a", stargazerCount: 80, forkCount: 4, isFork: false, isPrivate: false, languages: { edges: [{ size: 700, node: { name: "TypeScript" } }, { size: 300, node: { name: "Shell" } }] } },
          { name: "b", stargazerCount: 20, forkCount: 1, isFork: false, isPrivate: false, languages: { edges: [{ size: 600, node: { name: "TypeScript" } }, { size: 400, node: { name: "Rust" } }] } },
          { name: "fork", stargazerCount: 999, forkCount: 99, isFork: true, isPrivate: false, languages: { edges: [{ size: 9999, node: { name: "Python" } }] } }
        ]
      }
    }
  }
};

test("summarize folds real GitHub data and ignores forks", () => {
  const s = summarize(fixture);
  assert.equal(s.followers, 15);
  assert.equal(s.publicRepos, 30);
  assert.equal(s.stars, 100);
  assert.equal(s.forks, 5);
  assert.equal(s.contributions, 1831);
  assert.equal(s.activeDays, 3);
  assert.equal(s.longestStreak, 2);
  assert.equal(s.recentDays.length, 4);
  assert.equal(s.gridDays.length, 4);
  assert.equal(s.languages[0].name, "TypeScript");
  assert.equal(s.languages[0].pct, 65);
  assert.equal(s.languages.find(l => l.name === "Python"), undefined);
  assert.ok(Math.abs(s.languages.reduce((a, l) => a + l.pct, 0) - 100) < 0.11);
});

test("stats card is self-hosted, accessible and shows real numbers", () => {
  const s = summarize(fixture), svg = renderStatsCard(s);
  assert.match(svg, /^<svg /);
  assert.match(svg, /viewBox="0 0 600 264"/);
  assert.match(svg, /<title id="title">/);
  assert.match(svg, />1831</);
  assert.match(svg, />100</);
  assert.match(svg, /@media\(prefers-reduced-motion:reduce\)/);
  assert.doesNotMatch(svg, /<script|vercel\.app|https?:\/\/(?!www\.w3\.org)/);
  for (const m of svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="7" height="([\d.]+)"/g)) {
    assert.ok(Number(m[2]) >= 0 && Number(m[2]) + Number(m[3]) <= 104, "sparkline bar out of chart area");
  }
});

test("languages card renders every language with color and percent", () => {
  const s = summarize(fixture), svg = renderLangsCard(s);
  assert.match(svg, /TypeScript/);
  assert.match(svg, /65\.0%/);
  assert.match(svg, /Rust/);
  assert.match(svg, /20\.0%/);
  assert.match(svg, /Shell/);
  assert.match(svg, /15\.0%/);
  assert.match(svg, /#3178c6/);
  assert.doesNotMatch(svg, /<script|fonts\.googleapis/);
});

test("activity graph and contribution snake cards are self-hosted animated SVGs", () => {
  const s = summarize(fixture);
  const act = renderActivityGraphCard(s);
  assert.match(act, /viewBox="0 0 1200 320"/);
  assert.match(act, /自托管贡献曲线/);
  assert.match(act, /峰值 5/);
  assert.match(act, /<animate/);
  assert.doesNotMatch(act, /<script|vercel\.app|raw\.githubusercontent/);

  const snake = renderContributionSnakeCard(s);
  assert.match(snake, /viewBox="0 0 1200 240"/);
  assert.match(snake, /52 周真实代码足迹/);
  assert.match(snake, /<animateMotion/);
  assert.doesNotMatch(snake, /<script|vercel\.app|raw\.githubusercontent/);
});

test("empty language list does not throw", () => {
  const s = summarize({ user: { login: "x", name: "x", repositories: { nodes: [] }, contributionsCollection: { contributionCalendar: { weeks: [], totalContributions: 0 } } } });
  assert.equal(s.languages.length, 0);
  assert.match(renderLangsCard(s), /^<svg /);
  assert.match(renderActivityGraphCard(s), /^<svg /);
  assert.match(renderContributionSnakeCard(s), /^<svg /);
});

async function collectSvgs(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) files.push(...await collectSvgs(full));
    else if (e.name.endsWith(".svg")) files.push(full);
  }
  return files;
}

test("all local SVG assets avoid unescaped ampersands and scripts", async () => {
  const files = await collectSvgs(new URL("../assets", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
  assert.ok(files.length >= 20);
  const badAmpRe = /&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g;
  for (const file of files) {
    const txt = await readFile(file, "utf8");
    const bad = txt.match(badAmpRe) || [];
    assert.equal(bad.length, 0, `${file} contains unescaped '&': ${bad.length}`);
    assert.doesNotMatch(txt, /<script\b/i, `${file} must not contain script tags`);
  }
});
