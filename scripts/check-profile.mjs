import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const origin = "https://malayraval.com";
const html = (path) => readFileSync("out" + path + "index.html", "utf8");
const metadata = (source) => JSON.parse(
  source.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1],
);
const sitemap = readFileSync("out/sitemap.xml", "utf8");
const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), ([, url]) => url);
const about = html("/about/");
const home = html("/");
const person = metadata(home).mainEntity;

assert.equal(person["@type"], "Person");
assert.equal(person["@id"], origin + "/#person");
assert.equal(person.name, "Malay Raval");
assert.deepEqual(person.sameAs, [
  "https://github.com/Malaybhai11",
  "https://www.linkedin.com/in/malay-raval-2708b8307/",
]);
assert.deepEqual(metadata(about).mainEntity, person);
assert.equal(metadata(about)["@type"], "ProfilePage");
assert.equal(metadata(about).url, origin + "/about/");
assert.match(about, /<h1[^>]*>Malay Raval<\/h1>/);
assert.match(about, /software developer from Jamnagar, India/);
assert.equal(urls.filter((url) => url === origin + "/about/").length, 1);
assert.ok(about.includes('href="/"'));
for (const profile of person.sameAs) {
  assert.ok(about.includes('href="' + profile + '"'));
}
for (const path of [
  "/projects/ledgion-hrms/", "/projects/ledgion-campus/", "/projects/keyking/", "/projects/marshell/",
  "/notes/from-attendance-to-payroll/", "/notes/keyking-provider-failover/",
]) {
  assert.ok(about.includes('href="' + path + '"'), "Missing proof link: " + path);
  assert.ok(urls.includes(origin + path));
}
for (const url of urls) {
  const path = new URL(url).pathname;
  const page = html(path);
  assert.doesNotMatch(page, /malay-(?:raval|standing|seated)\.webp/, "Personal image reference on " + path);
  assert.ok(page.includes('rel="canonical" href="' + url + '"'), "Missing canonical: " + path);
  assert.match(page, /<footer\b[^>]*>.*?href="\/about\/".*?<\/footer>/s);
  if (/^\/notes\/[^/]+\/$/.test(path)) {
    const article = metadata(page);
    assert.equal(article["@type"], "BlogPosting");
    assert.equal(article.url, url);
    assert.equal(article.author["@id"], person["@id"]);
    assert.equal(article.author.name, person.name);
    assert.match(page, /<article>.*?<a[^>]*href="\/about\/"[^>]*>Malay Raval<\/a>/s);
    assert.equal(article.datePublished, page.match(/<time datetime="([^"]+)"/i)?.[1]);
  }
}
console.log("Profile export OK: shared identity, proof links, canonical URLs and note bylines.");
