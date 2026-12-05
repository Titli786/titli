// Build script for Cloudflare Pages (build command: node build.js, output folder: dist)
// It copies the website into "dist", joins every product and review file into lists,
// adds the SEO and marketing tags from the admin panel, and makes one page per
// product and category so Google can find them (plus sitemap.xml and robots.txt).
const fs = require("fs");
const path = require("path");

const out = "dist";
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "data"), { recursive: true });

const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { if (fs.existsSync(f)) console.warn("Skipping broken file:", f, e.message); return d; } };
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clip = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };

for (const f of ["style.css", "app.js"]) if (fs.existsSync(f)) fs.copyFileSync(f, path.join(out, f));
for (const dir of ["admin", "images"]) if (fs.existsSync(dir)) fs.cpSync(dir, path.join(out, dir), { recursive: true });

// ---------- Data ----------
const readDir = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => { const o = readJSON(path.join(dir, f), null); if (o) o.slug = o.slug || f.replace(/\.json$/, ""); return o; }).filter(Boolean)
    : [];

const products = readDir("content/products").sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
const reviews = readDir("content/reviews")
  .filter((r) => r.approved === true && r.product && r.text)
  .map(({ product, name, city, rating, text, date }) => ({ product, name, city, rating: Math.max(1, Math.min(5, Math.round(+rating || 5))), text, date }))
  .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
const store = readJSON("content/settings/store.json", {});
const cats = readJSON("content/settings/categories.json", { categories: [] });
const seo = readJSON("content/settings/seo.json", {});
const mk = readJSON("content/settings/marketing.json", {});

const siteUrl = String(seo.siteUrl || "https://titli-bg0.pages.dev").replace(/\/+$/, "");
const brand = store.name || "Titli";
const suffix = seo.titleSuffix ?? ` | ${brand}`;

const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.writeFileSync(path.join(out, f), s); };
write("data/products.json", JSON.stringify(products));
write("data/reviews.json", JSON.stringify(reviews));
write("data/store.json", JSON.stringify(store));
write("data/categories.json", JSON.stringify(cats));
write("data/seo.json", JSON.stringify(seo));

// ---------- Marketing tags (only well-formed IDs are used) ----------
const ok = (v, re) => (re.test(String(v || "").trim()) ? String(v).trim() : "");
const ids = {
  metaPixel: ok(mk.metaPixelId, /^\d{6,20}$/),
  ga4: ok(mk.googleAnalyticsId, /^G-[A-Z0-9]{4,15}$/i),
  ads: ok(mk.googleAdsId, /^AW-\d{5,15}$/i),
  adsLabel: ok(mk.googleAdsConversionLabel, /^[\w-]{4,40}$/),
  gtm: ok(mk.googleTagManagerId, /^GTM-[A-Z0-9]{4,12}$/i),
  tiktok: ok(mk.tiktokPixelId, /^[A-Z0-9]{10,30}$/i),
  gVerify: ok(mk.googleSiteVerification, /^[\w-]{10,100}$/),
  fbVerify: ok(mk.facebookDomainVerification, /^[\w-]{10,100}$/),
  bingVerify: ok(mk.bingSiteVerification, /^[\w-]{10,100}$/),
  pinVerify: ok(mk.pinterestVerification, /^[\w-]{10,100}$/),
};
write("data/marketing.json", JSON.stringify({ ...ids, customHeadCode: !!String(mk.customHeadCode || "").trim() }));

let tags = "";
if (ids.gVerify) tags += `<meta name="google-site-verification" content="${ids.gVerify}">\n`;
if (ids.fbVerify) tags += `<meta name="facebook-domain-verification" content="${ids.fbVerify}">\n`;
if (ids.bingVerify) tags += `<meta name="msvalidate.01" content="${ids.bingVerify}">\n`;
if (ids.pinVerify) tags += `<meta name="p:domain_verify" content="${ids.pinVerify}">\n`;
const gtagIds = [ids.ga4, ids.ads].filter(Boolean);
if (gtagIds.length) {
  tags += `<script async src="https://www.googletagmanager.com/gtag/js?id=${gtagIds[0]}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());${gtagIds.map((i) => `gtag('config','${i}');`).join("")}</script>\n`;
}
if (ids.ads && ids.adsLabel) tags += `<script>window.TITLI_ADS_CONVERSION='${ids.ads}/${ids.adsLabel}';</script>\n`;
if (ids.gtm) {
  tags += `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${ids.gtm}');</script>\n`;
}
if (ids.metaPixel) {
  tags += `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${ids.metaPixel}');fbq('track','PageView');</script>
<noscript><img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id=${ids.metaPixel}&ev=PageView&noscript=1"></noscript>\n`;
}
if (ids.tiktok) {
  tags += `<script>!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=d.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${ids.tiktok}');ttq.page();}(window,document,'ttq');</script>\n`;
}
// Extra code pasted by the store owner in the admin panel (only the owner can edit it).
if (String(mk.customHeadCode || "").trim()) tags += String(mk.customHeadCode).trim() + "\n";

