import "./check-profile.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
const content = (file) => readFileSync("out/" + file, "utf8");
const home = content("index.html");
assert.match(home, /<h1[^>]*>Malay Raval<\/h1>/);
assert.match(home, /explain a payslip/);
assert.match(home, /Ask my desk\./);
assert.match(home, /Software developer.*Founder of Ledgion/);
assert.match(home, /href="#projects">See case studies/);
assert.ok(home.includes("/fonts/nunito-sans-latin.woff2"));
const nunito = readFileSync("out/fonts/nunito-sans-latin.woff2");
assert.equal(nunito.subarray(0, 4).toString(), "wOF2");
assert.ok(nunito.byteLength < 60_000);
assert.match(content("fonts/nunito-sans-OFL.txt"), /SIL Open Font License/);
assert.match(home, /Jamnagar, India/);
const profile = JSON.parse(home.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
assert.equal(profile["@type"], "ProfilePage");
assert.equal(profile.mainEntity.name, "Malay Raval");
assert.equal(profile.mainEntity.url, "https://malayraval.com/");
assert.equal(profile.mainEntity.sameAs.length, 2);
assert.match(home, /href="\/labs\/#keyking"/);
assert.match(home, /id="featured-lab"/);
assert.doesNotMatch(home, /class="studio"|letter-contact/);
assert.equal(profile.mainEntity.image, undefined);
for (const file of ["malay-seated.webp", "malay-standing.webp", "malay-raval.webp"]) {
  assert.ok(!existsSync("out/" + file), "Unexpected personal photo: " + file);
}
assert.match(home, /KeyKing Desktop Priority Routing screen/);
assert.doesNotMatch(home, /class="mini-trace"/);
for (const [slug, id, note] of [
  ["keyking", "keyking", "keyking-provider-failover"],
  ["ledgion-hrms", "attendance", "from-attendance-to-payroll"],
]) {
  assert.ok(content("projects/" + slug + "/index.html").includes('href="/notes/' + note + '/"'));
  assert.ok(content("notes/" + note + "/index.html").includes("<h1"));
  assert.ok(content("projects/" + slug + "/index.html").includes('href="/labs/#' + id + '"'));
  assert.ok(content("labs/index.html").includes('id="' + id + '"'));
}
assert.match(home, /malay@ledgion\.in/);
assert.match(home, /https:\/\/malayraval\.com\/social\.png/);
const slugs = ["keyking", "marshell", "ledgion-hrms", "ledgion-campus", "synapse"];
assert.match(home, /class="signature" role="img" aria-label="Malay Raval"/);
assert.equal((home.match(/class="link-preview-card"/g) || []).length, 3);
assert.equal((home.match(/class="close-up close-up-[a-z-]+"/g) || []).length, slugs.length);
for (const slug of slugs) {
  assert.ok(home.includes("/projects/" + slug + "/"), "Missing project link: " + slug);
  const study = content("projects/" + slug + "/index.html");
  for (const section of ["The problem", "My role", "Design decision", "study-crop", "What shipped"]) {
    assert.ok(study.includes(section), slug + " missing " + section);
  }
  const asset = "/project-screens/" + slug + ".webp";
  assert.ok(home.includes(asset), "Missing project card screenshot: " + slug);
  assert.ok(content("projects/" + slug + "/index.html").includes('href="' + asset + '"'));
  const image = readFileSync("out" + asset);
  assert.equal(image.subarray(8, 12).toString(), "WEBP");
  assert.ok(image.byteLength < 250_000, "Oversized project image: " + slug);
  const logo = "/project-logos/" + slug + ".webp";
  assert.ok(home.includes(logo), "Missing card logo: " + slug);
  assert.ok(content("projects/" + slug + "/index.html").includes(logo), "Missing detail logo: " + slug);
  assert.equal(readFileSync("out" + logo).subarray(8, 12).toString(), "WEBP");
  assert.ok(content("sitemap.xml").includes("https://malayraval.com/projects/" + slug + "/"));
}
assert.match(content("projects/marshell/index.html"), /https:\/\/github\.com\/Marshell-Workspace\/Marshell/);
assert.match(content("notes/index.html"), /Build notes/i);
assert.match(home, /href="\/labs\/"/);
assert.match(home, /href="\/now\/"/);
assert.doesNotMatch(home, /Try KeyKing failover|Both unavailable|Provider scenario/);
assert.match(content("labs/index.html"), /From raw punches to review/);
assert.match(content("labs/index.html"), /Both unavailable/);
assert.match(content("now/index.html"), /<time dateTime="2026-12-11"/i);
assert.match(content("now/index.html"), /Ledgion/);
for (const format of ["Ship notes", "Deep dives"]) assert.ok(content("notes/index.html").includes(format));
for (const slug of ["keyking-provider-failover", "portfolio-preview-motion"]) {
  assert.ok(content("notes/index.html").includes("/notes/" + slug + "/"));
  assert.ok(content("notes/" + slug + "/index.html").includes('rel="canonical" href="https://malayraval.com/notes/' + slug + '/"'));
  assert.ok(content("sitemap.xml").includes("https://malayraval.com/notes/" + slug + "/"));
}
for (const route of ["labs", "now"]) {
  assert.ok(content("sitemap.xml").includes("https://malayraval.com/" + route + "/"));
}
for (const slug of ["one-local-gateway", "from-attendance-to-payroll"]) {
  assert.ok(home.includes("/notes/" + slug + "/"), "Missing note link: " + slug);
  assert.match(content("notes/" + slug + "/index.html"), /Explore/);
  assert.ok(content("sitemap.xml").includes("https://malayraval.com/notes/" + slug + "/"));
}
assert.match(content("404.html"), /Page not found/);
assert.match(content("robots.txt"), /https:\/\/malayraval\.com\/sitemap\.xml/);
assert.match(content("_headers"), /X-Content-Type-Options: nosniff/);
assert.equal(readFileSync("out/social.png").subarray(1,4).toString(),"PNG");
console.log("Static export OK: home, projects, notes, labs, now, 404, SEO, and headers.");

for (const entry of [home, content("about/index.html")]) assert.ok(entry.includes('href="/labs/#ask-malay"'));
assert.match(content("labs/index.html"), /id="ask-malay"/);
for (const page of [home, content("about/index.html"), content("labs/index.html")]) {
  assert.doesNotMatch(page, /Powered by KeyKing SDK|generativelanguage\.googleapis|x-goog-api-key|ASK_GEMINI_API_KEY|ASK_MERCURY_API_KEY|api\.inceptionlabs\.ai|ASK_MERCURY_TEST_KEY/i);
}
assert.ok(!existsSync("out/ask-malay-demo.js"));
assert.match(content("labs/index.html"), /Mock providers/);

assert.match(content("labs/index.html"), /Checking chat availability/);
assert.doesNotMatch(content("labs/index.html"), /SDK runs locally|Use live AI|ask-malay-demo\.js/);
