// Titli store: all pages are drawn here from /data/*.json (made by build.js from the admin panel's files)
(async function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  let S, CATS, FABRICS, P, SEO = {}, REV = [];
  try {
    const get = (f) => fetch(`/data/${f}.json`, { cache: "no-cache" }).then((r) => r.json());
    const opt = (f, d) => get(f).catch(() => d);
    const [store, cats, products, seo, reviews] = await Promise.all([get("store"), get("categories"), get("products"), opt("seo", {}), opt("reviews", [])]);
    S = store; CATS = cats.categories || []; FABRICS = cats.fabrics || []; P = products || []; SEO = seo || {}; REV = Array.isArray(reviews) ? reviews : [];
  } catch (e) {
    $("#view").innerHTML = `<p class="loading">Sorry, the shop could not load. Please refresh the page.</p>`;
    return;
  }

  const cur = S.currency || "Rs";
  const money = (n) => `${cur} ${Number(n || 0).toLocaleString("en-PK")}`;
  const priceNow = (p) => (p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price);
  const onSale = (p) => p.salePrice > 0 && p.salePrice < p.price;
  const off = (p) => Math.round((1 - p.salePrice / p.price) * 100);
  const catOf = (slug) => CATS.find((c) => c.slug === slug);
  const waLink = (text) => `https://wa.me/${String(S.whatsapp || "").replace(/\D/g, "")}${text ? "?text=" + encodeURIComponent(text) : ""}`;

  // ---------- Ads & analytics (Meta Pixel, Google, TikTok are added by build.js when set in the admin panel) ----------
  function track(ev, data = {}) {
    try {
      const fb = { view: "ViewContent", add: "AddToCart", checkout: "InitiateCheckout", order: "Purchase", search: "Search", wish: "AddToWishlist" }[ev];
      const ga = { view: "view_item", add: "add_to_cart", checkout: "begin_checkout", order: "purchase", search: "search", wish: "add_to_wishlist" }[ev];
      const value = Number(data.value || 0);
      if (window.fbq && fb) window.fbq("track", fb, { content_ids: data.ids || [], content_type: "product", value, currency: "PKR", ...(data.q ? { search_string: data.q } : {}) });
      if (window.gtag && ga) window.gtag("event", ga, { currency: "PKR", value, items: (data.ids || []).map((id) => ({ item_id: id })), ...(data.q ? { search_term: data.q } : {}) });
      if (ev === "order" && window.gtag && window.TITLI_ADS_CONVERSION) window.gtag("event", "conversion", { send_to: window.TITLI_ADS_CONVERSION, value, currency: "PKR" });
      if (window.ttq) { const tt = { view: "ViewContent", add: "AddToCart", checkout: "InitiateCheckout", order: "PlaceAnOrder", search: "Search", wish: "AddToWishlist" }[ev]; if (tt) window.ttq.track(tt, { value, currency: "PKR", contents: (data.ids || []).map((id) => ({ content_id: id })) }); }
    } catch {}
  }
  function pageView() {
    try { if (window.fbq) window.fbq("track", "PageView"); if (window.gtag) window.gtag("event", "page_view", { page_location: location.href, page_title: document.title }); if (window.ttq) window.ttq.page(); } catch {}
  }

  // ---------- SEO: page title & description for each page ----------
  const suffix = SEO.titleSuffix ?? ` | ${S.name}`;
  const clip = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; };
  function setMeta(title, desc) {
    document.title = title;
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement("meta"); m.name = "description"; document.head.appendChild(m); }
    m.content = desc || SEO.siteDescription || "";
  }
  function metaFor(a, b, c, d) {
    const def = SEO.siteTitle || `${S.name} | Bras, Panties, Nightwear & Lingerie in Pakistan`;
    if (!a) return [SEO.homeTitle || def, SEO.homeDescription];
    if (a === "p") { const p = P.find((x) => x.slug === b); return p ? [p.seoTitle || p.title + suffix, p.seoDescription || clip(p.description, 158)] : [def]; }
    if (a === "shop") {
      const cat = catOf(b);
      if (cat) return [cat.seoTitle || cat.name + suffix, cat.seoDescription];
      const names = { new: "New arrivals", best: "Best sellers", sale: "Sale" };
      if (c === "q") return [`Search: ${d}${suffix}`];
      return [names[b] ? names[b] + suffix : SEO.shopTitle || "All products" + suffix, SEO.shopDescription];
    }
    if (a === "size-guide") return [SEO.sizeGuideTitle || "Size guide & bra size calculator" + suffix, SEO.sizeGuideDescription];
    if (a === "faq") return [SEO.faqTitle || "FAQs" + suffix, SEO.faqDescription];
    if (a === "wishlist") return ["Your wishlist" + suffix];
    if (a === "page") return [({ shipping: "Shipping & delivery", exchange: "Exchange policy", privacy: "Privacy policy" }[b] || "Page") + suffix];
    return [def];
  }

  // ---------- Reviews (approved in the admin panel) ----------
  const revOf = (slug) => REV.filter((r) => r.product === slug);
  const avg = (rs) => (rs.length ? rs.reduce((t, r) => t + (+r.rating || 0), 0) / rs.length : 0);
  const stars = (n, label = true) => `<span class="stars" ${label ? `aria-label="${n.toFixed(1)} out of 5 stars"` : 'aria-hidden="true"'}><span style="width:${(n / 5) * 100}%">★★★★★</span>★★★★★</span>`;

  let cart = load("titli-cart", []).filter((i) => P.some((p) => p.slug === i.slug));
  let wish = load("titli-wish", []).filter((s) => P.some((p) => p.slug === s));
  let coupon = load("titli-coupon", null);

  // ---------- Shared pieces ----------
  const wingPh = (color) => `<div class="ph" style="background:${esc(color || "#f3e1e4")}"><svg viewBox="0 0 40 32" aria-hidden="true"><use href="#wing"/></svg></div>`;
  const img = (p, i = 0) => (p.images && p.images[i] ? `<img src="${esc(p.images[i])}" alt="${esc(p.title)}" loading="lazy">` : wingPh(catOf(p.category)?.color));
  const heart = (slug) => `<button class="heart ${wish.includes(slug) ? "on" : ""}" data-wish="${esc(slug)}" aria-label="Save to wishlist"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg></button>`;

  function card(p) {
    return `<article class="card">
      <a href="/p/${esc(p.slug)}/" class="card-img">${img(p)}${p.images && p.images[1] ? `<span class="alt">${img(p, 1)}</span>` : ""}</a>
      ${onSale(p) ? `<span class="tag sale">-${off(p)}%</span>` : p.isNew ? `<span class="tag">New</span>` : ""}
      ${p.inStock === false ? `<span class="tag out">Sold out</span>` : ""}
      ${heart(p.slug)}
      <div class="card-body">
        <p class="cat">${esc(catOf(p.category)?.name || "")}${p.style ? " · " + esc(p.style) : ""}</p>
        <h3><a href="/p/${esc(p.slug)}/">${esc(p.title)}</a></h3>
        ${revOf(p.slug).length ? `<p class="rate">${stars(avg(revOf(p.slug)))} <small>(${revOf(p.slug).length})</small></p>` : ""}
        <p class="price">${money(priceNow(p))}${onSale(p) ? ` <s>${money(p.price)}</s>` : ""}</p>
      </div>
    </article>`;
  }
  const row = (title, list, link) =>
    list.length
      ? `<section class="band"><div class="row-head"><h2>${title}</h2>${link ? `<a href="${link}">View all</a>` : ""}</div><div class="rail">${list.map(card).join("")}</div></section>`
      : "";

  // ---------- Pages ----------
  function home() {
    const banners = (S.banners || []).filter((b) => b.title);
    return `
    <section class="slider" aria-label="Featured">
      <div class="slides" id="slides">${banners
        .map(
          (b, i) => `<div class="slide" style="background:${esc(b.color || "#f8e6e9")}">
          <div class="slide-copy">
            <h1>${esc(b.title)}</h1>
            ${b.subtitle ? `<p>${esc(b.subtitle)}</p>` : ""}
            ${b.button ? `<a class="btn" href="${esc(b.link || "#shop")}">${esc(b.button)}</a>` : ""}
          </div>
          <div class="slide-art">${b.image ? `<img src="${esc(b.image)}" alt="" ${i ? 'loading="lazy"' : ""}>` : butterfly()}</div>
        </div>`
        )
        .join("")}</div>
      ${banners.length > 1 ? `<div class="dots">${banners.map((_, i) => `<button data-slide="${i}" aria-label="Banner ${i + 1}"></button>`).join("")}</div>` : ""}
    </section>

    <section class="band">
      <div class="row-head"><h2>Shop by category</h2></div>
      <div class="tiles">${CATS.map(
        (c) => `<a class="tile" href="/shop/${esc(c.slug)}/" style="background:${esc(c.color)}">
          ${c.image ? `<img src="${esc(c.image)}" alt="" loading="lazy">` : `<svg viewBox="0 0 40 32" aria-hidden="true"><use href="#wing"/></svg>`}
          <b>${esc(c.name)}</b><span>${P.filter((p) => p.category === c.slug).length} styles</span></a>`
      ).join("")}</div>
    </section>

    ${row("New arrivals", P.filter((p) => p.isNew).slice(0, 10), "#shop/new")}
    ${row("Best sellers", P.filter((p) => p.bestSeller).slice(0, 10), "#shop/best")}

    <section class="band fit">
      <div><h2>Find your perfect fit</h2><p>Most women wear the wrong bra size. Measure in one minute with our bra size calculator, or ask us on WhatsApp.</p>
      <a class="btn" href="#size-guide">Open size calculator</a></div>
      <div class="fabric-chips">${FABRICS.map((f) => `<a class="chip" href="#shop/all/fabric/${esc(f)}">${esc(f)}</a>`).join("")}</div>
    </section>

    ${row("On sale", P.filter(onSale).slice(0, 10), "#shop/sale")}
    ${REV.length ? `<section class="band"><div class="row-head"><h2>What our customers say</h2></div><div class="quotes">${REV.slice(0, 6).map((r) => { const p = P.find((x) => x.slug === r.product); return `<figure class="quote">${stars(+r.rating)}<blockquote>${esc(clip(r.text, 220))}</blockquote><figcaption><b>${esc(r.name)}</b>${r.city ? `, ${esc(r.city)}` : ""}${p ? ` · <a href="/p/${esc(p.slug)}/">${esc(p.title)}</a>` : ""}</figcaption></figure>`; }).join("")}</div></section>` : ""}
    ${faqBlock()}`;
  }

  function butterfly() {
    return `<svg viewBox="0 0 400 400" class="bfly" aria-hidden="true">
      <defs><linearGradient id="wA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4b6c2"/><stop offset="1" stop-color="#d9647f"/></linearGradient>
      <linearGradient id="wB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9d4c6"/><stop offset="1" stop-color="#e79a9f"/></linearGradient></defs>
      <circle cx="200" cy="200" r="160" fill="#fff" opacity=".45"/>
      <g class="wing-l"><path d="M198 200C160 120 80 90 70 140c-8 40 40 70 128 60Z" fill="url(#wA)"/><path d="M198 206c-70 4-110 40-96 72 14 30 66 10 96-72Z" fill="url(#wB)"/></g>
      <g class="wing-r"><path d="M202 200c38-80 118-110 128-60 8 40-40 70-128 60Z" fill="url(#wA)"/><path d="M202 206c70 4 110 40 96 72-14 30-66 10-96-72Z" fill="url(#wB)"/></g>
      <rect x="196" y="168" width="8" height="84" rx="4" fill="#7a3346"/>
      <path d="M198 170c-6-18-14-26-22-30M202 170c6-18 14-26 22-30" stroke="#7a3346" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
  }

  // shop route: #shop/<group>[/style|fabric|q/<value>]
  let F = { style: "", fabric: "", size: "", max: 0, sort: "new" };
  function shop(group = "all", key, val) {
    let list = P.slice();
    let title = "All products";
    if (group === "new") { list = list.filter((p) => p.isNew); title = "New arrivals"; }
    else if (group === "best") { list = list.filter((p) => p.bestSeller); title = "Best sellers"; }
    else if (group === "sale") { list = list.filter(onSale); title = "Sale"; }
    else if (group !== "all") { const c = catOf(group); list = list.filter((p) => p.category === group); title = c ? c.name : "Products"; }
    if (key === "q" && val) {
      const q = val.toLowerCase();
      list = list.filter((p) => [p.title, p.style, p.fabric, p.description, catOf(p.category)?.name, ...(p.colors || [])].join(" ").toLowerCase().includes(q));
      title = `Search: “${esc(val)}”`;
    }
    if (key === "style") F.style = val;
    if (key === "fabric") F.fabric = val;

    const styles = [...new Set((group !== "all" && catOf(group) ? catOf(group).styles : []).concat(list.map((p) => p.style).filter(Boolean)))];
    const fabrics = [...new Set(list.map((p) => p.fabric).filter(Boolean))];
    const sizes = [...new Set(list.flatMap((p) => p.sizes || []))];
    const maxPrice = Math.max(0, ...list.map(priceNow));

    let shown = list.filter(
      (p) => (!F.style || p.style === F.style) && (!F.fabric || p.fabric === F.fabric) && (!F.size || (p.sizes || []).includes(F.size)) && (!F.max || priceNow(p) <= F.max)
    );
    const sorts = { new: (a, b) => String(b.date).localeCompare(String(a.date)), low: (a, b) => priceNow(a) - priceNow(b), high: (a, b) => priceNow(b) - priceNow(a), best: (a, b) => (b.bestSeller ? 1 : 0) - (a.bestSeller ? 1 : 0) };
    shown.sort(sorts[F.sort] || sorts.new);

    const sel = (name, label, opts, v) =>
      opts.length ? `<label class="f"><span>${label}</span><select data-filter="${name}"><option value="">All</option>${opts.map((o) => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>` : "";
    return `
    <section class="band shop">
      <nav class="crumbs"><a href="/">Home</a> / <span>${title}</span></nav>
      <div class="shop-head"><h1>${title}</h1><span class="count">${shown.length} ${shown.length === 1 ? "product" : "products"}</span></div>
      ${group !== "all" && catOf(group) ? `<div class="chips">${catOf(group).styles.map((s) => `<button class="chip ${F.style === s ? "on" : ""}" data-style="${esc(s)}">${esc(s)}</button>`).join("")}</div>` : ""}
      <div class="filters">
        ${sel("style", "Style", styles, F.style)}
        ${sel("fabric", "Fabric", fabrics, F.fabric)}
        ${sel("size", "Size", sizes, F.size)}
        ${maxPrice ? `<label class="f"><span>Max price: <b id="maxOut">${money(F.max || maxPrice)}</b></span><input type="range" min="0" max="${maxPrice}" step="50" value="${F.max || maxPrice}" data-filter="max"></label>` : ""}
        <label class="f"><span>Sort</span><select data-filter="sort">
          <option value="new" ${F.sort === "new" ? "selected" : ""}>Newest</option>
          <option value="best" ${F.sort === "best" ? "selected" : ""}>Best sellers</option>
          <option value="low" ${F.sort === "low" ? "selected" : ""}>Price: low to high</option>
          <option value="high" ${F.sort === "high" ? "selected" : ""}>Price: high to low</option></select></label>
        ${F.style || F.fabric || F.size || F.max ? `<button class="btn ghost small" id="clearF">Clear filters</button>` : ""}
      </div>
      ${shown.length ? `<div class="grid">${shown.map(card).join("")}</div>` : `<p class="empty">No products match. <a href="#shop">See all products</a></p>`}
    </section>`;
  }

  function product(slug) {
    const p = P.find((x) => x.slug === slug);
    if (!p) return `<section class="band"><p class="empty">This product was not found. <a href="#shop">Back to shop</a></p></section>`;
    const c = catOf(p.category);
    const imgs = p.images && p.images.length ? p.images : [""];
    const related = P.filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, 8);
    return `
    <section class="band pdp">
      <nav class="crumbs"><a href="/">Home</a> / <a href="#shop/${esc(p.category)}">${esc(c?.name || "Shop")}</a> / <span>${esc(p.title)}</span></nav>
      <div class="pdp-grid">
        <div class="gallery">
          <div class="g-main" id="gMain">${imgs[0] ? `<img src="${esc(imgs[0])}" alt="${esc(p.title)}">` : wingPh(c?.color)}</div>
          ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((u, i) => `<button data-thumb="${esc(u)}" class="${i ? "" : "on"}" aria-label="Photo ${i + 1}"><img src="${esc(u)}" alt=""></button>`).join("")}</div>` : ""}
        </div>
        <div class="info">
          <p class="cat">${esc(c?.name || "")}${p.style ? " · " + esc(p.style) : ""}${p.fabric ? " · " + esc(p.fabric) : ""}</p>
          <h1>${esc(p.title)}</h1>
          ${revOf(p.slug).length ? `<a class="rate" href="#" data-goreviews>${stars(avg(revOf(p.slug)))} <span>${avg(revOf(p.slug)).toFixed(1)} · ${revOf(p.slug).length} ${revOf(p.slug).length === 1 ? "review" : "reviews"}</span></a>` : ""}
          <p class="price big">${money(priceNow(p))}${onSale(p) ? ` <s>${money(p.price)}</s> <span class="save">Save ${off(p)}%</span>` : ""}</p>
          <div class="opt"><div class="opt-head"><b>Size</b><a href="#size-guide">Size guide</a></div>
            <div class="pills" data-group="size">${(p.sizes || []).map((s, i) => `<button class="pill ${i ? "" : "on"}" data-val="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>
          <div class="opt"><div class="opt-head"><b>Colour</b></div>
            <div class="pills" data-group="color">${(p.colors || []).map((s, i) => `<button class="pill ${i ? "" : "on"}" data-val="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>
          <div class="opt qty-row"><b>Quantity</b><div class="qty"><button data-q="-1" aria-label="Less">−</button><span id="pq">1</span><button data-q="1" aria-label="More">+</button></div></div>
          ${p.inStock === false
            ? `<p class="soldout">Sold out. <a href="${waLink(`Hi, please tell me when "${p.title}" is back in stock.`)}" target="_blank" rel="noopener">Ask on WhatsApp</a></p>`
            : `<div class="buy"><button class="btn" data-addp="${esc(p.slug)}">Add to bag</button>
               <button class="btn wa" data-buynow="${esc(p.slug)}">Order now on WhatsApp</button></div>`}
          <button class="btn ghost wish-wide" data-wish="${esc(p.slug)}">${wish.includes(p.slug) ? "♥ Saved to wishlist" : "♡ Save to wishlist"}</button>
          <ul class="perks"><li>Cash on Delivery</li><li>Discreet plain packing</li><li>Delivery in ${esc(S.deliveryDays || "3 to 5 working days")}</li></ul>
          <details open><summary>Description</summary><p>${esc(p.description).replace(/\n/g, "<br>")}</p></details>
          <details><summary>Delivery & exchange</summary><p>${esc(S.shippingPolicy)}</p><p>${esc(S.exchangePolicy)}</p></details>
        </div>
      </div>
    </section>
    ${reviewsBlock(p)}
    ${row("You may also like", related, `#shop/${esc(p.category)}`)}`;
  }

  function reviewsBlock(p) {
    const rs = revOf(p.slug);
    const a = avg(rs);
    return `<section class="band narrow reviews" id="reviews">
      <div class="row-head"><h2>Customer reviews</h2>${rs.length ? `<span class="rate">${stars(a)} <b>${a.toFixed(1)}</b> out of 5 · ${rs.length} ${rs.length === 1 ? "review" : "reviews"}</span>` : ""}</div>
      ${rs.length ? rs.map((r) => `<article class="review">${stars(+r.rating)}<p>${esc(r.text).replace(/\n/g, "<br>")}</p><small><b>${esc(r.name)}</b>${r.city ? `, ${esc(r.city)}` : ""}${r.date ? ` · ${esc(String(r.date).slice(0, 10))}` : ""}</small></article>`).join("") : `<p class="fine">No reviews yet. Bought this? Be the first to review it.</p>`}
      <details class="review-form"${rs.length ? "" : " open"}><summary class="btn ghost">Write a review</summary>
        <form id="reviewForm" data-product="${esc(p.slug)}">
          <fieldset class="star-pick"><legend>Your rating</legend>${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" value="${n}" id="r${n}" ${n === 5 ? "checked" : ""}><label for="r${n}" title="${n} stars">★</label>`).join("")}</fieldset>
          <input name="name" placeholder="Your name" maxlength="40" required>
          <input name="city" placeholder="City (optional)" maxlength="40">
          <textarea name="text" placeholder="How was the fit, fabric and comfort?" rows="3" maxlength="1000" minlength="5" required></textarea>
          <input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button class="btn">Send review</button>
          <p class="fine" id="reviewMsg" aria-live="polite">Reviews show on the site after we check them.</p>
        </form>
      </details>
    </section>`;
  }

  function wishlist() {
    const list = P.filter((p) => wish.includes(p.slug));
    return `<section class="band"><div class="shop-head"><h1>Your wishlist</h1></div>
      ${list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<p class="empty">Nothing saved yet. Tap the heart on any product to save it here. <a href="#shop">Browse products</a></p>`}</section>`;
  }

  function sizeGuide() {
    const bands = [28, 30, 32, 34, 36, 38, 40, 42, 44];
    return `<section class="band narrow">
      <h1>Size guide</h1>
      <div class="calc">
        <h2>Bra size calculator</h2>
        <p>Measure in inches with a soft tape, wearing a non-padded bra.</p>
        <form id="calcForm">
          <label>Underbust (snug, just under your bust)<input type="number" step="0.5" min="20" max="60" name="under" required inputmode="decimal"></label>
          <label>Bust (around the fullest part)<input type="number" step="0.5" min="20" max="70" name="bust" required inputmode="decimal"></label>
          <button class="btn">Find my size</button>
        </form>
        <p class="result" id="calcOut" aria-live="polite"></p>
      </div>
      <h2>Bra band sizes</h2>
      <div class="scroll"><table><thead><tr><th>Underbust (inches)</th>${bands.map((b) => `<th>${b - 4}–${b - 3}</th>`).join("")}</tr></thead>
      <tbody><tr><td>Band size</td>${bands.map((b) => `<td>${b}</td>`).join("")}</tr></tbody></table></div>
      <h2>Cup size</h2>
      <div class="scroll"><table><thead><tr><th>Bust minus band (inches)</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th></tr></thead>
      <tbody><tr><td>Cup</td><td>A</td><td>B</td><td>C</td><td>D</td><td>DD</td><td>E</td></tr></tbody></table></div>
      <h2>Panties, nightwear & shapewear</h2>
      <div class="scroll"><table><thead><tr><th>Size</th><th>S</th><th>M</th><th>L</th><th>XL</th><th>XXL</th></tr></thead>
      <tbody><tr><td>Waist (inches)</td><td>26–28</td><td>28–30</td><td>30–32</td><td>32–34</td><td>34–36</td></tr>
      <tr><td>Hips (inches)</td><td>34–36</td><td>36–38</td><td>38–40</td><td>40–42</td><td>42–44</td></tr></tbody></table></div>
      <p class="fine">Sizes are a guide and can vary by style. Unsure? <a href="${waLink("Hi, can you help me choose my size?")}" target="_blank" rel="noopener">Ask us on WhatsApp</a>.</p>
    </section>`;
  }

  function policyPage(which) {
    const map = { shipping: ["Shipping & delivery", S.shippingPolicy], exchange: ["Exchange policy", S.exchangePolicy], privacy: ["Privacy policy", S.privacyPolicy] };
    const [t, body] = map[which] || ["Page not found", ""];
    return `<section class="band narrow"><h1>${t}</h1>${String(body || "").split(/\n+/).map((x) => `<p>${esc(x)}</p>`).join("")}</section>`;
  }

  function faqBlock() {
    const q = [
      ["Is the packing discreet?", "Yes. Every order goes in a plain parcel with nothing printed about what is inside."],
      ["How do I pay?", "Cash on Delivery. You pay the rider when your parcel arrives."],
      ["How much is delivery?", `Delivery is ${money(S.deliveryFee)} anywhere in Pakistan${S.freeDeliveryOver ? `, and free on orders over ${money(S.freeDeliveryOver)}` : ""}. It takes ${S.deliveryDays || "3 to 5 working days"}.`],
      ["How do I find my size?", "Use our size calculator, or send us a message on WhatsApp and we will help you choose."],
      ["Can I exchange an item?", S.exchangePolicy],
    ];
    return `<section class="band narrow faq" id="faqSec"><h2>Questions</h2>${q.map(([a, b]) => `<details><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join("")}</section>`;
  }

  // ---------- Router ----------
  // Pages like /p/<product>/ and /shop/<category>/ are made by build.js for Google; they open the same view.
  function fromPath() {
    const m = location.pathname.match(/^\/(p|shop)\/([^/]+)\/?$/);
    return m ? `${m[1]}/${decodeURIComponent(m[2])}` : "";
  }
  function route() {
    let h = "";
    try { h = decodeURIComponent(location.hash.slice(1)); } catch { h = location.hash.slice(1); }
    if (!h) h = fromPath();
    const [a, b, c, d] = h.split("/");
    const v = $("#view");
    F = { style: "", fabric: "", size: "", max: 0, sort: F.sort };
    if (!a) v.innerHTML = home();
    else if (a === "shop") v.innerHTML = shop(b || "all", c, d);
    else if (a === "p") v.innerHTML = product(b);
    else if (a === "wishlist") v.innerHTML = wishlist();
    else if (a === "size-guide") v.innerHTML = sizeGuide();
    else if (a === "page") v.innerHTML = policyPage(b);
    else if (a === "faq") v.innerHTML = `<div class="band"></div>` + faqBlock();
    else v.innerHTML = home();
    closeAll();
    window.scrollTo(0, 0);
    markMenu(a === "shop" ? b : "");
    const [t, ds] = metaFor(a, b, c, d);
    setMeta(t, ds);
    if (routed++) pageView();
    if (a === "p") { const p = P.find((x) => x.slug === b); if (p) track("view", { ids: [p.slug], value: priceNow(p) }); }
    if (a === "shop" && c === "q" && d) track("search", { q: d });
  }
  let routed = 0;
  window.addEventListener("hashchange", route);

  function markMenu(slug) {
    document.querySelectorAll(".menu a").forEach((x) => x.classList.toggle("on", x.dataset.slug === slug));
  }

  // ---------- Bag ----------
  function totals() {
    const sub = cart.reduce((t, i) => t + i.price * i.qty, 0);
    let disc = 0;
    if (coupon) {
      const c = (S.coupons || []).find((x) => x.code.toUpperCase() === coupon);
      if (c && sub >= (c.minOrder || 0)) disc = Math.round((sub * c.percent) / 100);
    }
    const after = sub - disc;
    const fee = after === 0 || (S.freeDeliveryOver && after >= S.freeDeliveryOver) ? 0 : Number(S.deliveryFee || 0);
    return { sub, disc, fee, total: after + fee };
  }
  function addToCart(p, size, color, qty) {
    const f = cart.find((i) => i.slug === p.slug && i.size === size && i.color === color);
    f ? (f.qty += qty) : cart.push({ slug: p.slug, title: p.title, price: priceNow(p), size, color, qty });
    keep("titli-cart", cart);
    drawCart();
  }
  function drawCart() {
    $("#cartCount").textContent = cart.reduce((t, i) => t + i.qty, 0);
    if (!cart.length) {
      $("#cartItems").innerHTML = `<p class="empty">Your bag is empty.</p>`;
      $("#cartBottom").hidden = true;
      return;
    }
    $("#cartBottom").hidden = false;
    $("#cartItems").innerHTML = cart
      .map((i, n) => {
        const p = P.find((x) => x.slug === i.slug);
        return `<div class="line">
          <a href="#p/${esc(i.slug)}" class="line-img">${p ? img(p) : ""}</a>
          <div class="line-info"><b>${esc(i.title)}</b><small>${esc(i.size)} · ${esc(i.color)}</small><small>${money(i.price)}</small>
            <div class="qty"><button data-dec="${n}" aria-label="Less">−</button><span>${i.qty}</span><button data-inc="${n}" aria-label="More">+</button></div></div>
          <button class="icon-btn" data-rm="${n}" aria-label="Remove">✕</button></div>`;
      })
      .join("");
    const t = totals();
    $("#cartSum").innerHTML = `<div><span>Subtotal</span><span>${money(t.sub)}</span></div>
      ${t.disc ? `<div class="disc"><span>Discount (${esc(coupon)})</span><span>−${money(t.disc)}</span></div>` : ""}
      <div><span>Delivery</span><span>${t.fee ? money(t.fee) : "Free"}</span></div>
      ${S.freeDeliveryOver && t.fee ? `<p class="fine">Add ${money(S.freeDeliveryOver - (t.sub - t.disc))} more for free delivery.</p>` : ""}
      <div class="tot"><span>Total (Cash on Delivery)</span><span>${money(t.total)}</span></div>`;
  }
  function orderText(items, f) {
    const t = items === cart ? totals() : (() => { const sub = items.reduce((s, i) => s + i.price * i.qty, 0); const fee = S.freeDeliveryOver && sub >= S.freeDeliveryOver ? 0 : Number(S.deliveryFee || 0); return { sub, disc: 0, fee, total: sub + fee }; })();
    return [
      `🦋 New order from ${S.name} website`, "",
      ...items.map((i, n) => `${n + 1}. ${i.title} (${i.size}, ${i.color}) x${i.qty} = ${money(i.price * i.qty)}`), "",
      `Subtotal: ${money(t.sub)}`,
      ...(t.disc ? [`Discount (${coupon}): -${money(t.disc)}`] : []),
      `Delivery: ${t.fee ? money(t.fee) : "Free"}`,
      `Total (COD): ${money(t.total)}`,
      ...(f ? ["", `Name: ${f.name}`, `Phone: ${f.phone}`, `City: ${f.city}`, `Address: ${f.address}`, ...(f.note ? [`Note: ${f.note}`] : [])] : ["", "Please send me the order form."]),
    ].join("\n");
  }

  // ---------- Drawers & toast ----------
  function open(id) { closeAll(); $(id).classList.add("open"); $(id).setAttribute("aria-hidden", "false"); $("#overlay").classList.add("open"); }
  function closeAll() { document.querySelectorAll(".drawer.open").forEach((d) => { d.classList.remove("open"); d.setAttribute("aria-hidden", "true"); }); $("#overlay").classList.remove("open"); }
  function toast(m) { const el = $("#toast"); el.textContent = m; el.classList.add("show"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), 1900); }
  function drawWish() { $("#wishCount").textContent = wish.length; }

  // ---------- Events ----------
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a");
    if (!t) return;
    const d = t.dataset;
    const href = t.getAttribute("href") || "";
    if (t.tagName === "A" && /^\/(p|shop)\/[^/]+\/$/.test(href) && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      location.hash = href.slice(1, -1);
      return;
    }
    if (t.tagName === "A" && href === "/" && location.pathname === "/") { e.preventDefault(); history.pushState(null, "", "/"); route(); return; }
    if (d.goreviews !== undefined) { e.preventDefault(); $("#reviews")?.scrollIntoView({ behavior: "smooth" }); }
    if (d.close !== undefined) closeAll();
    if (d.wish) {
      e.preventDefault();
      wish = wish.includes(d.wish) ? wish.filter((s) => s !== d.wish) : [...wish, d.wish];
      keep("titli-wish", wish); drawWish();
      const saved = wish.includes(d.wish);
      document.querySelectorAll(`[data-wish="${CSS.escape(d.wish)}"]`).forEach((b) => {
        b.classList.toggle("on", saved);
        if (b.classList.contains("wish-wide")) b.textContent = saved ? "♥ Saved to wishlist" : "♡ Save to wishlist";
      });
      toast(saved ? "Saved to your wishlist" : "Removed from wishlist");
      if (saved) track("wish", { ids: [d.wish] });
      if (location.hash === "#wishlist") route();
    }
    if (d.slide) $("#slides").children[d.slide].scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
    if (d.style !== undefined && t.classList.contains("chip")) { F.style = F.style === d.style ? "" : d.style; rerenderShop(); }
    if (t.id === "clearF") { F = { style: "", fabric: "", size: "", max: 0, sort: F.sort }; rerenderShop(); }
    if (d.thumb) { $("#gMain").innerHTML = `<img src="${esc(d.thumb)}" alt="">`; t.parentNode.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === t)); }
    if (d.val !== undefined && t.classList.contains("pill")) t.parentNode.querySelectorAll(".pill").forEach((b) => b.classList.toggle("on", b === t));
    if (d.q) { const el = $("#pq"); el.textContent = Math.max(1, Math.min(20, +el.textContent + +d.q)); }
    if (d.addp || d.buynow) {
      const p = P.find((x) => x.slug === (d.addp || d.buynow));
      const size = $('[data-group="size"] .on')?.dataset.val || "One size";
      const color = $('[data-group="color"] .on')?.dataset.val || "";
      const qty = +$("#pq").textContent;
      track("add", { ids: [p.slug], value: priceNow(p) * qty });
      if (d.addp) { addToCart(p, size, color, qty); toast("Added to your bag ✓"); open("#cart"); }
      else track("order", { ids: [p.slug], value: priceNow(p) * qty }), window.open(waLink(orderText([{ slug: p.slug, title: p.title, price: priceNow(p), size, color, qty }])), "_blank");
    }
    if (d.inc) { cart[d.inc].qty++; keep("titli-cart", cart); drawCart(); }
    if (d.dec) { const i = cart[d.dec]; i.qty > 1 ? i.qty-- : cart.splice(d.dec, 1); keep("titli-cart", cart); drawCart(); }
    if (d.rm) { cart.splice(d.rm, 1); keep("titli-cart", cart); drawCart(); }
  });
  function rerenderShop() {
    const [a, b, c, dd] = (decodeURIComponent(location.hash.slice(1)) || fromPath()).split("/");
    const y = window.scrollY;
    $("#view").innerHTML = shop(b || "all", c === "q" ? c : undefined, c === "q" ? dd : undefined);
    window.scrollTo(0, y);
  }
  document.addEventListener("change", (e) => {
    const k = e.target.dataset.filter;
    if (!k) return;
    F[k] = k === "max" ? +e.target.value : e.target.value;
    rerenderShop();
  });
  document.addEventListener("input", (e) => {
    if (e.target.dataset.filter === "max") $("#maxOut").textContent = money(e.target.value);
  });
  document.addEventListener("submit", async (e) => {
    if (e.target.id === "reviewForm") {
      e.preventDefault();
      const form = e.target, msg = $("#reviewMsg"), btn = form.querySelector("button");
      const f = Object.fromEntries(new FormData(form));
      const body = { ...f, product: form.dataset.product, rating: +f.rating };
      btn.disabled = true; msg.textContent = "Sending...";
      let okSent = false;
      try { const r = await fetch("/api/review", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); okSent = r.ok; } catch {}
      btn.disabled = false;
      if (okSent) { form.reset(); msg.textContent = "Thank you! Your review will show here after we check it."; toast("Review sent ✓"); }
      else {
        const p = P.find((x) => x.slug === body.product);
        msg.innerHTML = `Sorry, we could not save it right now. <a href="${waLink(`Review for "${p ? p.title : body.product}": ${"★".repeat(body.rating)}\n${body.text}\n- ${body.name}${body.city ? ", " + body.city : ""}`)}" target="_blank" rel="noopener">Send your review on WhatsApp</a> instead.`;
      }
      return;
    }
    if (e.target.id === "calcForm") {
      e.preventDefault();
      const f = new FormData(e.target);
      const under = +f.get("under"), bust = +f.get("bust");
      let band = Math.round(under) + 4; if (band % 2) band++;
      const diff = Math.round(bust - band);
      const cups = ["AA", "A", "B", "C", "D", "DD", "E", "F", "G"];
      $("#calcOut").innerHTML = diff < 0 || diff >= cups.length
        ? `Please check your measurements, or <a href="${waLink("Hi, can you help me find my bra size?")}" target="_blank" rel="noopener">ask us on WhatsApp</a>.`
        : `Your size is about <b>${band}${cups[diff]}</b>. <a href="#shop/bras">Shop bras</a>`;
    }
  });
  $("#cartBtn").onclick = () => { open("#cart"); if (cart.length) track("checkout", { ids: cart.map((i) => i.slug), value: totals().total }); };
  $("#menuBtn").onclick = () => open("#navDrawer");
  $("#overlay").onclick = closeAll;
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeAll());
  $("#searchBtn").onclick = () => { const sb = $("#searchbar"); sb.hidden = !sb.hidden; if (!sb.hidden) $("#searchInput").focus(); };
  $("#searchForm").onsubmit = (e) => { e.preventDefault(); const q = $("#searchInput").value.trim(); if (q) { location.hash = `shop/all/q/${encodeURIComponent(q)}`; $("#searchbar").hidden = true; } };
  $("#couponForm").onsubmit = (e) => {
    e.preventDefault();
    const code = $("#couponInput").value.trim().toUpperCase();
    const c = (S.coupons || []).find((x) => x.code.toUpperCase() === code);
    const sub = cart.reduce((t, i) => t + i.price * i.qty, 0);
    if (!c) { $("#couponMsg").textContent = "That code is not valid."; coupon = null; }
    else if (sub < (c.minOrder || 0)) { $("#couponMsg").textContent = `This code needs an order of ${money(c.minOrder)} or more.`; coupon = null; }
    else { coupon = code; $("#couponMsg").textContent = `${c.percent}% off applied.`; }
    keep("titli-coupon", coupon); drawCart();
  };
  $("#orderForm").onsubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    track("order", { ids: cart.map((i) => i.slug), value: totals().total });
    window.open(waLink(orderText(cart, f)), "_blank");
    cart = []; coupon = null; keep("titli-cart", cart); keep("titli-coupon", null); drawCart(); closeAll();
    toast("Order sent to WhatsApp. Thank you!");
  };

  // ---------- Fixed parts ----------
  $("#announce").textContent = S.announcement || "";
  $("#announce").hidden = !S.announcement;
  const nav = CATS.slice(0, 6).map((c) => `<a href="#shop/${esc(c.slug)}" data-slug="${esc(c.slug)}">${esc(c.name)}</a>`).join("") + `<a href="#shop/sale" data-slug="sale" class="hot">Sale</a>`;
  $("#menu").innerHTML = nav;
  $("#navList").innerHTML =
    `<a href="#shop/new">New arrivals</a><a href="#shop/best">Best sellers</a><a href="#shop/sale" class="hot">Sale</a>` +
    CATS.map((c) => `<details><summary>${esc(c.name)}</summary><a href="#shop/${esc(c.slug)}">All ${esc(c.name)}</a>${c.styles.map((s) => `<a href="#shop/${esc(c.slug)}/style/${encodeURIComponent(s)}">${esc(s)}</a>`).join("")}</details>`).join("") +
    `<a href="#size-guide">Size guide</a><a href="#wishlist">Wishlist</a>`;
  $("#footCats").innerHTML = CATS.map((c) => `<a href="#shop/${esc(c.slug)}">${esc(c.name)}</a>`).join("");
  $("#footContact").innerHTML = [
    S.whatsapp && `<a href="${waLink("Hi Titli!")}" target="_blank" rel="noopener">WhatsApp: ${esc(S.phone || S.whatsapp)}</a>`,
    S.email && `<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>`,
    S.instagram && `<a href="${esc(S.instagram)}" target="_blank" rel="noopener">Instagram</a>`,
    S.facebook && `<a href="${esc(S.facebook)}" target="_blank" rel="noopener">Facebook</a>`,
  ].filter(Boolean).join("");
  $("#trustDays").textContent = `All cities, ${S.deliveryDays || "3 to 5 working days"}`;
  $("#waFloat").href = waLink("Hi Titli! I have a question.");
  $("#year").textContent = new Date().getFullYear();

  drawWish(); drawCart(); route();
})();
