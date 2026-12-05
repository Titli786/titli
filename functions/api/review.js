// Cloudflare Pages Function: POST /api/review
// Saves a customer's review into GitHub (content/reviews) as "approved: false".
// The store owner approves it in the admin panel (Reviews), then it shows on the site.
// Needs one secret in Cloudflare Pages > Settings > Variables and Secrets: GITHUB_TOKEN
// (a GitHub token that can write to this repository). Optional: GITHUB_REPO, GITHUB_BRANCH.
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const clean = (v, n) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "Bad request" }, 400); }
  if (b.website) return json({ ok: true }); // hidden field filled in: a spam bot

  const product = clean(b.product, 100).toLowerCase().replace(/[^a-z0-9-]/g, "");
  const name = clean(b.name, 40);
  const city = clean(b.city, 40);
  const text = String(b.text ?? "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, 1000);
  const rating = Math.round(Number(b.rating));
  if (!product || name.length < 2 || text.length < 5 || !(rating >= 1 && rating <= 5)) return json({ error: "Please add your name, a rating and a short review." }, 400);
  if (!env.GITHUB_TOKEN) return json({ error: "Reviews are not set up yet." }, 503);

  // Only accept reviews for products that exist on the site.
  try {
    const list = await (await fetch(new URL("/data/products.json", request.url))).json();
    if (!list.some((p) => p.slug === product)) return json({ error: "Unknown product." }, 400);
  } catch {}

  const date = new Date().toISOString();
  const id = `${date.slice(0, 10)}-${product}-${crypto.randomUUID().slice(0, 6)}`.slice(0, 120);
  const file = { product, name, city, rating, text, date: date.slice(0, 10), approved: false };
  const bytes = new TextEncoder().encode(JSON.stringify(file, null, 2) + "\n");
  let bin = "";
  bytes.forEach((x) => (bin += String.fromCharCode(x)));

  const repo = env.GITHUB_REPO || "Titli786/titli";
  const r = await fetch(`https://api.github.com/repos/${repo}/contents/content/reviews/${id}.json`, {
    method: "PUT",
    headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "user-agent": "titli-store-reviews", "content-type": "application/json" },
    body: JSON.stringify({ message: `New review for ${product} (waiting for approval)`, content: btoa(bin), branch: env.GITHUB_BRANCH || "main" }),
  });
  if (!r.ok) return json({ error: "Could not save the review." }, 502);
  return json({ ok: true });
}

export const onRequest = () => json({ error: "Use POST" }, 405);
