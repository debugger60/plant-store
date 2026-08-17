/**
 * routes/contact.js
 * ------------------------------------------------------------------
 * CONTACT API
 *   POST /api/contact                — submit a contact form message
 *   GET  /api/contact/messages       — list messages (admin)
 *   PUT  /api/contact/messages/:id   — update message status
 * ------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();
const Joi = require('joi');
const db = require('../database');

const messageSchema = Joi.object({
  name: Joi.string().min(2).max(80).required(),
  email: Joi.string().email().required(),
  subject: Joi.string().min(2).max(120).required(),
  message: Joi.string().min(10).max(2000).required(),
});

const MESSAGE_STATUSES = ['unread', 'read', 'replied'];

/** POST /api/contact */
router.post('/', (req, res) => {
  const { error, value } = messageSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    return res.status(400).json({ error: 'Validation failed.', details: error.details.map((d) => d.message) });
  }
  const saved = db.messages.create(value);
  console.log(`[contact] message received from ${saved.email}`);
  res.status(201).json({ ok: true, message: 'Thank you! Your message has been received.', id: saved.id });
});

/** GET /api/contact/messages — list (admin) */
router.get('/messages', (req, res) => {
  res.status(200).json({ messages: db.messages.all(), total: db.messages.all().length });
});

/** PUT /api/contact/messages/:id — update status */
router.put('/messages/:id', (req, res) => {
  const { status } = req.body || {};
  if (!MESSAGE_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${MESSAGE_STATUSES.join(', ')}.` });
  }
  const updated = db.messages.updateStatus(req.params.id, status);
  if (!updated) return res.status(404).json({ error: 'Message not found.' });
  res.status(200).json(updated);
});

module.exports = router;
