/**
 * Plant model
 * ------------------------------------------------------------------
 * Defines the plant schema, the Joi validation rules used by the
 * admin endpoints (POST/PUT) and a `sanitizePlant` helper that makes
 * sure every plant object leaving the API has a consistent shape.
 *
 * The same structure is expressed as a Mongoose schema definition
 * (exported as `mongooseSchema`) so the project can be switched to
 * MongoDB without changing the API contract.
 * ------------------------------------------------------------------
 */

const Joi = require('joi');

// ── Enumerations ────────────────────────────────────────────
const CATEGORIES = ['tropical', 'succulent', 'flowering', 'air-purifying', 'herb', 'cactus'];
const CARE_LEVELS = ['beginner', 'intermediate', 'expert'];
const LIGHT_LEVELS = ['low-light', 'indirect-light', 'bright-indirect', 'full-sun'];
const WATER_FREQUENCIES = ['daily', 'weekly', 'bi-weekly', 'monthly'];
const HUMIDITY_LEVELS = ['low', 'medium', 'high'];

// ── Joi validation schema (used on POST /api/plants & PUT) ──
const plantJoiSchema = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  scientific_name: Joi.string().max(160).allow('').default(''),
  price: Joi.number().min(0).required(),
  sale_price: Joi.number().min(0).allow(null).default(null),
  category: Joi.array().items(Joi.string().valid(...CATEGORIES)).min(1).default(['tropical']),
  care_level: Joi.string().valid(...CARE_LEVELS).required(),
  light_requirement: Joi.string().valid(...LIGHT_LEVELS).required(),
  watering_frequency: Joi.string().valid(...WATER_FREQUENCIES).required(),
  humidity: Joi.string().valid(...HUMIDITY_LEVELS).required(),
  temperature_range: Joi.string().max(80).default('65-80°F'),
  pet_friendly: Joi.boolean().default(false),
  air_purifying: Joi.boolean().default(false),
  description: Joi.string().max(2500).default(''),
  care_tips: Joi.array().items(Joi.string()).default([]),
  benefits: Joi.array().items(Joi.string()).default([]),
  height: Joi.string().max(60).default('1-2 ft'),
  pot_size: Joi.string().max(60).default('6 inch'),
  stock: Joi.number().integer().min(0).default(0),
  images: Joi.array().items(Joi.string().uri({ allowRelative: true })).default([]),
  rating: Joi.number().min(0).max(5).default(4.5),
  reviews_count: Joi.number().integer().min(0).default(0),
  tags: Joi.array().items(Joi.string()).default([]),
  featured: Joi.boolean().default(false),
  bestseller: Joi.boolean().default(false),
});

// ── Mongoose-style schema definition (reference / future use) ─
const mongooseSchema = {
  name: { type: String, required: true, trim: true, maxlength: 120 },
  scientific_name: { type: String, trim: true, default: '' },
  price: { type: Number, required: true, min: 0 },
  sale_price: { type: Number, default: null },
  category: { type: [String], enum: CATEGORIES, default: [] },
  care_level: { type: String, enum: CARE_LEVELS, required: true },
  light_requirement: { type: String, enum: LIGHT_LEVELS, required: true },
  watering_frequency: { type: String, enum: WATER_FREQUENCIES, required: true },
  humidity: { type: String, enum: HUMIDITY_LEVELS, required: true },
  temperature_range: { type: String, default: '65-80°F' },
  pet_friendly: { type: Boolean, default: false },
  air_purifying: { type: Boolean, default: false },
  description: { type: String, default: '' },
  care_tips: { type: [String], default: [] },
  benefits: { type: [String], default: [] },
  height: { type: String, default: '' },
  pot_size: { type: String, default: '' },
  stock: { type: Number, default: 0 },
  images: { type: [String], default: [] },
  rating: { type: Number, min: 0, max: 5, default: 4.5 },
  reviews_count: { type: Number, default: 0 },
  tags: { type: [String], default: [] },
  created_at: { type: Date, default: Date.now },
  featured: { type: Boolean, default: false },
  bestseller: { type: Boolean, default: false },
};

/**
 * Validate a plant payload. Returns the Joi result object.
 */
function validatePlant(data) {
  return plantJoiSchema.validate(data, { abortEarly: false, stripUnknown: true });
}

/**
 * Normalise a plant object coming from the database (rows store arrays
 * and booleans as JSON text) so every field is guaranteed to exist.
 */
function sanitizePlant(p) {
  if (!p) return null;
  const parseArr = (v, fb) => {
    if (Array.isArray(v)) return v;
    if (typeof v === 'string' && v) { try { return JSON.parse(v); } catch (e) { return v.split(','); } }
    return fb;
  };
  const parseBool = (v, fb) => (v === null || v === undefined ? fb : Boolean(v));
  return {
    id: p.id,
    name: p.name || '',
    scientific_name: p.scientific_name || '',
    price: Number(p.price) || 0,
    sale_price: p.sale_price === null || p.sale_price === undefined ? null : Number(p.sale_price),
    category: parseArr(p.category, []),
    care_level: p.care_level || 'beginner',
    light_requirement: p.light_requirement || 'indirect-light',
    watering_frequency: p.watering_frequency || 'weekly',
    humidity: p.humidity || 'medium',
    temperature_range: p.temperature_range || '65-80°F',
    pet_friendly: parseBool(p.pet_friendly, false),
    air_purifying: parseBool(p.air_purifying, false),
    description: p.description || '',
    care_tips: parseArr(p.care_tips, []),
    benefits: parseArr(p.benefits, []),
    height: p.height || '',
    pot_size: p.pot_size || '',
    stock: Number(p.stock) || 0,
    images: parseArr(p.images, []),
    rating: Number(p.rating) || 4.5,
    reviews_count: Number(p.reviews_count) || 0,
    tags: parseArr(p.tags, []),
    created_at: p.created_at || null,
    featured: parseBool(p.featured, false),
    bestseller: parseBool(p.bestseller, false),
  };
}

module.exports = {
  CATEGORIES,
  CARE_LEVELS,
  LIGHT_LEVELS,
  WATER_FREQUENCIES,
  HUMIDITY_LEVELS,
  plantJoiSchema,
  mongooseSchema,
  validatePlant,
  sanitizePlant,
};
