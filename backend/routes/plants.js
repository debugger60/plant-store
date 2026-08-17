/**
 * routes/plants.js
 * ------------------------------------------------------------------
 * PLANT API
 *   GET    /api/plants             — list (with filters, sort, pagination)
 *   GET    /api/plants/featured    — featured plants
 *   GET    /api/plants/search?q=   — full-text-ish search
 *   GET    /api/plants/:id         — single plant
 *   POST   /api/plants             — create (admin)
 *   PUT    /api/plants/:id         — update (admin)
 *   DELETE /api/plants/:id         — delete (admin)
 * ------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();
const db = require('../database');
const { validatePlant } = require('../models/Plant');

/** Effective (display) price for a plant — respects sales. */
const effectivePrice = (p) => (p.sale_price !== null && p.sale_price !== undefined ? p.sale_price : p.price);

/**
 * Parse a comma-separated query value into an array.
 */
function toList(v) {
  if (v === undefined || v === null || v === '') return null;
  return String(v).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
}

/**
 * Apply all supported filters + sorting + pagination to the catalog.
 */
function queryCatalog(req) {
  const q = req.query;
  let list = db.plants.all();

  // Text search
  if (q.q) list = db.plants.search(q.q);

  // Exact-match filter groups (comma-separated → OR within a group)
  const care = toList(q.care_level);
  if (care) list = list.filter((p) => care.includes(p.care_level));
  const light = toList(q.light_requirement);
  if (light) list = list.filter((p) => light.includes(p.light_requirement));
  const cat = toList(q.category);
  if (cat) list = list.filter((p) => p.category.some((c) => cat.includes(c)));
  const water = toList(q.watering_frequency);
  if (water) list = list.filter((p) => water.includes(p.watering_frequency));
  const humid = toList(q.humidity);
  if (humid) list = list.filter((p) => humid.includes(p.humidity));

  // Boolean filters
  if (q.pet_friendly === 'true') list = list.filter((p) => p.pet_friendly);
  if (q.air_purifying === 'true') list = list.filter((p) => p.air_purifying);
  if (q.featured === 'true') list = list.filter((p) => p.featured);
  if (q.bestseller === 'true') list = list.filter((p) => p.bestseller);
  if (q.sale === 'true') list = list.filter((p) => p.sale_price !== null && p.sale_price !== undefined);

  // Price range (applied on effective price)
  const min = parseFloat(q.min_price);
  const max = parseFloat(q.max_price);
  if (!Number.isNaN(min)) list = list.filter((p) => effectivePrice(p) >= min);
  if (!Number.isNaN(max)) list = list.filter((p) => effectivePrice(p) <= max);

  // Sorting
  switch (q.sort) {
    case 'price_asc': list.sort((a, b) => effectivePrice(a) - effectivePrice(b)); break;
    case 'price_desc': list.sort((a, b) => effectivePrice(b) - effectivePrice(a)); break;
    case 'rating': list.sort((a, b) => b.rating - a.rating); break;
    case 'name': list.sort((a, b) => a.name.localeCompare(b.name)); break;
    case 'newest': list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)); break;
    default: // 'featured' — featured + bestsellers first
      list.sort((a, b) => (b.featured - a.featured) || (b.bestseller - a.bestseller) || (b.rating - a.rating));
  }

  // Pagination
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(q.limit, 10) || 12));
  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const plants = list.slice(start, start + limit);

  return { plants, total, page, limit, pages };
}

/** GET /api/plants — list with filters */
router.get('/', (req, res) => {
  try {
    const result = queryCatalog(req);
    console.log(`[plants] GET / ?${new URLSearchParams(req.query)} → ${result.total} matches`);
    res.status(200).json(result);
  } catch (err) {
    console.error('[plants] list error:', err);
    res.status(500).json({ error: 'Failed to fetch plants.' });
  }
});

/** GET /api/plants/featured — featured plants */
router.get('/featured', (req, res) => {
  try {
    const featured = db.plants.featured();
    res.status(200).json({ plants: featured, total: featured.length });
  } catch (err) {
    console.error('[plants] featured error:', err);
    res.status(500).json({ error: 'Failed to fetch featured plants.' });
  }
});

/** GET /api/plants/search?q= — search */
router.get('/search', (req, res) => {
  try {
    const q = req.query.q || '';
    const results = db.plants.search(q);
    res.status(200).json({ query: q, plants: results, total: results.length });
  } catch (err) {
    console.error('[plants] search error:', err);
    res.status(500).json({ error: 'Search failed.' });
  }
});

/** GET /api/plants/:id — single plant */
router.get('/:id', (req, res) => {
  const plant = db.plants.byId(req.params.id);
  if (!plant) return res.status(404).json({ error: `Plant "${req.params.id}" not found.` });
  res.status(200).json(plant);
});

/** POST /api/plants — create (admin) */
router.post('/', (req, res) => {
  const { error, value } = validatePlant(req.body);
  if (error) {
    return res.status(400).json({ error: 'Validation failed.', details: error.details.map((d) => d.message) });
  }
  const created = db.plants.create(value);
  console.log(`[plants] created ${created.id}`);
  res.status(201).json(created);
});

/** PUT /api/plants/:id — update (admin) */
router.put('/:id', (req, res) => {
  const { error, value } = validatePlant({ ...req.body });
  if (error) {
    return res.status(400).json({ error: 'Validation failed.', details: error.details.map((d) => d.message) });
  }
  const updated = db.plants.update(req.params.id, value);
  if (!updated) return res.status(404).json({ error: `Plant "${req.params.id}" not found.` });
  console.log(`[plants] updated ${updated.id}`);
  res.status(200).json(updated);
});

/** DELETE /api/plants/:id — delete (admin) */
router.delete('/:id', (req, res) => {
  const ok = db.plants.remove(req.params.id);
  if (!ok) return res.status(404).json({ error: `Plant "${req.params.id}" not found.` });
  console.log(`[plants] deleted ${req.params.id}`);
  res.status(204).send();
});

module.exports = router;
