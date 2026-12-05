(function () {
  const $ = (s) => document.querySelector(s);
  const money = (n) => `${STORE.currency} ${n.toLocaleString("en-PK")}`;
  const waLink = (text) => `https://wa.me/${STORE.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;

  let cart = JSON.parse(localStorage.getItem("titli-cart") || "[]");
  let activeCat = "All";

  // ---------- Products ----------
  function renderFilters() {
    const cats = ["All", ...new Set(PRODUCTS.map((p) => p.category))];
    $("#filters").innerHTML = cats
      .map((c) => `<button class="chip ${c === activeCat ? "on" : ""}" data-cat="${c}">${c}</button>`)
      .join("");
  }

  function renderTiles() {
    const cats = [...new Set(PRODUCTS.map((p) => p.category))];
    $("#tiles").innerHTML = cats
      .map((c) => {
        const first = PRODUCTS.find((p) => p.category === c);
        const n = PRODUCTS.filter((p) => p.category === c).length;
        return `<button class="tile" data-tile="${c}" style="background:${first.tint || "#f3e1e4"}">
          <svg viewBox="0 0 40 32" aria-hidden="true"><use href="#wing"/></svg>
          <b>${c}</b><span>${n} ${n === 1 ? "style" : "styles"}</span></button>`;
      })
      .join("");
  }

  function placeholder(p) {
    return `<div class="ph" style="background:${p.tint || "#f3e1e4"}"><svg viewBox="0 0 40 32"><use href="#wing"/></svg></div>`;
  }

  function renderGrid() {
    const list = PRODUCTS.filter((p) => activeCat === "All" || p.category === activeCat);
    $("#grid").innerHTML = list
      .map(
        (p) => `
      <article class="card">
        ${p.image ? `<img src="${p.image}" alt="${p.name}" loading="lazy">` : placeholder(p)}
        ${p.oldPrice ? `<span class="sale">Sale</span>` : ""}
        <div class="card-body">
          <p class="cat">${p.category}</p>
          <h3>${p.name}</h3>
          <p class="price">${money(p.price)} ${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ""}</p>
          <div class="opts">
            <select data-size="${p.id}" aria-label="Size">${p.sizes.map((s) => `<option>${s}</option>`).join("")}</select>
            <select data-color="${p.id}" aria-label="Colour">${p.colors.map((c) => `<option>${c}</option>`).join("")}</select>
          </div>
          <button class="btn add" data-add="${p.id}">Add to bag</button>
        </div>
      </article>`
      )
      .join("");
  }

  // ---------- Cart ----------
  function save() {
    localStorage.setItem("titli-cart", JSON.stringify(cart));
  }
  function totals() {
    const sub = cart.reduce((t, i) => t + i.price * i.qty, 0);
    const fee = sub === 0 || (STORE.freeDeliveryOver && sub >= STORE.freeDeliveryOver) ? 0 : STORE.deliveryFee;
    return { sub, fee, total: sub + fee };
  }
  function renderCart() {
    $("#cartCount").textContent = cart.reduce((t, i) => t + i.qty, 0);
    if (!cart.length) {
      $("#cartItems").innerHTML = `<p class="empty">Your bag is empty.</p>`;
      $("#cartSum").innerHTML = "";
      $("#orderForm").hidden = true;
      return;
    }
    $("#orderForm").hidden = false;
    $("#cartItems").innerHTML = cart
      .map(
        (i, n) => `
      <div class="line">
        <div><b>${i.name}</b><br><small>${i.size} · ${i.color}</small><br><small>${money(i.price)}</small></div>
        <div class="qty">
          <button data-dec="${n}">−</button><span>${i.qty}</span><button data-inc="${n}">+</button>
        </div>
      </div>`
      )
      .join("");
    const t = totals();
    $("#cartSum").innerHTML = `
      <div><span>Subtotal</span><span>${money(t.sub)}</span></div>
      <div><span>Delivery</span><span>${t.fee ? money(t.fee) : "Free"}</span></div>
      <div class="tot"><span>Total</span><span>${money(t.total)}</span></div>`;
  }
  function openCart(open) {
    $("#cart").classList.toggle("open", open);
    $("#overlay").classList.toggle("open", open);
    $("#cart").setAttribute("aria-hidden", !open);
  }
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 1800);
  }

  // ---------- Events ----------
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.dataset.tile) {
      activeCat = t.dataset.tile; renderFilters(); renderGrid();
      document.getElementById("shop").scrollIntoView();
    }
    if (t.dataset.cat) { activeCat = t.dataset.cat; renderFilters(); renderGrid(); }
    if (t.dataset.add) {
      const p = PRODUCTS.find((x) => x.id === t.dataset.add);
      const size = document.querySelector(`[data-size="${p.id}"]`).value;
      const color = document.querySelector(`[data-color="${p.id}"]`).value;
      const found = cart.find((i) => i.id === p.id && i.size === size && i.color === color);
      found ? found.qty++ : cart.push({ id: p.id, name: p.name, price: p.price, size, color, qty: 1 });
      save(); renderCart(); toast("Added to your bag ✓");
    }
    if (t.dataset.inc) { cart[t.dataset.inc].qty++; save(); renderCart(); }
    if (t.dataset.dec) {
      const i = cart[t.dataset.dec];
      i.qty > 1 ? i.qty-- : cart.splice(t.dataset.dec, 1);
      save(); renderCart();
    }
  });
  $("#cartBtn").onclick = () => openCart(true);
  $("#closeCart").onclick = () => openCart(false);
  $("#overlay").onclick = () => openCart(false);

  $("#orderForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const t = totals();
    const lines = cart.map((i, n) => `${n + 1}. ${i.name} (${i.size}, ${i.color}) x${i.qty} = ${money(i.price * i.qty)}`);
    const msg = [
      `🦋 New order from ${STORE.name} website`,
      "",
      ...lines,
      "",
      `Subtotal: ${money(t.sub)}`,
      `Delivery: ${t.fee ? money(t.fee) : "Free"}`,
      `Total (COD): ${money(t.total)}`,
      "",
      `Name: ${f.name}`,
      `Phone: ${f.phone}`,
      `City: ${f.city}`,
      `Address: ${f.address}`,
    ].join("\n");
    window.open(waLink(msg), "_blank");
    cart = []; save(); renderCart(); openCart(false);
    toast("Order sent to WhatsApp. Thank you!");
  });

  // ---------- Init ----------
  $("#year").textContent = new Date().getFullYear();
  $("#footerWa").href = waLink("Hi Titli!");
  $("#faqDelivery").textContent =
    `Delivery is ${money(STORE.deliveryFee)} anywhere in Pakistan` +
    (STORE.freeDeliveryOver ? `, and free on orders over ${money(STORE.freeDeliveryOver)}.` : ".");
  if (STORE.freeDeliveryOver)
    $("#announce").textContent = `Free delivery on orders over ${money(STORE.freeDeliveryOver)} · Cash on Delivery across Pakistan`;
  renderTiles(); renderFilters(); renderGrid(); renderCart();
})();
