/**
 * Form endpoints. Every form posts here with fetch() (JSON response) and also
 * works without JavaScript (normal POST → redirect back with a message).
 *
 *  POST /api/enquiry     Course Enquiry (popup + home section + course pages)
 *  POST /api/contact     Contact page form
 *  POST /api/curriculum  "Download Curriculum" form on course pages
 *  POST /api/corporate   Corporate training enquiry
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const store = require('../lib/store');
const mailer = require('../lib/mailer');
const { check } = require('../lib/validate');
const { ENQUIRY_ALLOWED, pages: coursePages, pageTitle } = require('../data/courses');

const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.FORM_RATE_LIMIT || 20),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => reply(req, res, 429, { ok: false, message: 'Too many submissions. Please try again in a few minutes.' }),
});

function wantsJson(req) {
  return req.xhr || (req.get('accept') || '').includes('application/json');
}

function reply(req, res, status, payload) {
  if (wantsJson(req)) return res.status(status).json(payload);
  req.session.flash = { type: payload.ok ? 'success' : 'error', message: payload.message, errors: payload.errors };
  const back = safeBack(req.body && req.body._back) || req.get('referer') || '/';
  return res.redirect(303, back);
}

function safeBack(u) {
  return typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') ? u : null;
}

// Honeypot: real people never fill the hidden "website" field
function isBot(req) {
  return Boolean(req.body && req.body.website);
}

function meta(req) {
  return {
    ip: req.ip,
    userAgent: (req.get('user-agent') || '').slice(0, 300),
    page: safeBack(req.body._back) || '',
    userId: req.session.user ? req.session.user.id : null,
  };
}

// ── Course Enquiry ────────────────────────────────────────────
router.post('/api/enquiry', limiter, async (req, res, next) => {
  try {
    if (isBot(req)) return reply(req, res, 200, { ok: true, message: 'Thank you! Our counsellor will contact you shortly.' });
    const { data, errors, ok } = check({
      name: { label: 'Name', required: true, min: 2, max: 100 },
      phone: { label: 'Phone', required: true, type: 'phone', max: 20 },
      email: { label: 'Email', required: true, type: 'email', max: 150 },
      course: { label: 'Course', required: true, oneOf: ENQUIRY_ALLOWED, max: 120 },
    }, req.body);
    if (!ok) return reply(req, res, 422, { ok: false, message: 'Please correct the highlighted fields.', errors });

    await store.insert('enquiries', { ...data, status: 'new', ...meta(req) });
    await mailer.notifyAdmin(`New Course Enquiry – ${data.course}`, { Name: data.name, Phone: data.phone, Email: data.email, Course: data.course, Page: meta(req).page }, data.email);
    return reply(req, res, 200, { ok: true, message: 'Thank you! Your enquiry has been submitted. Our counsellor will contact you shortly.' });
  } catch (e) { next(e); }
});

// ── Contact ───────────────────────────────────────────────────
router.post('/api/contact', limiter, async (req, res, next) => {
  try {
    if (isBot(req)) return reply(req, res, 200, { ok: true, message: 'Thanks for contacting us! We will get back to you soon.' });
    const { data, errors, ok } = check({
      first_name: { label: 'First name', required: true, max: 60 },
      last_name: { label: 'Last name', required: true, max: 60 },
      email: { label: 'Email', required: true, type: 'email', max: 150 },
      mobile: { label: 'Mobile', required: true, type: 'phone', max: 20 },
      message: { label: 'Message', max: 3000 },
    }, req.body);
    if (!ok) return reply(req, res, 422, { ok: false, message: 'Please correct the highlighted fields.', errors });

    await store.insert('contacts', { ...data, status: 'new', ...meta(req) });
    await mailer.notifyAdmin('New Contact Form Message', { Name: `${data.first_name} ${data.last_name}`, Email: data.email, Mobile: data.mobile, Message: data.message }, data.email);
    return reply(req, res, 200, { ok: true, message: 'Thanks for contacting us! We will get back to you soon.' });
  } catch (e) { next(e); }
});

// ── Download curriculum ───────────────────────────────────────
router.post('/api/curriculum', limiter, async (req, res, next) => {
  try {
    const slug = String(req.body.course_slug || '');
    const page = coursePages.get(slug);
    if (!page) return reply(req, res, 422, { ok: false, message: 'Unknown course.' });
    if (isBot(req)) return reply(req, res, 200, { ok: true, message: 'Thank you!' });
    const { data, errors, ok } = check({
      full_name: { label: 'Full name', required: true, min: 2, max: 100 },
      email: { label: 'Email', required: true, type: 'email', max: 150 },
      mobile: { label: 'Mobile', required: true, type: 'phone', max: 20 },
    }, req.body);
    if (!ok) return reply(req, res, 422, { ok: false, message: 'Please correct the highlighted fields.', errors });

    const title = pageTitle(page.course, page.city);
    const row = await store.insert('curriculum_requests', { ...data, course: title, courseSlug: slug, status: 'new', ...meta(req) });
    await mailer.notifyAdmin(`Curriculum Download – ${title}`, { Name: data.full_name, Email: data.email, Mobile: data.mobile, Course: title }, data.email);
    const url = `/courses/${slug}/curriculum/?r=${row.id}`;
    if (wantsJson(req)) return res.json({ ok: true, message: 'Thank you! Your curriculum is ready.', download: url });
    return res.redirect(303, url);
  } catch (e) { next(e); }
});

// ── Corporate training enquiry ────────────────────────────────
router.post('/api/corporate', limiter, async (req, res, next) => {
  try {
    if (isBot(req)) return reply(req, res, 200, { ok: true, message: 'Thank you!' });
    const { data, errors, ok } = check({
      name: { label: 'Name', required: true, min: 2, max: 100 },
      company: { label: 'Company', required: true, max: 150 },
      email: { label: 'Email', required: true, type: 'email', max: 150 },
      phone: { label: 'Phone', required: true, type: 'phone', max: 20 },
      team_size: { label: 'Team size', max: 30 },
      requirement: { label: 'Requirement', max: 3000 },
    }, req.body);
    if (!ok) return reply(req, res, 422, { ok: false, message: 'Please correct the highlighted fields.', errors });

    await store.insert('corporate', { ...data, status: 'new', ...meta(req) });
    await mailer.notifyAdmin(`Corporate Training Enquiry – ${data.company}`, { Name: data.name, Company: data.company, Email: data.email, Phone: data.phone, 'Team size': data.team_size, Requirement: data.requirement }, data.email);
    return reply(req, res, 200, { ok: true, message: 'Thank you! Our corporate training team will contact you shortly.' });
  } catch (e) { next(e); }
});

module.exports = router;
