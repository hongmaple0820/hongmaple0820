import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { WORKS, ONLINE_WORKS, ALL_WORKS } from "../src/data/works-data.mjs";
import { getSeasonalAtmosphere } from "../src/engines/calendar.mjs";

const root = p => new URL(`../${p}`, import.meta.url);

test("HongMaple v8 Stage 1 engineering foundation & custom domain CNAME are configured", async () => {
  const pkg = JSON.parse(await readFile(root("package.json"), "utf8"));
  const cname = (await readFile(root("public/CNAME"), "utf8")).trim();
  const viteCfg = await readFile(root("vite.config.ts"), "utf8");

  assert.equal(cname, "blog.hongmaple.top");
  assert.ok(pkg.dependencies.react && pkg.dependencies["react-dom"] && pkg.dependencies.three);
  assert.ok(pkg.devDependencies.vite && pkg.devDependencies.typescript);
  assert.match(viteCfg, /base:\s*"\/"/);
});

test("Legacy 9 seasonal scenes, fireworks, synthetic WebAudio and portal SVGs are cleanly removed", () => {
  const removed = [
    "experience",
    "assets/portals",
    "assets/holiday-scene.svg",
    "scripts/holiday-theme.mjs",
    "scripts/holiday-theme.test.mjs",
    "scripts/fireworks.test.mjs",
    "scripts/experience.test.mjs",
    ".github/workflows/seasonal-theme.yml"
  ];
  for (const rel of removed) {
    assert.equal(existsSync(root(rel)), false, `${rel} should be removed in v8 Stage 1`);
  }
});

test("14-star works catalogue & neural voice audio assets are preserved intact", async () => {
  assert.equal(WORKS.length, 7);
  assert.equal(ONLINE_WORKS.length, 7);
  assert.equal(ALL_WORKS.length, 14);
  for (const file of [
    "public/audio/manifest.json",
    "public/audio/zh-summary2026.mp3",
    "public/audio/zh-outlook2027.mp3",
    "public/audio/zh-projects.mp3",
    "public/audio/en-summary2026.mp3",
    "public/audio/en-outlook2027.mp3",
    "public/audio/en-projects.mp3"
  ]) {
    assert.equal(existsSync(root(file)), true, `missing preserved voice asset: ${file}`);
  }
  const starMapJs = await readFile(root("src/engines/star-map-world.mjs"), "utf8");
  assert.match(starMapJs, /export function addStarMapWorld/);
  assert.match(starMapJs, /export function focusWorkInStarMap/);
  assert.match(starMapJs, /export function updateStarMapWorld/);
  assert.match(starMapJs, /export function disposeStarMapWorld/);
});

test("Invisible seasonal micro-atmosphere activates only on real holiday windows", () => {
  const regularDay = getSeasonalAtmosphere(new Date("2027-03-18T12:00:00+08:00"));
  assert.equal(regularDay.active, false);
  assert.equal(regularDay.id, "default");

  const newYear = getSeasonalAtmosphere(new Date("2027-01-01T12:00:00+08:00"));
  assert.equal(newYear.active, true);
  assert.equal(newYear.id, "newyear");
  assert.match(newYear.badgeZh, /元旦/);

  const spring = getSeasonalAtmosphere(new Date("2027-02-06T12:00:00+08:00"));
  assert.equal(spring.active, true);
  assert.equal(spring.id, "spring");
  assert.match(spring.badgeZh, /新春/);
});

test("Editorial Studio CSS, Now/Lab bar, Cmd+K palette and Works dual-view are wired", async () => {
  const css = await readFile(root("src/styles/studio.css"), "utf8");
  const worksPage = await readFile(root("src/pages/WorksPage.tsx"), "utf8");
  const cmdPalette = await readFile(root("src/components/CommandPalette.tsx"), "utf8");
  const nowBar = await readFile(root("src/components/NowLabBar.tsx"), "utf8");

  assert.match(css, /:root\[data-theme="dark"\]/);
  assert.match(css, /:root\[data-theme="light"\]/);
  assert.match(css, /--seasonal-accent-dark/);
  assert.match(worksPage, /works-view-cards/);
  assert.match(worksPage, /works-view-starmap/);
  assert.match(worksPage, /<StarMapStage \/>/);
  assert.match(cmdPalette, /data-testid="cmd-palette"/);
  assert.match(nowBar, /NOW_LAB/);
});
