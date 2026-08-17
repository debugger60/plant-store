/**
 * server.js
 * ------------------------------------------------------------------
 * BOTANICA — Express server.
 *  • Serves the static frontend (HTML/CSS/JS/images) from the project root
 *  • Mounts the REST API under /api
 *  • Manages visitor sessions (session-based cart)
 *  • Provides the /api/users endpoints (register / login / profile / wishlist)
 * ------------------------------------------------------------------
 */

const path = require('path');
const express = require('express');
const session = require('express-session');
const cors = require('cors');

const config = require('./config/db.config');
const db = require('./database');

// Route modules
const plantsRouter = require('./routes/plants');
const cartRouter = require('./routes/cart');
const ordersRouter = require('./routes/orders');
const contactRouter = require('./routes/contact');
const authRouter = require('./routes/auth');

// User model helpers (bcrypt + validation)
const {
  validateRegister,
  validateLogin,
  hashPassword,
  comparePassword,
  sanitizeUser,
} = require('./models/User');

/* eslint-disable no-console */

// ── Initialise the database (seed on first run) ──────────────
db.init(process.argv.includes('--reseed'));

const app = express();

// ── Middleware ───────────────────────────────────────────────
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    name: 'botanica.sid',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: config.sessionMaxAge,
      secure: config.env === 'production',
    },
  })
);

// Tiny request logger (dev)
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    console.log(`[req] ${req.method} ${req.originalUrl}`);
  }
  next();
});

// ── Static frontend (index.html, css/, js/, images/, …) ──────
app.use(express.static(config.PROJECT_ROOT));

// ── API routes ───────────────────────────────────────────────
app.use('/api/plants', plantsRouter);
app.use('/api/cart', cartRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/contact', contactRouter);
app.use('/api/auth', authRouter);

// ── USERS API (inline router) ────────────────────────────────
const usersRouter = express.Router();

/** POST /api/users/register */
usersRouter.post('/register', async (req, res) => {
  const { error, value } = validateRegister(req.body);
  if (error) {
    return res.status(400).json({ error: 'Validation failed.', details: error.details.map((d) => d.message) });
  }
  const email = value.email.toLowerCase();
  if (db.users.byEmail(email)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  try {
    const password = await hashPassword(value.password);
    const user = db.users.create({ name: value.name, email, password, wishlist: [], order_history: [] });
    req.session.userId = user.id;
    res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('[users] register error:', err);
    res.status(500).json({ error: 'Could not create account.' });
  }
});

/** POST /api/users/login */
usersRouter.post('/login', async (req, res) => {
  const { error, value } = validateLogin(req.body);
  if (error) {
    return res.status(400).json({ error: 'Validation failed.', details: error.details.map((d) => d.message) });
  }
  const user = db.users.byEmail(value.email.toLowerCase());
  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

  const ok = await comparePassword(value.password, user.password);
  if (!ok) return res.status(401).json({ error: 'Invalid email or password.' });

  req.session.userId = user.id;
  res.status(200).json({ user: sanitizeUser(user) });
});

/** GET /api/users/profile — current session user */
usersRouter.get('/profile', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated.' });
  const user = db.users.byId(req.session.userId);
  if (!user) return res.status(401).json({ error: 'Session expired.' });
  res.status(200).json({ user: sanitizeUser(user) });
});

/** PUT /api/users/wishlist — body: { wishlist: [plantIds] } */
usersRouter.put('/wishlist', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated.' });
  const { wishlist } = req.body || {};
  if (!Array.isArray(wishlist)) return res.status(400).json({ error: 'wishlist must be an array.' });
  const updated = db.users.updateWishlist(req.session.userId, wishlist);
  if (!updated) return res.status(404).json({ error: 'User not found.' });
  res.status(200).json({ user: sanitizeUser(updated) });
});

app.use('/api/users', usersRouter);

// ── Health check ─────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.status(200).json({
    ok: true,
    service: 'BOTANICA API',
    engine: db.engine,
    plants: db.plants.all().length,
    time: new Date().toISOString(),
  });
});

// ── 404 for unknown API routes ───────────────────────────────
app.use('/api', (req, res) => {
  res.status(404).json({ error: `Unknown API route: ${req.method} ${req.originalUrl}` });
});

// ── Global error handler ─────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[server] unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

// ── Start ────────────────────────────────────────────────────
app.listen(config.port, '0.0.0.0', () => {
  console.log('┌──────────────────────────────────────────────┐');
  console.log('│           🌿  B O T A N I C A   🌿          │');
  console.log('└──────────────────────────────────────────────┘');
  console.log(`  Frontend : http://localhost:${config.port}/`);
  console.log(`  API      : http://localhost:${config.port}/api/health`);
  console.log(`  Engine   : ${db.engine}`);
  console.log(`  Env      : ${config.env}`);
});
