/**
 * database.js
 * ------------------------------------------------------------------
 * Database access layer for BOTANICA.
 *
 * Primary engine : SQLite via better-sqlite3 (zero-config, file-based).
 * Fallback      : a pure in-memory store (used if the native module
 *                 cannot be loaded) so the API always boots.
 *
 * Also acts as the seeder — `node backend/database.js --reseed`
 * drops and re-creates all tables with fresh sample data.
 * ------------------------------------------------------------------
 */

const fs = require('fs');
const path = require('path');
const config = require('./config/db.config');
const { SEED_PLANTS, SEED_USERS, SEED_ORDERS, SEED_MESSAGES } = require('./seed-data');
const { sanitizePlant } = require('./models/Plant');
const { sanitizeOrder } = require('./models/Order');
const { sanitizeUser, hashPassword } = require('./models/User');

/* eslint-disable no-console */

// ── Helpers ──────────────────────────────────────────────────
const slugify = (name) =>
  String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const now = () => new Date().toISOString();

let engine = 'memory'; // 'sqlite' | 'memory'
let sqlite = null; // Database instance (if available)

// ──────────────────────────────────────────────────────────────
//  Try to open SQLite
// ──────────────────────────────────────────────────────────────
try {
  const Database = require('better-sqlite3');
  fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
  sqlite = new Database(config.dbPath);
  sqlite.pragma('journal_mode = WAL');
  engine = 'sqlite';
  console.log(`[database] SQLite ready at ${config.dbPath}`);
} catch (err) {
  console.warn('[database] better-sqlite3 unavailable — falling back to in-memory store.', err.message);
  sqlite = null;
  engine = 'memory';
}

// ──────────────────────────────────────────────────────────────
//  In-memory store (fallback)
// ──────────────────────────────────────────────────────────────
const mem = {
  plants: [],
  orders: [],
  users: [],
  messages: [],
  seq: 1,
};

