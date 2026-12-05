// Build script for Cloudflare Pages (build command: node build.js, output folder: dist)
// It copies the website into "dist" and joins every product file into one list.
const fs = require("fs");
const path = require("path");

const out = "dist";
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "data"), { recursive: true });

for (const f of ["index.html", "style.css", "app.js", "robots.txt"]) {
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(out, f));
}
for (const dir of ["admin", "images"]) {
  if (fs.existsSync(dir)) fs.cpSync(dir, path.join(out, dir), { recursive: true });
}

const prodDir = "content/products";
const products = fs
  .readdirSync(prodDir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => {
    try {
      const p = JSON.parse(fs.readFileSync(path.join(prodDir, f), "utf8"));
      p.slug = f.replace(/\.json$/, "");
      return p;
    } catch (e) {
      console.warn("Skipping broken product file:", f, e.message);
      return null;
    }
  })
  .filter(Boolean)
  .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

fs.writeFileSync(path.join(out, "data/products.json"), JSON.stringify(products));
for (const f of ["store.json", "categories.json"]) {
  fs.copyFileSync(path.join("content/settings", f), path.join(out, "data", f));
}
console.log(`Built ${products.length} products into ${out}/`);
