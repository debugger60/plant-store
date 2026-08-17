/**
 * User model
 * ------------------------------------------------------------------
 * Schema, Joi validation, and password hashing helpers (bcryptjs).
 * ------------------------------------------------------------------
 */

const Joi = require('joi');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

// ── Joi schemas ─────────────────────────────────────────────
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(80).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(72).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

// ── Mongoose-style reference definition ─────────────────────
const mongooseSchema = {
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true }, // bcrypt hash
  wishlist: { type: [String], default: [] }, // plant ids
  order_history: { type: [String], default: [] }, // order ids
  created_at: { type: Date, default: Date.now },
};

/**
 * Validate registration payload.
 */
function validateRegister(data) {
  return registerSchema.validate(data, { abortEarly: false, stripUnknown: true });
}

/**
 * Validate login payload.
 */
function validateLogin(data) {
  return loginSchema.validate(data, { abortEarly: false, stripUnknown: true });
}

/**
 * Hash a plain-text password.
 * @returns {Promise<string>}
 */
async function hashPassword(plain) {
  return bcrypt.hash(String(plain), SALT_ROUNDS);
}

/**
 * Compare a plain-text password against a stored hash.
 * Returns false (instead of throwing) if the hash is empty or malformed —
 * e.g. accounts created via passwordless OTP login.
 * @returns {Promise<boolean>}
 */
async function comparePassword(plain, hash) {
  try {
    return await bcrypt.compare(String(plain), String(hash));
  } catch (err) {
    return false;
  }
}

/**
 * Remove sensitive fields before sending a user to the client.
 */
function sanitizeUser(u) {
  if (!u) return null;
  const parseArr = (v) => {
    if (Array.isArray(v)) return v;
    if (typeof v === 'string' && v) { try { return JSON.parse(v); } catch (e) { return []; } }
    return [];
  };
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    wishlist: parseArr(u.wishlist),
    order_history: parseArr(u.order_history),
    created_at: u.created_at,
  };
}

module.exports = {
  SALT_ROUNDS,
  registerSchema,
  loginSchema,
  mongooseSchema,
  validateRegister,
  validateLogin,
  hashPassword,
  comparePassword,
  sanitizeUser,
};
