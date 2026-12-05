/**
 * Backend for the copied WordPress pages:
 *  - POST /wp-admin/admin-ajax.php  → WPForms submissions (Course Enquiry,
 *    Download Curriculum, Contact …) are saved, emailed, and answered in the
 *    exact JSON format the WPForms script expects, so the forms look and
 *    behave just like before.
 *  - POST /wp-login.php             → Sign in / Sign up popups
 *  - GET  /courses/?search_query=…  → course search box
 */
const express = require('express');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const { parse } = require('node-html-parser');
const store = require('../lib/store');
const mailer = require('../lib/mailer');
const mirror = require('../lib/mirror');
const removed = require('../lib/removed');
const { check } = require('../lib/validate');
const auth = require('./auth');
const { pages: coursePages } = require('../data/courses');

const router = express.Router();
const upload = multer({ limits: { fieldSize: 100 * 1024, fields: 200, files: 0 } }).none();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: Number(process.env.FORM_RATE_LIMIT || 20), standardHeaders: true, legacyHeaders: false,
  handler: (req, res) => res.status(200).json({ success: false, data: 'Too many submissions. Please try again in a few minutes.' }) });

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const flat = (v) => (v && typeof v === 'object' ? Object.values(v).map(flat).filter(Boolean).join(' ') : String(v ?? '')).trim();

// Field numbers of the forms on titindia.com (checked on the live site).
// Other forms are mapped automatically from mirror/forms.json by field type.
const KNOWN = {
  21992: { kind: 'enquiry', name: 1, email: 2, phone: 4, course: 6 },
  24628: { kind: 'curriculum', name: 1, email: 3, phone: 4, course: 7 },
  19413: { kind: 'contact', name: 1, email: 3, phone: 4, message: 6 },
};

function fieldMap(formId) {
  if (KNOWN[formId]) return KNOWN[formId];
  const def = (mirror.state.forms[formId] || {}).fields || {};
  const map = { kind: 'form' };
  for (const [id, f] of Object.entries(def)) {
    if (f.hidden) continue;
    if (f.type === 'name' && !map.name) map.name = id;
    else if (f.type === 'email' && !map.email) map.email = id;
    else if (f.type === 'phone' && !map.phone) map.phone = id;
    else if (f.type === 'textarea' && !map.message) map.message = id;
    else if (/select/.test(f.type) && !map.course) map.course = id;
  }
  return map;
}

function choiceLabel(formId, fieldId, value) {
  const f = ((mirror.state.forms[formId] || {}).fields || {})[fieldId];
  return (f && f.choices && f.choices[value]) || value;
}

function confirmation(formId, html) {
  const saved = (mirror.state.forms[formId] || {}).confirmation;
  return `<div class="wpforms-confirmation-container-full wpforms-confirmation-scroll" id="wpforms-confirmation-${esc(formId)}" role="alert">${saved || html}</div>`;
}

async function wpformsSubmit(req, res) {
  const wp = req.body.wpforms || {};
  const formId = String(wp.id || '').replace(/\D/g, '');
  const fields = wp.fields || {};
  const map = fieldMap(formId);
  const pageUrl = String(req.body.page_url || req.get('referer') || '').slice(0, 500);
  const pageTitle = String(req.body.page_title || '').slice(0, 200);

  // Spam: honeypot ("hp") or a field that is invisible to people but filled in
  const def = (mirror.state.forms[formId] || {}).fields || {};
  const spam = Boolean(flat(wp.hp)) || Object.entries(def).some(([id, f]) => f.hidden && flat(fields[id]));

  const nameVal = fields[map.name];
  const first = nameVal && typeof nameVal === 'object' ? flat(nameVal.first) : flat(nameVal);
  const last = nameVal && typeof nameVal === 'object' ? flat(nameVal.last) : '';
  const raw = {
    name: [first, last].filter(Boolean).join(' '),
    email: flat(fields[map.email]),
    phone: flat(fields[map.phone]),
    course: map.course ? choiceLabel(formId, map.course, flat(fields[map.course])) : '',
    message: flat(fields[map.message]),
  };
  if (map.kind === 'curriculum' && !raw.course) raw.course = pageTitle.split('|')[0].trim();

  const rules = {
    name: { label: 'Name', required: Boolean(map.name), max: 120 },
    email: { label: 'Email', required: Boolean(map.email), type: 'email', max: 150 },
    phone: { label: 'Phone', required: Boolean(map.phone), type: 'phone', max: 25 },
    course: { label: 'Course', required: map.kind === 'enquiry', max: 150 },
    message: { label: 'Message', max: 5000 },
  };
  const { data, errors, ok } = check(rules, raw);
  if (!ok) {
    const field = {};
    for (const [k, msg] of Object.entries(errors)) if (map[k]) field[map[k]] = k === 'course' ? 'This field is required.' : msg;
    return res.json({ success: false, data: { errors: { field } } });
  }

  const meta = { formId, page: pageUrl.replace(/^https?:\/\/[^/]+/, ''), pageTitle, ip: req.ip, userAgent: (req.get('user-agent') || '').slice(0, 300), status: spam ? 'spam' : 'new', ...(spam ? { spam: true } : {}) };
  // awaited: on Vercel nothing runs after the response is sent
  const notify = (...a) => (spam ? null : mailer.notifyAdmin(...a));
  let extraHtml = '';

  {
    if (map.kind === 'contact') {
      await store.insert('contacts', { first_name: first, last_name: last, email: data.email, mobile: data.phone, message: data.message, ...meta });
      await notify('New Contact Form Message', { Name: data.name, Email: data.email, Mobile: data.phone, Message: data.message, Page: meta.page }, data.email);
    } else if (map.kind === 'curriculum') {
      const slug = (meta.page.match(/^\/courses\/([^/]+)\/?/) || [])[1] || '';
      const row = await store.insert('curriculum_requests', { full_name: data.name, email: data.email, mobile: data.phone, course: data.course, courseSlug: slug, ...meta });
      await notify(`Curriculum Download – ${data.course}`, { Name: data.name, Email: data.email, Mobile: data.phone, Course: data.course, Page: meta.page }, data.email);
      if (slug && coursePages.has(slug) && !mirror.state.forms[formId]?.confirmation) {
        extraHtml = `<p><a href="/courses/${esc(slug)}/curriculum/?r=${row.id}" target="_blank" rel="noopener"><strong>Click here to view / download the curriculum</strong></a></p>`;
      }
    } else if (map.kind === 'enquiry') {
      await store.insert('enquiries', { name: data.name, phone: data.phone, email: data.email, course: data.course, ...meta });
      await notify(`New Course Enquiry – ${data.course}`, { Name: data.name, Phone: data.phone, Email: data.email, Course: data.course, Page: meta.page }, data.email);
    } else {
      const all = Object.fromEntries(Object.entries(fields).map(([id, v]) => [(def[id] && def[id].label) || `Field ${id}`, flat(v)]));
      await store.insert('enquiries', { name: data.name, phone: data.phone, email: data.email, course: data.course || '', fields: all, ...meta });
      await notify(`New Form Entry (form ${formId})`, { ...all, Page: meta.page }, data.email);
    }
  }

  const saved = store.find('settings', (x) => x.key === 'formSuccessMessage');
  const msg = (saved && saved.value) || process.env.FORM_SUCCESS_MESSAGE || 'Thanks for contacting us! We will be in touch with you shortly.';
  return res.json({ success: true, data: { confirmation: confirmation(formId, `<p>${esc(msg)}</p>${extraHtml}`) } });
}

