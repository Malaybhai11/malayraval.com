import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const content = (file) => readFileSync("out/" + file, "utf8");
const home = content("index.html");
assert.match(home, /Software systems/);
assert.match(home, /malay@ledgion\.in/);
assert.match(home, /https:\/\/malayraval\.com\/social\.png/);
const slugs = ["keyking", "marshell", "ledgion-hrms", "ledgion-campus", "synapse"];
for (const slug of slugs) {
  assert.ok(home.includes("/projects/" + slug + "/"), "Missing project link: " + slug);
  assert.match(content("projects/" + slug + "/index.html"), /What I built/);
  assert.ok(content("sitemap.xml").includes("https://malayraval.com/projects/" + slug + "/"));
}
assert.match(content("404.html"), /Page not found/);
assert.match(content("robots.txt"), /https:\/\/malayraval\.com\/sitemap\.xml/);
assert.match(content("_headers"), /X-Content-Type-Options: nosniff/);
assert.equal(readFileSync("out/social.png").subarray(1,4).toString(),"PNG");
console.log("Static export OK: homepage, five project routes, 404, SEO, and headers.");
