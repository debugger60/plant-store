/* ==========================================================================
   BOTANICA — cart.js
   Client-side cart, wishlist & recently-viewed store (localStorage),
   the slide-in cart drawer, fly-to-cart animation, wishlist dropdown,
   the full cart page and checkout (posted to the backend API).
   ========================================================================== */
(function () {
  'use strict';

  const REDUCED = window.BOTANICA_REDUCED || false;

  /* ── Toast helper (shared) ───────────────────────────────── */
  function toast(msg, icon) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.innerHTML = `<span class="t-ico">${icon || '🌿'}</span><span>${msg}</span>`;
    t.classList.add('show');
    clearTimeout(t._hide);
    t._hide = setTimeout(() => t.classList.remove('show'), 2600);
  }
  window.toast = toast;

  /* ── Persistent store (cart / wishlist / recently viewed) ──
     A safe storage wrapper keeps every button working even when
     localStorage is unavailable (sandboxed iframes, blocked storage). */
  const _mem = {};
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return _mem[key] !== undefined ? _mem[key] : null; } },
    set(key, val) { try { localStorage.setItem(key, val); } catch (e) { _mem[key] = val; } },
  };

  const Store = {
    cartKey: 'botanica_cart',
    wishKey: 'botanica_wishlist',
    recentKey: 'botanica_recent',

    getCart() { try { return JSON.parse(storage.get(this.cartKey)) || []; } catch (e) { return []; } },
    setCart(c) { storage.set(this.cartKey, JSON.stringify(c)); this.syncBadges(); },

    addToCart(id, qty) {
      const cart = this.getCart();
      const found = cart.find((i) => i.id === id);
      if (found) found.qty = Math.min(99, found.qty + (qty || 1));
      else cart.push({ id, qty: qty || 1 });
      this.setCart(cart);
      return cart;
    },
    removeFromCart(id) { this.setCart(this.getCart().filter((i) => i.id !== id)); },
    updateQty(id, qty) {
      const cart = this.getCart();
      const f = cart.find((i) => i.id === id);
      if (f) { f.qty = Math.max(1, Math.min(99, qty)); this.setCart(cart); }
    },
    count() { return this.getCart().reduce((n, i) => n + i.qty, 0); },

    getWishlist() { try { return JSON.parse(storage.get(this.wishKey)) || []; } catch (e) { return []; } },
    toggleWishlist(id) {
      const w = this.getWishlist();
      const i = w.indexOf(id);
      if (i > -1) w.splice(i, 1); else w.unshift(id);
      storage.set(this.wishKey, JSON.stringify(w));
      this.syncBadges();
      return i === -1; // true → now wishlisted
    },
    isWishlisted(id) { return this.getWishlist().includes(id); },

    getRecent() { try { return JSON.parse(storage.get(this.recentKey)) || []; } catch (e) { return []; } },
    pushRecent(id) {
      const r = this.getRecent().filter((x) => x !== id);
      r.unshift(id);
      storage.set(this.recentKey, JSON.stringify(r.slice(0, 8)));
    },

    syncBadges() {
      const c = document.getElementById('cartCount');
      const w = document.getElementById('wishlistCount');
      const cw = document.getElementById('wishlistCount2');
      if (c) {
        c.textContent = this.count();
        c.classList.add('pop'); setTimeout(() => c.classList.remove('pop'), 500);
      }
      const wl = this.getWishlist().length;
      [w, cw].forEach((el) => { if (el) el.textContent = wl; });
    },
  };
  window.Store = Store;

  /* ── Pricing helpers ──────────────────────────────────────── */
  const price = (p) => (p && p.sale_price !== null && p.sale_price !== undefined ? p.sale_price : (p ? p.price : 0));

  function enrichCart() {
    return Store.getCart().map((entry) => {
      const plant = window.Botanica.getPlant(entry.id);
      return {
        id: entry.id,
        qty: entry.qty,
        name: plant ? plant.name : entry.id,
        image: plant ? plant.images[0] : '',
        price: price(plant),
        stock: plant ? plant.stock : 0,
        link: 'plant-detail.html?id=' + entry.id,
      };
    }).filter((i) => i.name);
  }

  function totals(items, discount) {
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const disc = Math.min(subtotal, (subtotal * (discount || 0)) / 100);
    const afterDisc = subtotal - disc;
    const shipping = afterDisc === 0 || afterDisc >= 50 ? 0 : 7.99;
    return {
      subtotal: round2(subtotal),
      discount: round2(disc),
      shipping: round2(shipping),
      total: round2(afterDisc + shipping),
    };
  }
  const round2 = (n) => Math.round(n * 100) / 100;

  /* ── Server sync (fire-and-forget; localStorage is source of truth) ─ */
  function syncCartServer(id, qty) {
    fetch('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, quantity: qty }),
    }).catch(() => { /* offline / no backend — ignore */ });
  }

  /* ── Fly-to-cart arc animation ───────────────────────────── */
  function flyToCart(sourceEl, imageUrl) {
    if (REDUCED) return;
    const target = document.getElementById('cartOpen');
    if (!target || !imageUrl) return;
    const s = sourceEl.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const img = document.createElement('img');
    img.src = imageUrl;
    img.alt = '';
    img.style.cssText = 'position:fixed;width:42px;height:42px;border-radius:10px;object-fit:cover;z-index:5000;pointer-events:none;box-shadow:0 8px 22px rgba(0,0,0,.35);';
    img.style.left = (s.left + s.width / 2 - 21) + 'px';
    img.style.top = (s.top + s.height / 2 - 21) + 'px';
    document.body.appendChild(img);
    img.style.setProperty('--flyX', (t.left + t.width / 2 - (s.left + s.width / 2)) + 'px');
    img.style.setProperty('--flyY', (t.top + t.height / 2 - (s.top + s.height / 2)) + 'px');
    img.style.animation = 'flyToCart 0.8s cubic-bezier(0.5,-0.35,0.72,0.4) forwards';
    setTimeout(() => {
      img.remove();
      target.style.animation = 'badgePop 0.5s ease';
      setTimeout(() => (target.style.animation = ''), 500);
    }, 780);
  }

  /* ── Cart drawer ──────────────────────────────────────────── */
  function renderDrawer() {
    const box = document.getElementById('drawerItems');
    const foot = document.getElementById('drawerFoot');
    if (!box) return;
    const items = enrichCart();
    if (!items.length) {
      box.innerHTML = '<div class="drawer-empty">🌱<br>Your cart is empty.<br><small>Let\'s find you a plant!</small></div>';
      foot.innerHTML = '';
      return;
    }
    const t = totals(items, 0);
    box.innerHTML = items.map((i) => `
      <div class="drawer-item">
        <img src="${i.image}" alt="${i.name}">
        <div>
          <div class="di-name">${i.name}</div>
          <div class="di-price">$${i.price.toFixed(2)} × ${i.qty}</div>
          <button class="di-remove" data-cart-remove="${i.id}">Remove</button>
        </div>
        <div class="qty">
          <button data-cart-dec="${i.id}">−</button>
          <input value="${i.qty}" readonly>
          <button data-cart-inc="${i.id}">+</button>
        </div>
      </div>`).join('');
    foot.innerHTML = `
      <div class="sum-row"><span>Subtotal</span><span>$${t.subtotal.toFixed(2)}</span></div>
      <div class="sum-row"><span>Shipping</span><span>${t.shipping === 0 ? 'FREE' : '$' + t.shipping.toFixed(2)}</span></div>
      <div class="sum-row total"><span>Total</span><span class="val">$${t.total.toFixed(2)}</span></div>
      <a href="cart.html" class="btn btn-primary btn-block">View Cart & Checkout</a>`;
  }

  function openDrawer() { document.getElementById('cartDrawer').classList.add('open'); document.getElementById('cartOverlay').classList.add('open'); renderDrawer(); }
  function closeDrawer() { document.getElementById('cartDrawer').classList.remove('open'); document.getElementById('cartOverlay').classList.remove('open'); }

  /* ── Wishlist dropdown ────────────────────────────────────── */
  function renderWishlistPanel() {
    const panel = document.getElementById('wishlistPanel');
    if (!panel) return;
    const ids = Store.getWishlist();
    if (!ids.length) {
      panel.innerHTML = '<div class="sg-empty">💚 No plants wishlisted yet. Tap the ♥ on any plant.</div>';
      return;
    }
    panel.innerHTML = ids.map((id) => {
      const p = window.Botanica.getPlant(id);
      if (!p) return '';
      return `<div class="suggestion">
        <img src="${p.images[0]}" alt="${p.name}">
        <div><div class="sg-name">${p.name}</div><div class="sg-meta">${p.care_level}</div></div>
        <span class="sg-price">$${price(p).toFixed(2)}</span>
        <button class="btn btn-sm btn-secondary" data-add-to-cart="${p.id}" data-wl-remove="${p.id}">🛒</button>
      </div>`;
    }).join('');
  }

  /* ── Cart page ────────────────────────────────────────────── */
  let appliedDiscount = 0;

  function renderCartPage() {
    const list = document.getElementById('cartItems');
    const empty = document.getElementById('emptyCart');
    const layout = document.getElementById('cartLayout');
    if (!list) return;
    const items = enrichCart();

    if (!items.length) {
      layout.classList.add('hidden');
      empty.classList.add('show');
      return;
    }
    layout.classList.remove('hidden');
    empty.classList.remove('show');

    const t = totals(items, appliedDiscount);
    list.innerHTML = items.map((i) => `
      <div class="cart-item" data-row="${i.id}">
        <a href="${i.link}"><img src="${i.image}" alt="${i.name}"></a>
        <div class="ci-info">
          <h4><a href="${i.link}">${i.name}</a></h4>
          <div class="ci-meta">${i.qty} × $${i.price.toFixed(2)}</div>
          <div class="ci-price">$${(i.price * i.qty).toFixed(2)}</div>
        </div>
        <div class="ci-right">
          <div class="qty">
            <button data-cart-dec="${i.id}">−</button>
            <input value="${i.qty}" readonly>
            <button data-cart-inc="${i.id}">+</button>
          </div>
          <button class="ci-remove" data-cart-remove="${i.id}">🗑 Remove</button>
        </div>
      </div>`).join('');

    document.getElementById('sumSubtotal').textContent = '$' + t.subtotal.toFixed(2);
    document.getElementById('sumDiscountRow').style.display = t.discount > 0 ? 'flex' : 'none';
    document.getElementById('sumDiscount').textContent = '-$' + t.discount.toFixed(2);
    document.getElementById('sumShipping').textContent = t.shipping === 0 ? 'FREE' : '$' + t.shipping.toFixed(2);
    document.getElementById('sumTotal').textContent = '$' + t.total.toFixed(2);
    const note = document.getElementById('freeShipNote');
    if (note) note.style.display = t.shipping > 0 ? 'block' : 'none';

    renderRecommended(items[0].id);
  }

  function renderRecommended(refId) {
    const host = document.getElementById('recommended');
    if (!host) return;
    const plants = window.Botanica.plants;
    const ref = window.Botanica.getPlant(refId);
    const similar = plants
      .filter((p) => p.id !== refId)
      .sort((a, b) => (b.bestseller - a.bestseller) || (b.rating - a.rating))
      .slice(0, 8);
    host.innerHTML = similar.map((p) => window.Botanica.renderCard(p)).join('');
    const section = host.closest('section');
    if (section) section.classList.remove('hidden');
  }

  /* ── Checkout ─────────────────────────────────────────────── */
  function openCheckout() {
    if (!Store.getCart().length) return;
    document.getElementById('checkoutModal').classList.add('open');
  }

  async function submitOrder(ev) {
    ev.preventDefault();
    const btn = document.getElementById('coSubmit');
    const v = (id) => (document.getElementById(id) || {}).value || '';
    const name = v('coName'), email = v('coEmail'), phone = v('coPhone');
    const addr = v('coAddr'), city = v('coCity'), state = v('coState'), zip = v('coZip');

    if (!name || !email || !phone || !addr || !city || !state || !zip) {
      toast('Please fill in all delivery fields.', '⚠️');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) { toast('Please enter a valid email.', '⚠️'); return; }

    const items = enrichCart();
    const t = totals(items, appliedDiscount);
    const payload = {
      customer_name: name,
      customer_email: email,
      customer_phone: phone,
      shipping_address: { line1: addr, city, state, zip, country: 'India' },
      items: items.map((i) => ({ id: i.id, name: i.name, price: i.price, quantity: i.qty, image: i.image })),
      subtotal: t.subtotal,
      shipping: t.shipping,
      total: t.total,
      payment_method: 'cod',
    };

    // Loading spinner → success checkmark
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Placing order…';

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Order failed');
      finishOrder(data.order_id || 'BOT-' + Math.floor(100000 + Math.random() * 900000));
    } catch (err) {
      console.warn('[cart] backend unavailable — simulating order placement', err);
      finishOrder('BOT-' + Math.floor(100000 + Math.random() * 900000) + ' (demo)');
    }
  }

  function finishOrder(orderId) {
    const btn = document.getElementById('coSubmit');
    btn.disabled = false;
    btn.innerHTML = '<span class="check-pop">✓</span> Order Placed';
    document.getElementById('checkoutModal').classList.remove('open');
    document.getElementById('orderSuccess').classList.remove('hidden');
    document.getElementById('orderSuccess').querySelector('strong').textContent = orderId;
    Store.setCart([]);
    renderCartPage();
    toast('Order placed! Thank you 🌿', '🎉');
    setTimeout(() => { btn.innerHTML = 'Place Order'; }, 3000);
  }

  /* ── Event wiring ─────────────────────────────────────────── */
  function bindEvents() {
    document.addEventListener('click', (e) => {
      // Add to cart (cards, modals, wishlist panel, quick view)
      const add = e.target.closest('[data-add-to-cart]');
      if (add) {
        const id = add.dataset.addToCart;
        const plant = window.Botanica.getPlant(id);
        if (!plant) return;
        Store.addToCart(id, 1);
        syncCartServer(id, 1);
        flyToCart(add, plant.images[0]);
        toast(`<b>${plant.name}</b> added to cart`, '🛒');
        renderDrawer();
        if (add.dataset.wlRemove) { Store.toggleWishlist(id); renderWishlistPanel(); }
        return;
      }
      // Wishlist heart
      const wl = e.target.closest('[data-wishlist]');
      if (wl) {
        const id = wl.dataset.wishlist;
        const added = Store.toggleWishlist(id);
        wl.classList.toggle('active', added);
        wl.style.animation = 'badgePop 0.45s ease';
        setTimeout(() => (wl.style.animation = ''), 500);
        toast(added ? 'Added to wishlist 💚' : 'Removed from wishlist');
        renderWishlistPanel();
        return;
      }
      // Quantity + / −
      const inc = e.target.closest('[data-cart-inc]');
      const dec = e.target.closest('[data-cart-dec]');
      if (inc || dec) {
        const id = (inc || dec).dataset.cartInc || (inc || dec).dataset.cartDec;
        const entry = Store.getCart().find((i) => i.id === id);
        if (entry) {
          Store.updateQty(id, entry.qty + (inc ? 1 : -1));
          renderDrawer();
          if (document.body.dataset.page === 'cart') renderCartPage();
        }
        return;
      }
      // Remove item
      const rm = e.target.closest('[data-cart-remove]');
      if (rm) {
        const row = document.querySelector(`[data-row="${rm.dataset.cartRemove}"]`);
        if (row) { row.classList.add('removing'); setTimeout(() => { Store.removeFromCart(rm.dataset.cartRemove); renderDrawer(); if (document.body.dataset.page === 'cart') renderCartPage(); }, 300); }
        else { Store.removeFromCart(rm.dataset.cartRemove); renderDrawer(); if (document.body.dataset.page === 'cart') renderCartPage(); }
        return;
      }
    });

    // Open/close cart drawer
    const cartOpen = document.getElementById('cartOpen');
    if (cartOpen) cartOpen.addEventListener('click', openDrawer);
    const drawerClose = document.getElementById('drawerClose');
    if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
    const overlay = document.getElementById('cartOverlay');
    if (overlay) overlay.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeDrawer(); document.getElementById('checkoutModal')?.classList.remove('open'); } });

    // Wishlist dropdown
    const wishBtn = document.getElementById('wishlistBtn');
    const wishPanel = document.getElementById('wishlistPanel');
    if (wishBtn && wishPanel) {
      wishBtn.addEventListener('click', (e) => {
        e.preventDefault();
        renderWishlistPanel();
        wishPanel.classList.toggle('open');
      });
      document.addEventListener('click', (e) => {
        if (!wishPanel.contains(e.target) && !wishBtn.contains(e.target)) wishPanel.classList.remove('open');
      });
    }

    // Promo code
    const promoBtn = document.getElementById('promoApply');
    if (promoBtn) promoBtn.addEventListener('click', () => {
      const code = (document.getElementById('promoCode').value || '').trim().toUpperCase();
      const note = document.getElementById('promoNote');
      if (code === 'SAVE10') { appliedDiscount = 10; note.textContent = '✓ SAVE10 applied — 10% off!'; note.style.color = 'var(--success)'; }
      else if (code === 'GREEN15') { appliedDiscount = 15; note.textContent = '✓ GREEN15 applied — 15% off!'; note.style.color = 'var(--success)'; }
      else { appliedDiscount = 0; note.textContent = 'Invalid code. Try SAVE10 or GREEN15.'; note.style.color = 'var(--danger)'; }
      renderCartPage();
    });

    // Checkout flow
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) checkoutBtn.addEventListener('click', openCheckout);
    const coClose = document.getElementById('coClose');
    if (coClose) coClose.addEventListener('click', () => document.getElementById('checkoutModal').classList.remove('open'));
    const coForm = document.getElementById('coForm');
    if (coForm) coForm.addEventListener('submit', submitOrder);
  }

  /* ── Boot ─────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[cart] initialising');
    Store.syncBadges();
    bindEvents();
    renderDrawer();
    if (document.body.dataset.page === 'cart') renderCartPage();
  });

  // Keep drawer fresh whenever data finishes loading.
  window.addEventListener('botanica:ready', () => {
    renderDrawer();
    if (document.body.dataset.page === 'cart') renderCartPage();
  });
})();