// ---------- Pages ----------
const shell = fs.readFileSync("index.html", "utf8");
const defTitle = seo.siteTitle || `${brand} | Bras, Panties, Nightwear & Lingerie in Pakistan`;
const defDesc = seo.siteDescription || "Soft bras, panties, nightwear, lingerie and shapewear. Discreet packing and Cash on Delivery across Pakistan.";
const abs = (u) => (!u ? "" : /^https?:\/\//.test(u) ? u : siteUrl + (u.startsWith("/") ? u : "/" + u));
const shareImg = abs(seo.shareImage || (store.banners || []).find((b) => b.image)?.image || "");

function page(urlPath, { title, description, image, type = "website", jsonld = [] }) {
  const url = siteUrl + urlPath;
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    seo.keywords ? `<meta name="keywords" content="${esc(seo.keywords)}">` : "",
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:site_name" content="${esc(brand)}">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    image ? `<meta property="og:image" content="${esc(abs(image))}">` : "",
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">`,
    ...jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`),
  ].filter(Boolean).join("\n  ");
  return shell
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta name="description"[^>]*>/, "")
    .replace("<!-- seo -->", head)
    .replace("<!-- marketing -->", tags);
}

const orgLd = {
  "@context": "https://schema.org", "@type": "OnlineStore", name: brand, url: siteUrl + "/",
  ...(shareImg ? { image: shareImg } : {}),
  ...(store.phone ? { telephone: store.phone } : {}),
  sameAs: [store.instagram, store.facebook].filter(Boolean),
};
write("index.html", page("/", { title: seo.homeTitle || defTitle, description: seo.homeDescription || defDesc, image: shareImg, jsonld: [orgLd] }));

const urls = [{ loc: "/", pri: "1.0" }];
for (const c of cats.categories || []) {
  if (!c.slug) continue;
  const count = products.filter((p) => p.category === c.slug).length;
  write(`shop/${c.slug}/index.html`, page(`/shop/${c.slug}/`, {
    title: c.seoTitle || `${c.name}${suffix}`,
    description: c.seoDescription || clip(`Shop ${count} ${c.name.toLowerCase()} styles at ${brand}. ${(c.styles || []).slice(0, 4).join(", ")}. Discreet packing and Cash on Delivery across Pakistan.`, 158),
    image: c.image || shareImg,
  }));
  urls.push({ loc: `/shop/${c.slug}/`, pri: "0.8" });
}
for (const p of products) {
  const price = p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price;
  const rs = reviews.filter((r) => r.product === p.slug);
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.title, sku: p.slug,
    description: clip(p.description, 500), image: (p.images || []).map(abs),
    brand: { "@type": "Brand", name: brand },
    category: (cats.categories || []).find((c) => c.slug === p.category)?.name,
    offers: { "@type": "Offer", url: `${siteUrl}/p/${p.slug}/`, priceCurrency: "PKR", price: String(price || 0), availability: p.inStock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock" },
  };
  if (rs.length) {
    ld.aggregateRating = { "@type": "AggregateRating", ratingValue: (rs.reduce((t, r) => t + r.rating, 0) / rs.length).toFixed(1), reviewCount: rs.length };
    ld.review = rs.slice(0, 5).map((r) => ({ "@type": "Review", author: { "@type": "Person", name: r.name }, reviewRating: { "@type": "Rating", ratingValue: r.rating }, reviewBody: clip(r.text, 300), datePublished: r.date }));
  }
  write(`p/${p.slug}/index.html`, page(`/p/${p.slug}/`, {
    title: p.seoTitle || `${p.title}${suffix}`,
    description: p.seoDescription || clip(`${p.title}, ${store.currency || "Rs"} ${Number(price || 0).toLocaleString("en-PK")}. ${p.description}`, 158),
    image: (p.images || [])[0] || shareImg, jsonld: [ld],
  }));
  urls.push({ loc: `/p/${p.slug}/`, pri: "0.7", mod: p.date });
}

const today = new Date().toISOString().slice(0, 10);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(siteUrl + u.loc)}</loc><lastmod>${esc(/^\d{4}-\d{2}-\d{2}/.test(u.mod || "") ? u.mod.slice(0, 10) : today)}</lastmod><priority>${u.pri}</priority></url>`).join("\n")}
</urlset>
`);
write("robots.txt", `User-agent: *\nDisallow: /admin/\nDisallow: /api/\nSitemap: ${siteUrl}/sitemap.xml\n`);

console.log(`Built ${products.length} products, ${reviews.length} reviews, ${urls.length} pages into ${out}/`);
