/**
 * routes/auth.js
 * ------------------------------------------------------------------
 * AUTH API — passwordless OTP login
 *   POST /api/auth/request-otp   — generate + "send" a 6-digit OTP
 *   POST /api/auth/verify-otp    — verify OTP, create-or-login, start session
 *   POST /api/auth/logout        — end the session
 *   GET  /api/auth/me            — current session user
 *
 * OTPs are held in memory for 5 minutes. In production, wire `sendOtp()`
 * to a real email/SMS gateway (Nodemailer, Twilio, AWS SES…). For this
 * demo the code is returned in the response (`dev_otp`) so login works
 * end-to-end without external services.
 * ------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();
const Joi = require('joi');
const db = require('../database');
const { sanitizeUser } = require('../models/User');

const OTP_TTL_MS = 5 * 60 * 1000;     // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds

// In-memory OTP store: email → { code, expires, lastSent }
const otpStore = new Map();

// ── Validation ──────────────────────────────────────────────
const requestSchema = Joi.object({ email: Joi.string().email().required() });
const verifySchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().pattern(/^\d{6}$/).required(),
});

/** 6-digit numeric code */
function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/** Delivery stub — integrate a real provider here in production. */
function sendOtp(email, code) {
  console.log(`[auth] OTP for ${email}: ${code}`);
}

/* eslint-disable no-console */

/** POST /api/auth/request-otp */
router.post('/request-otp', (req, res) => {
  const { error, value } = requestSchema.validate(req.body || {});
  if (error) return res.status(400).json({ error: 'Please enter a valid email address.' });

  const email = value.email.toLowerCase();
  const existing = otpStore.get(email);
  if (existing && Date.now() - existing.lastSent < RESEND_COOLDOWN_MS) {
    const wait = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - existing.lastSent)) / 1000);
    return res.status(429).json({ error: `Please wait ${wait}s before requesting a new code.` });
  }

  const code = generateOtp();
  otpStore.set(email, { code, expires: Date.now() + OTP_TTL_MS, lastSent: Date.now() });
  sendOtp(email, code);

  console.log(`[auth] OTP requested for ${email}`);
  return res.status(200).json({
    ok: true,
    message: 'OTP sent to your email.',
    expires_in: 300,
    dev_otp: code, // demo only — remove in production
  });
});

/** POST /api/auth/verify-otp */
router.post('/verify-otp', (req, res) => {
  const { error, value } = verifySchema.validate(req.body || {});
  if (error) return res.status(400).json({ error: 'Enter the 6-digit OTP.' });

  const email = value.email.toLowerCase();
  const record = otpStore.get(email);
  if (!record) {
    return res.status(400).json({ error: 'No OTP was requested for this email. Please request one first.' });
  }
  if (Date.now() > record.expires) {
    otpStore.delete(email);
    return res.status(400).json({ error: 'OTP expired. Please request a new one.' });
  }
  if (record.code !== value.otp) {
    return res.status(401).json({ error: 'Incorrect OTP. Please try again.' });
  }
  otpStore.delete(email);

  // Find-or-create the user (first OTP login auto-registers them).
  let user = db.users.byEmail(email);
  if (!user) {
    const prettyName = email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Plant Lover';
    user = db.users.create({
      name: prettyName,
      email,
      password: '', // passwordless account
      wishlist: [],
      order_history: [],
    });
    console.log(`[auth] auto-registered new user ${email}`);
  }

  req.session.userId = user.id;
  console.log(`[auth] ${email} verified — session started`);
  return res.status(200).json({ ok: true, user: sanitizeUser(user) });
});

/** POST /api/auth/logout */
router.post('/logout', (req, res) => {
  req.session.destroy(() => res.status(200).json({ ok: true }));
});

/** GET /api/auth/me */
router.get('/me', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated.' });
  const user = db.users.byId(req.session.userId);
  if (!user) return res.status(401).json({ error: 'Session expired.' });
  return res.status(200).json({ user: sanitizeUser(user) });
});

module.exports = router;