// ──────────────────────────────────────────────────────────────
//  SQLite schema
// ──────────────────────────────────────────────────────────────
function createTables() {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS plants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      scientific_name TEXT DEFAULT '',
      price REAL NOT NULL,
      sale_price REAL,
      category TEXT DEFAULT '[]',
      care_level TEXT DEFAULT 'beginner',
      light_requirement TEXT DEFAULT 'indirect-light',
      watering_frequency TEXT DEFAULT 'weekly',
      humidity TEXT DEFAULT 'medium',
      temperature_range TEXT DEFAULT '65-80°F',
      pet_friendly INTEGER DEFAULT 0,
      air_purifying INTEGER DEFAULT 0,
      description TEXT DEFAULT '',
      care_tips TEXT DEFAULT '[]',
      benefits TEXT DEFAULT '[]',
      height TEXT DEFAULT '',
      pot_size TEXT DEFAULT '',
      stock INTEGER DEFAULT 0,
      images TEXT DEFAULT '[]',
      rating REAL DEFAULT 4.5,
      reviews_count INTEGER DEFAULT 0,
      tags TEXT DEFAULT '[]',
      created_at TEXT,
      featured INTEGER DEFAULT 0,
      bestseller INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS orders (
      order_id TEXT PRIMARY KEY,
      customer_name TEXT,
      customer_email TEXT,
      customer_phone TEXT,
      shipping_address TEXT DEFAULT '{}',
      items TEXT DEFAULT '[]',
      subtotal REAL DEFAULT 0,
      shipping REAL DEFAULT 0,
      total REAL DEFAULT 0,
      status TEXT DEFAULT 'pending',
      payment_method TEXT DEFAULT 'card',
      created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT UNIQUE,
      password TEXT,
      wishlist TEXT DEFAULT '[]',
      order_history TEXT DEFAULT '[]',
      created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT,
      subject TEXT,
      message TEXT,
      status TEXT DEFAULT 'unread',
      created_at TEXT
    );
  `);
}

function seedSqlite() {
  const insertPlant = sqlite.prepare(`
    INSERT OR REPLACE INTO plants (
      id, name, scientific_name, price, sale_price, category, care_level,
      light_requirement, watering_frequency, humidity, temperature_range,
      pet_friendly, air_purifying, description, care_tips, benefits, height,
      pot_size, stock, images, rating, reviews_count, tags, created_at,
      featured, bestseller
    ) VALUES (
      @id, @name, @scientific_name, @price, @sale_price, @category, @care_level,
      @light_requirement, @watering_frequency, @humidity, @temperature_range,
      @pet_friendly, @air_purifying, @description, @care_tips, @benefits, @height,
      @pot_size, @stock, @images, @rating, @reviews_count, @tags, @created_at,
      @featured, @bestseller
    )`);

  const insertUser = sqlite.prepare(`
    INSERT OR REPLACE INTO users (id, name, email, password, wishlist, order_history, created_at)
    VALUES (@id, @name, @email, @password, @wishlist, @order_history, @created_at)`);

  const insertOrder = sqlite.prepare(`
    INSERT OR REPLACE INTO orders (
      order_id, customer_name, customer_email, customer_phone, shipping_address,
      items, subtotal, shipping, total, status, payment_method, created_at
    ) VALUES (
      @order_id, @customer_name, @customer_email, @customer_phone, @shipping_address,
      @items, @subtotal, @shipping, @total, @status, @payment_method, @created_at
    )`);

  const insertMessage = sqlite.prepare(`
    INSERT OR REPLACE INTO messages (id, name, email, subject, message, status, created_at)
    VALUES (@id, @name, @email, @subject, @message, @status, @created_at)`);

  const tx = sqlite.transaction(() => {
    for (const p of SEED_PLANTS) {
      insertPlant.run({
        id: slugify(p.name),
        name: p.name,
        scientific_name: p.scientific_name,
        price: p.price,
        sale_price: p.sale_price,
        category: JSON.stringify(p.category),
        care_level: p.care_level,
        light_requirement: p.light_requirement,
        watering_frequency: p.watering_frequency,
        humidity: p.humidity,
        temperature_range: p.temperature_range,
        pet_friendly: p.pet_friendly ? 1 : 0,
        air_purifying: p.air_purifying ? 1 : 0,
        description: p.description,
        care_tips: JSON.stringify(p.care_tips),
        benefits: JSON.stringify(p.benefits),
        height: p.height,
        pot_size: p.pot_size,
        stock: p.stock,
        images: JSON.stringify(p.images),
        rating: p.rating,
        reviews_count: p.reviews_count,
        tags: JSON.stringify(p.tags),
        created_at: now(),
        featured: p.featured ? 1 : 0,
        bestseller: p.bestseller ? 1 : 0,
      });
    }
    for (const u of SEED_USERS) {
      const hash = hashPasswordSync(u.password); // sync wrapper defined below
      insertUser.run({
        id: slugify(u.email),
        name: u.name,
        email: u.email,
        password: hash,
        wishlist: JSON.stringify(u.wishlist),
        order_history: JSON.stringify(u.order_history),
        created_at: now(),
      });
    }
    for (const o of SEED_ORDERS) {
      insertOrder.run({
        order_id: o.order_id,
        customer_name: o.customer_name,
        customer_email: o.customer_email,
        customer_phone: o.customer_phone,
        shipping_address: JSON.stringify(o.shipping_address),
        items: JSON.stringify(o.items),
        subtotal: o.subtotal,
        shipping: o.shipping,
        total: o.total,
        status: o.status,
        payment_method: o.payment_method,
        created_at: now(),
      });
    }
    for (const m of SEED_MESSAGES) {
      insertMessage.run({
        id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: m.name,
        email: m.email,
        subject: m.subject,
        message: m.message,
        status: m.status,
        created_at: now(),
      });
    }
  });
  tx();
}

function seedMemory() {
  mem.plants = SEED_PLANTS.map((p) =>
    sanitizePlant({ ...p, id: slugify(p.name), created_at: now() })
  );
  mem.orders = SEED_ORDERS.map((o) => ({ ...o, created_at: now() }));
  mem.users = SEED_USERS.map((u) => ({
    id: slugify(u.email),
    name: u.name,
    email: u.email,
    password: hashPasswordSync(u.password),
    wishlist: u.wishlist,
    order_history: u.order_history,
    created_at: now(),
  }));
  mem.messages = SEED_MESSAGES.map((m) => ({
    id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    ...m,
    created_at: now(),
  }));
}

// bcryptjs is async; provide a tiny sync wrapper for seeding.
function hashPasswordSync(plain) {
  try {
    const bcrypt = require('bcryptjs');
    return bcrypt.hashSync(String(plain), 10);
  } catch (e) {
    return `plain:${plain}`;
  }
}

// ── Initialise ───────────────────────────────────────────────
function init(reseed = false) {
  if (engine === 'sqlite') {
    createTables();
    const row = sqlite.prepare('SELECT COUNT(*) AS c FROM plants').get();
    if (reseed || row.c === 0) seedSqlite();
    console.log(`[database] ${sqlite.prepare('SELECT COUNT(*) AS c FROM plants').get().c} plants in catalog`);
  } else {
    if (reseed || mem.plants.length === 0) seedMemory();
    console.log(`[database] ${mem.plants.length} plants in memory catalog`);
  }
}

// ──────────────────────────────────────────────────────────────
//  PLANTS
// ──────────────────────────────────────────────────────────────
const plants = {
  all() {
    if (engine === 'memory') return mem.plants;
    const rows = sqlite.prepare('SELECT * FROM plants').all();
    return rows.map(sanitizePlant);
  },
  byId(id) {
    if (engine === 'memory') return mem.plants.find((p) => p.id === id) || null;
    const row = sqlite.prepare('SELECT * FROM plants WHERE id = ?').get(id);
    return sanitizePlant(row);
  },
  featured() {
    if (engine === 'memory') return mem.plants.filter((p) => p.featured);
    return sqlite.prepare('SELECT * FROM plants WHERE featured = 1').all().map(sanitizePlant);
  },
  search(q) {
    const needle = String(q).toLowerCase();
    const match = (p) =>
      p.name.toLowerCase().includes(needle) ||
      (p.scientific_name || '').toLowerCase().includes(needle) ||
      p.category.some((c) => c.includes(needle)) ||
      p.care_level.includes(needle) ||
      p.light_requirement.includes(needle) ||
      (p.tags || []).some((t) => t.includes(needle));
    return this.all().filter(match);
  },
  create(data) {
    const id = slugify(data.name) || `plant-${Date.now()}`;
    const full = sanitizePlant({ ...data, id, created_at: now() });
    if (engine === 'memory') {
      mem.plants.unshift(full);
    } else {
      const stmt = sqlite.prepare(`
        INSERT OR REPLACE INTO plants (
          id, name, scientific_name, price, sale_price, category, care_level,
          light_requirement, watering_frequency, humidity, temperature_range,
          pet_friendly, air_purifying, description, care_tips, benefits, height,
          pot_size, stock, images, rating, reviews_count, tags, created_at, featured, bestseller
        ) VALUES (@id, @name, @scientific_name, @price, @sale_price, @category, @care_level,
          @light_requirement, @watering_frequency, @humidity, @temperature_range,
          @pet_friendly, @air_purifying, @description, @care_tips, @benefits, @height,
          @pot_size, @stock, @images, @rating, @reviews_count, @tags, @created_at, @featured, @bestseller)`);
      stmt.run(rowToInsert(full));
    }
    return full;
  },
  update(id, data) {
    const existing = this.byId(id);
    if (!existing) return null;
    const merged = sanitizePlant({ ...existing, ...data, id });
    if (engine === 'memory') {
      const i = mem.plants.findIndex((p) => p.id === id);
      mem.plants[i] = merged;
    } else {
      const stmt = sqlite.prepare(`
        UPDATE plants SET
          name=@name, scientific_name=@scientific_name, price=@price, sale_price=@sale_price,
          category=@category, care_level=@care_level, light_requirement=@light_requirement,
          watering_frequency=@watering_frequency, humidity=@humidity, temperature_range=@temperature_range,
          pet_friendly=@pet_friendly, air_purifying=@air_purifying, description=@description,
          care_tips=@care_tips, benefits=@benefits, height=@height, pot_size=@pot_size,
          stock=@stock, images=@images, rating=@rating, reviews_count=@reviews_count,
          tags=@tags, featured=@featured, bestseller=@bestseller
        WHERE id=@id`);
      stmt.run(rowToInsert(merged));
    }
    return merged;
  },
  remove(id) {
    if (engine === 'memory') {
      const i = mem.plants.findIndex((p) => p.id === id);
      if (i === -1) return false;
      mem.plants.splice(i, 1);
      return true;
    }
    return sqlite.prepare('DELETE FROM plants WHERE id = ?').run(id).changes > 0;
  },
};

function rowToInsert(p) {
  return {
    id: p.id,
    name: p.name,
    scientific_name: p.scientific_name,
    price: p.price,
    sale_price: p.sale_price,
    category: JSON.stringify(p.category),
    care_level: p.care_level,
    light_requirement: p.light_requirement,
    watering_frequency: p.watering_frequency,
    humidity: p.humidity,
    temperature_range: p.temperature_range,
    pet_friendly: p.pet_friendly ? 1 : 0,
    air_purifying: p.air_purifying ? 1 : 0,
    description: p.description,
    care_tips: JSON.stringify(p.care_tips),
    benefits: JSON.stringify(p.benefits),
    height: p.height,
    pot_size: p.pot_size,
    stock: p.stock,
    images: JSON.stringify(p.images),
    rating: p.rating,
    reviews_count: p.reviews_count,
    tags: JSON.stringify(p.tags),
    created_at: p.created_at || now(),
    featured: p.featured ? 1 : 0,
    bestseller: p.bestseller ? 1 : 0,
  };
}

// ──────────────────────────────────────────────────────────────
//  ORDERS
// ──────────────────────────────────────────────────────────────
const orders = {
  all() {
    if (engine === 'memory') return mem.orders.map(sanitizeOrder);
    return sqlite.prepare('SELECT * FROM orders').all().map(sanitizeOrder);
  },
  byId(id) {
    if (engine === 'memory') return mem.orders.find((o) => o.order_id === id) || null;
    return sanitizeOrder(sqlite.prepare('SELECT * FROM orders WHERE order_id = ?').get(id));
  },
  create(order) {
    const full = sanitizeOrder({ ...order, created_at: now() });
    if (engine === 'memory') {
      mem.orders.unshift(full);
    } else {
      sqlite.prepare(`
        INSERT OR REPLACE INTO orders (
          order_id, customer_name, customer_email, customer_phone, shipping_address,
          items, subtotal, shipping, total, status, payment_method, created_at
        ) VALUES (@order_id, @customer_name, @customer_email, @customer_phone, @shipping_address,
          @items, @subtotal, @shipping, @total, @status, @payment_method, @created_at)`)
        .run({
          order_id: full.order_id,
          customer_name: full.customer_name,
          customer_email: full.customer_email,
          customer_phone: full.customer_phone,
          shipping_address: JSON.stringify(full.shipping_address),
          items: JSON.stringify(full.items),
          subtotal: full.subtotal,
          shipping: full.shipping,
          total: full.total,
          status: full.status,
          payment_method: full.payment_method,
          created_at: full.created_at,
        });
    }
    return full;
  },
  updateStatus(id, status) {
    if (engine === 'memory') {
      const o = mem.orders.find((x) => x.order_id === id);
      if (!o) return null;
      o.status = status;
      return sanitizeOrder(o);
    }
    sqlite.prepare('UPDATE orders SET status = ? WHERE order_id = ?').run(status, id);
    return this.byId(id);
  },
};

// ──────────────────────────────────────────────────────────────
//  USERS
// ──────────────────────────────────────────────────────────────
const users = {
  all() {
    if (engine === 'memory') return mem.users;
    return sqlite.prepare('SELECT * FROM users').all();
  },
  byEmail(email) {
    if (engine === 'memory') return mem.users.find((u) => u.email === email) || null;
    return sqlite.prepare('SELECT * FROM users WHERE email = ?').get(email) || null;
  },
  byId(id) {
    if (engine === 'memory') return mem.users.find((u) => u.id === id) || null;
    return sqlite.prepare('SELECT * FROM users WHERE id = ?').get(id) || null;
  },
  create(user) {
    const full = { ...user, id: user.id || slugify(user.email), created_at: now() };
    if (engine === 'memory') {
      mem.users.unshift(full);
    } else {
      sqlite.prepare(`
        INSERT OR REPLACE INTO users (id, name, email, password, wishlist, order_history, created_at)
        VALUES (@id, @name, @email, @password, @wishlist, @order_history, @created_at)`)
        .run({
          id: full.id,
          name: full.name,
          email: full.email,
          password: full.password,
          wishlist: JSON.stringify(full.wishlist || []),
          order_history: JSON.stringify(full.order_history || []),
          created_at: full.created_at,
        });
    }
    return full;
  },
  updateWishlist(id, wishlist) {
    if (engine === 'memory') {
      const u = mem.users.find((x) => x.id === id);
      if (!u) return null;
      u.wishlist = wishlist;
      return u;
    }
    sqlite.prepare('UPDATE users SET wishlist = ? WHERE id = ?').run(JSON.stringify(wishlist), id);
    return this.byId(id);
  },
};

// ──────────────────────────────────────────────────────────────
//  MESSAGES
// ──────────────────────────────────────────────────────────────
const messages = {
  all() {
    if (engine === 'memory') return mem.messages;
    return sqlite.prepare('SELECT * FROM messages').all();
  },
  create(msg) {
    const full = { id: `msg-${Date.now()}-${Math.floor(Math.random() * 10000)}`, ...msg, status: 'unread', created_at: now() };
    if (engine === 'memory') {
      mem.messages.unshift(full);
    } else {
      sqlite.prepare(`
        INSERT INTO messages (id, name, email, subject, message, status, created_at)
        VALUES (@id, @name, @email, @subject, @message, @status, @created_at)`)
        .run(full);
    }
    return full;
  },
  updateStatus(id, status) {
    if (engine === 'memory') {
      const m = mem.messages.find((x) => x.id === id);
      if (!m) return null;
      m.status = status;
      return m;
    }
    sqlite.prepare('UPDATE messages SET status = ? WHERE id = ?').run(status, id);
    return sqlite.prepare('SELECT * FROM messages WHERE id = ?').get(id);
  },
};

// ── CLI: `node backend/database.js --reseed` ─────────────────
if (require.main === module) {
  const reseed = process.argv.includes('--reseed');
  init(reseed);
  console.log('[database] seeding complete ✔');
}

module.exports = {
  engine,
  init,
  plants,
  orders,
  users,
  messages,
  slugify,
  now,
};