router.post('/wp-admin/admin-ajax.php', limiter, (req, res, next) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, data: 'Invalid request.' });
    try {
      const action = String((req.body && req.body.action) || req.query.action || '');
      if (action === 'wpforms_submit') return await wpformsSubmit(req, res);
      // Other WordPress AJAX calls (tokens, analytics, email checks) – answer harmlessly
      return res.json({ success: true, data: { token: Math.random().toString(36).slice(2) } });
    } catch (e) { return next(e); }
  });
});

// ── Sign in / Sign up popups (theme forms post to /wp-login.php) ──
router.post('/wp-login.php', limiter, async (req, res, next) => {
  try {
    const b = req.body || {};
    const back = auth.safeNext(b.redirect_to && b.redirect_to.replace(/^https?:\/\/[^/]+/, '')) || null;
    if (b.user_login !== undefined || b.user_email !== undefined || req.query.action === 'register') {
      const r = await auth.registerUser({ username: b.user_login, email: b.user_email, password: b.user_pass, confirm: b.user_pass });
      if (!r.ok) {
        req.session.flash = { type: 'error', message: Object.values(r.errors)[0] || 'Could not create the account.' };
        return res.redirect(303, '/register/');
      }
      await auth.login(req, r.user, false);
      req.session.flash = { type: 'success', message: 'Your account has been created.' };
      return res.redirect(303, back || '/my-account/');
    }
    const user = await auth.checkLogin(b.log, b.pwd);
    if (!user) {
      req.session.flash = { type: 'error', message: 'Incorrect username/email or password.' };
      return res.redirect(303, '/login/');
    }
    await auth.login(req, user, Boolean(b.rememberme));
    return res.redirect(303, back || (auth.isStaff(user) ? '/admin/' : '/my-account/'));
  } catch (e) { next(e); }
});

// ── Course search on the copied /courses/ page ────────────────
router.get('/courses/', (req, res, next) => {
  const q = String(req.query.search_query ?? req.query.s ?? '').trim();
  if (!mirror.state.enabled || (req.query.search_query === undefined && req.query.s === undefined)) return next();
  const html = mirror.readPage('/courses/');
  if (!html) return next();
  const root = parse(html, { comment: true, blockTextElements: { script: true, style: true, noscript: true } });
  const grid = root.querySelector('.edubin-course-archive') || root.querySelector('.learn-press-courses');
  if (!grid) return next();
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = mirror.state.cards.filter((c) => words.every((w) => c.title.toLowerCase().includes(w)) && !removed.targetFor(String(c.href).replace(/^\{\{ORIGIN\}\}/, '')));
  grid.set_content(hits.length ? hits.map((c) => c.html).join('\n') : `<div style="padding:30px 15px;width:100%"><p>No courses found for “${esc(q)}”.</p></div>`);
  root.querySelectorAll('.learn-press-pagination, .navigation.pagination, .edubin-pagination, nav.pagination, .page-numbers').forEach((n) => n.remove());
  root.querySelectorAll('input[name="search_query"]').forEach((i) => i.setAttribute('value', q));
  mirror.sendHtml(req, res, root.toString());
});

module.exports = router;
