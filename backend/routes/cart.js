/**
 * routes/cart.js
 * ------------------------------------------------------------------
 * CART API (session based — one cart per visitor session)
 *   GET    /api/cart               — get cart
 *   POST   /api/cart/add           — add item { id, quantity }
 *   PUT    /api/cart/update        — update quantity { id, quantity }
 *   DELETE /api/cart/remove/:id    — remove item
 *   DELETE /api/cart/clear         — clear cart
 *
 * The cart stores `{ id, quantity }` entries and is enriched with the
 * latest plant data + pricing on every read, so it is always in sync
 * with the catalog.
 * ------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();
const db = require('../database');

const CART_KEY = 'cart';

/** Shape the session cart into a client-ready object with totals. */
function buildCart(session) {
  const items = (session[CART_KEY] && session[CART_KEY].items) || [];
  const enriched = [];
  let subtotal = 0;

  for (const entry of items) {
    const plant = db.plants.byId(entry.id);
    if (!plant) continue; // plant no longer exists → drop silently
    const price = plant.sale_price !== null && plant.sale_price !== undefined ? plant.sale_price : plant.price;
    const qty = Math.max(1, entry.quantity || 1);
    const lineTotal = price * qty;
    subtotal += lineTotal;
    enriched.push({
      id: plant.id,
      name: plant.name,
      price,
      original_price: plant.price,
      quantity: qty,
      image: plant.images[0] || '',
      stock: plant.stock,
      line_total: Number(lineTotal.toFixed(2)),
    });
  }

  const shipping = subtotal >= 50 || subtotal === 0 ? 0 : 7.99;
  return {
    items: enriched,
    count: enriched.reduce((n, i) => n + i.quantity, 0),
    subtotal: Number(subtotal.toFixed(2)),
    shipping: Number(shipping.toFixed(2)),
    total: Number((subtotal + shipping).toFixed(2)),
  };
}

function saveItems(session, items) {
  session[CART_KEY] = { items };
}

/** GET /api/cart */
router.get('/', (req, res) => {
  const cart = buildCart(req.session);
  res.status(200).json(cart);
});

/** POST /api/cart/add — body: { id, quantity? } */
router.post('/add', (req, res) => {
  const { id, quantity } = req.body || {};
  if (!id) return res.status(400).json({ error: 'Missing plant id.' });
  const plant = db.plants.byId(String(id));
  if (!plant) return res.status(404).json({ error: 'Plant not found.' });

  const qty = Math.min(99, Math.max(1, parseInt(quantity, 10) || 1));
  const items = (req.session[CART_KEY] && req.session[CART_KEY].items) || [];
  const existing = items.find((i) => i.id === String(id));
  if (existing) existing.quantity = Math.min(99, existing.quantity + qty);
  else items.push({ id: String(id), quantity: qty });

  saveItems(req.session, items);
  const cart = buildCart(req.session);
  console.log(`[cart] added ${id} x${qty} → ${cart.count} items`);
  res.status(200).json(cart);
});

/** PUT /api/cart/update — body: { id, quantity } */
router.put('/update', (req, res) => {
  const { id, quantity } = req.body || {};
  if (!id) return res.status(400).json({ error: 'Missing plant id.' });
  const qty = parseInt(quantity, 10);
  if (Number.isNaN(qty) || qty < 1) return res.status(400).json({ error: 'Quantity must be ≥ 1.' });

  const items = (req.session[CART_KEY] && req.session[CART_KEY].items) || [];
  const entry = items.find((i) => i.id === String(id));
  if (!entry) return res.status(404).json({ error: 'Item not in cart.' });
  entry.quantity = Math.min(99, qty);

  saveItems(req.session, items);
  res.status(200).json(buildCart(req.session));
});

/** DELETE /api/cart/remove/:id */
router.delete('/remove/:id', (req, res) => {
  const items = ((req.session[CART_KEY] && req.session[CART_KEY].items) || []).filter(
    (i) => i.id !== String(req.params.id)
  );
  saveItems(req.session, items);
  res.status(200).json(buildCart(req.session));
});

/** DELETE /api/cart/clear */
router.delete('/clear', (req, res) => {
  saveItems(req.session, []);
  res.status(200).json(buildCart(req.session));
});

module.exports = router;
