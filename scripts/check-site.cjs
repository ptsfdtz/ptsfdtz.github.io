const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../public");
const origin = "https://ptsfdtz.github.io";
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const pages = fs.readdirSync(root, { recursive: true }).filter(file => file.endsWith(".html"));

for (const entry of [
  "index.html", "404.html", "about/index.html", "links/index.html", "repository/index.html",
  "archives/index.html", "tags/index.html", "categories/index.html", "books/index.html",
  "2024/10/31/hello-world/index.html",
]) assert.ok(fs.existsSync(path.join(root, entry)), "Missing " + entry);

assert.match(read("search.xml"), /项目索引/);
assert.match(read("search.xml"), /从这里开始/);
assert.match(read("index.html"), /https:\/\/ptsfdtz\.github\.io\/notes\//);
assert.match(read("repository/index.html"), /github\.com\/ptsfdtz\/LiteSync/);
assert.match(read("404.html"), /项目索引/);

const missing = new Set();
for (const page of pages) {
  const html = read(page);
  assert.doesNotMatch(html, /http:\/\/example\.com|John Doe|www\.qq\.com\/404|clientSecret/i, page);
  const base = new URL(page.split(path.sep).join("/"), origin);
  for (const [, raw] of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)) {
    if (/^(?:#|data:|mailto:|javascript:)/.test(raw)) continue;
    const url = new URL(raw, base);
    if (url.origin !== origin || url.pathname.startsWith("/notes/")) continue;
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    const file = path.resolve(root, rel);
    assert.ok(file === root || file.startsWith(root + path.sep), rel);
    if (!fs.existsSync(file) && !fs.existsSync(file + ".html")) missing.add(rel);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory() &&
        !fs.existsSync(path.join(file, "index.html"))) missing.add(rel + " index");
  }
}
assert.deepEqual([...missing], [], "Unresolved same-site links");
console.log(pages.length, "pages, local links, 404, search and metadata OK");
