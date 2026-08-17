/**
 * routes/orders.js
 * ------------------------------------------------------------------
 * ORDERS API
 *   POST /api/orders              — create order
 *   GET  /api/orders              — list all (admin)
 *   GET  /api/orders/:id          — get one
 *   PUT  /api/orders/:id/status   — update status
 * ------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();
const db = require('../database');
const { validateOrder, ORDER_STATUSES } = require('../models/Order');

/** Generate a human-friendly order id like BOT-482913. */
function makeOrderId() {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `BOT-${n}`;
}

/** POST /api/orders — create a new order */
router.post('/', (req, res) => {
  const { error, value } = validateOrder(req.body);
  if (error) {
    return res.status(400).json({ error: 'Validation failed.', details: error.details.map((d) => d.message) });
  }

  // Re-verify stock for every line item before accepting the order.
  for (const item of value.items) {
    const plant = db.plants.byId(item.id);
    if (!plant) {
      return res.status(404).json({ error: `Plant "${item.id}" no longer exists.` });
    }
    if (plant.stock < item.quantity) {
      return res.status(409).json({ error: `Not enough stock for "${plant.name}" (${plant.stock} left).` });
    }
  }

  const order = db.orders.create({
    order_id: makeOrderId(),
    customer_name: value.customer_name,
    customer_email: value.customer_email,
    customer_phone: value.customer_phone,
    shipping_address: value.shipping_address,
    items: value.items,
    subtotal: value.subtotal,
    shipping: value.shipping,
    total: value.total,
    status: 'pending',
    payment_method: value.payment_method,
  });

  console.log(`[orders] created ${order.order_id} — ${order.items.length} line(s), total $${order.total}`);
  res.status(201).json(order);
});

/** GET /api/orders — list all */
router.get('/', (req, res) => {
  const orders = db.orders.all();
  res.status(200).json({ orders, total: orders.length });
});

/** GET /api/orders/:id */
router.get('/:id', (req, res) => {
  const order = db.orders.byId(req.params.id);
  if (!order) return res.status(404).json({ error: `Order "${req.params.id}" not found.` });
  res.status(200).json(order);
});

/** PUT /api/orders/:id/status — body: { status } */
router.put('/:id/status', (req, res) => {
  const { status } = req.body || {};
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${ORDER_STATUSES.join(', ')}.` });
  }
  const updated = db.orders.updateStatus(req.params.id, status);
  if (!updated) return res.status(404).json({ error: `Order "${req.params.id}" not found.` });
  console.log(`[orders] ${req.params.id} → ${status}`);
  res.status(200).json(updated);
});

module.exports = router;
