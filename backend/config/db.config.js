/**
 * db.config.js
 * ------------------------------------------------------------------
 * Centralised configuration for the BOTANICA backend.
 * Loads values from the `.env` file at the project root via dotenv,
 * then exposes sensible defaults for every setting.
 * ------------------------------------------------------------------
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const PROJECT_ROOT = path.join(__dirname, '..', '..');

module.exports = {
  // ── Server ────────────────────────────────────────────────
  port: parseInt(process.env.PORT, 10) || 4000,
  env: process.env.NODE_ENV || 'development',

  // ── Session ───────────────────────────────────────────────
  sessionSecret: process.env.SESSION_SECRET || 'botanica_insecure_dev_secret',
  sessionMaxAge: 1000 * 60 * 60 * 24, // 24 hours

  // ── Database ──────────────────────────────────────────────
  // Resolve the SQLite path relative to the project root.
  dbPath: process.env.DB_PATH
    ? path.resolve(PROJECT_ROOT, process.env.DB_PATH)
    : path.join(__dirname, '..', 'data', 'botanica.db'),

  // Optional MongoDB connection (only used when USE_MONGODB=true)
  useMongo: String(process.env.USE_MONGODB).toLowerCase() === 'true',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/botanica',

  // ── CORS ──────────────────────────────────────────────────
  corsOrigin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',

  PROJECT_ROOT,
};
