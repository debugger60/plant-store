/**
 * Order model
 * ------------------------------------------------------------------
 * Schema + Joi validation + sanitizer for customer orders.
 * ------------------------------------------------------------------
 */

const Joi = require('joi');

const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered'];
const PAYMENT_METHODS = ['card', 'cod', 'upi', 'paypal'];

// ── Joi schema used on POST /api/orders ─────────────────────
const orderJoiSchema = Joi.object({
  customer_name: Joi.string().min(2).max(120).required(),
  customer_email: Joi.string().email().required(),
  customer_phone: Joi.string().pattern(/^[+\d][\d\s-]{6,17}$/).required(),
  shipping_address: Joi.object({
    line1: Joi.string().required(),
    line2: Joi.string().allow('').default(''),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zip: Joi.string().required(),
    country: Joi.string().default('India'),
  }).required(),
  items: Joi.array()
    .items(
      Joi.object({
        id: Joi.alternatives().try(Joi.string(), Joi.number()).required(),
        name: Joi.string().required(),
        price: Joi.number().min(0).required(),
        quantity: Joi.number().integer().min(1).max(99).required(),
        image: Joi.string().allow('').default(''),
      })
    )
    .min(1)
    .required(),
  subtotal: Joi.number().min(0).required(),
  shipping: Joi.number().min(0).default(0),
  total: Joi.number().min(0).required(),
  payment_method: Joi.string().valid(...PAYMENT_METHODS).default('card'),
});

/**
 * Validate an order payload (Joi result object).
 */
function validateOrder(data) {
  return orderJoiSchema.validate(data, { abortEarly: false, stripUnknown: true });
}

/**
 * Normalise an order row from the database.
 */
function sanitizeOrder(o) {
  if (!o) return null;
  const parseJson = (v, fb) => {
    if (typeof v === 'object' && v !== null) return v;
    if (typeof v === 'string' && v) { try { return JSON.parse(v); } catch (e) { return fb; } }
    return fb;
  };
  return {
    order_id: o.order_id,
    customer_name: o.customer_name || '',
    customer_email: o.customer_email || '',
    customer_phone: o.customer_phone || '',
    shipping_address: parseJson(o.shipping_address, {}),
    items: parseJson(o.items, []),
    subtotal: Number(o.subtotal) || 0,
    shipping: Number(o.shipping) || 0,
    total: Number(o.total) || 0,
    status: o.status || 'pending',
    payment_method: o.payment_method || 'card',
    created_at: o.created_at || new Date().toISOString(),
  };
}

module.exports = { ORDER_STATUSES, PAYMENT_METHODS, orderJoiSchema, validateOrder, sanitizeOrder };
