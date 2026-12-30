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
