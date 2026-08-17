# 🌿 BOTANICA — Indoor Plant Shop

A complete, fully-functional indoor plant shop website with a **vanilla HTML/CSS/JS frontend** and a **Node.js + Express backend** (SQLite via better-sqlite3, with MongoDB-ready schemas).

![BOTANICA](images/plants/monstera.jpg)

---

## ✨ Highlights

- **6 pages** — Home, Shop (with filters), Product Detail, Cart, About, Contact
- **20+ CSS keyframe animations** — floating leaves, growing-stem loader, typewriter, page-wipe transitions, ripple, shimmer, fly-to-cart, 3D card tilt, marquee, particles, counters…
- **Scroll-triggered effects** via IntersectionObserver (reveal, underline draw, counters, timeline, parallax)
- **Interactive tools** — Plant Quiz, Care Calculator, Light Meter, Smart Search (with "did you mean?"), Quick View modal, Recently Viewed
- **Persistent cart & wishlist** (localStorage) + session cart on the backend
- **OTP (passwordless) login** — enter email → get a 6-digit code → verified & signed in (first login auto-registers; wishlist syncs to your account)
- **Fully functional contact form** — frontend + backend validation, messages saved to the database, reference ID on success
- **REST API** with Joi validation, bcrypt password hashing, CORS and proper HTTP status codes
- **Fully responsive** — mobile bottom nav, filter bottom-sheet, sticky add-to-cart, touch carousels
- **`prefers-reduced-motion`** respected throughout

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. (optional) configure environment
cp .env.example .env   # .env is already provided as a template

# 3. Start the server (serves BOTH the frontend and the API)
npm start
```

Then open **http://localhost:4000** in your browser.

- Frontend (static): `http://localhost:4000/`
- API health check: `http://localhost:4000/api/health`
- Dev mode with auto-restart: `npm run dev`
- Re-seed the database: `npm run seed`

> **No database server required.** On first run the SQLite database is created and seeded automatically with **24 plants**, sample users, orders and messages. If `better-sqlite3` cannot be built, the API transparently falls back to an in-memory store — and the frontend falls back to an embedded catalog if the API is unreachable, so the site always works.

---

## 📁 Project Structure

```
├── index.html               Homepage (11 sections)
├── shop.html                Shop with filter sidebar
├── plant-detail.html        Product page
├── cart.html                Cart + checkout
├── about.html               Story, team, timeline, values
├── contact.html             Form, stores, FAQ, live chat
├── css/
│   ├── style.css            Theme, layout, components
│   ├── animations.css       All keyframes + motion utilities
│   └── responsive.css       4 breakpoints (320 → 1440+)
├── js/
│   ├── main.js              Catalog loader + page logic + quiz/tools
│   ├── animations.js        Loader, particles, typewriter, tilt, ripple…
│   ├── scroll-effects.js    IntersectionObserver reveals/counters/parallax
│   ├── cart.js              Cart/wishlist store, drawer, fly-to-cart, checkout
│   └── filter.js            Shop filtering/sorting/pagination
├── backend/
│   ├── server.js            Express app + users API
│   ├── database.js          SQLite (better-sqlite3) + in-memory fallback
│   ├── seed-data.js         24-plant catalog + sample data
│   ├── config/db.config.js  Env configuration
│   ├── models/              Plant.js · Order.js · User.js (Joi + schemas)
│   └── routes/              plants.js · cart.js · orders.js · contact.js
├── images/plants/           Plant photography (24 images)
├── package.json
└── .env                     Environment template
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/plants` | List plants (filters, sort, pagination) |
| GET | `/api/plants/:id` | Single plant |
| GET | `/api/plants/featured` | Featured plants |
| GET | `/api/plants/search?q=` | Search plants |
| POST/PUT/DELETE | `/api/plants(/:id)` | Admin CRUD (Joi-validated) |
| GET | `/api/cart` | Session cart |
| POST | `/api/cart/add` | Add item `{ id, quantity }` |
| PUT | `/api/cart/update` | Update quantity |
| DELETE | `/api/cart/remove/:id` | Remove item |
| DELETE | `/api/cart/clear` | Clear cart |
| POST | `/api/orders` | Create order (stock-checked) |
| GET | `/api/orders(/:id)` | List / get order |
| PUT | `/api/orders/:id/status` | Update status |
| POST | `/api/contact` | Submit contact message |
| GET | `/api/contact/messages` | List messages |
| POST | `/api/users/register` | Register (bcrypt) |
| POST | `/api/users/login` | Password login |
| GET | `/api/users/profile` | Session profile |
| PUT | `/api/users/wishlist` | Update wishlist |

**OTP (passwordless) auth:**

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/request-otp` | Generate + send a 6-digit OTP |
| POST | `/api/auth/verify-otp` | Verify OTP → auto-login (creates user on first login) |
| POST | `/api/auth/logout` | End session |
| GET | `/api/auth/me` | Current session user |

**Filter query parameters** — `care_level`, `light_requirement`, `category`, `watering_frequency`, `humidity`, `pet_friendly=true`, `air_purifying=true`, `featured`, `bestseller`, `sale`, `min_price`, `max_price`, `sort` (`price_asc`, `price_desc`, `rating`, `name`, `newest`), `page`, `limit`.

Example:

```
GET /api/plants?care_level=beginner&pet_friendly=true&min_price=10&max_price=100&sort=price_asc&page=1&limit=12
```

---

## 🛠 Tech Stack

- **Frontend** — HTML5, CSS3 (custom properties, Grid/Flexbox), Vanilla JS, IntersectionObserver, Web Animations, localStorage
- **Backend** — Node.js, Express, express-session, bcryptjs, Joi, CORS, dotenv
- **Database** — better-sqlite3 (default) · Mongoose schemas provided for MongoDB
- **Fonts** — Playfair Display, Poppins, Dancing Script (Google Fonts)

---

## 🎨 Theming

All colours and fonts are CSS custom properties in `css/style.css` under `:root`:

```css
--primary: #2D5016;   /* deep forest green */
--secondary: #7CB342; /* fresh leaf green */
--accent: #F9A825;    /* warm sunlight yellow */
--bg: #F1F8E9;        /* soft mint white */
--dark: #1B2A0F;      /* dark soil */
--text: #3E2723;      /* rich earth brown */
```

---

## 📝 Notes

- Cart/wishlist persist in `localStorage`; the backend cart is session-based.
- **OTP login demo**: the 6-digit code is displayed on screen (and logged to the server console) since no real email/SMS gateway is wired up. To go live, connect `sendOtp()` in `backend/routes/auth.js` to Nodemailer/Twilio and remove `dev_otp` from the response.
- Checkout is a **demo** — no real payment gateway is connected.
- Demo account: `demo@botanica.shop` / `demo1234` (stored as a bcrypt hash).
- Promo codes: `SAVE10` (10% off) and `GREEN15` (15% off).

Made with 💚 and a lot of loam.
