/**
 * Lead dashboard at /admin/ (WPForms-style).
 *
 * Roles
 *  - superadmin: everything, incl. deleting leads, managing users, settings
 *  - admin:      dashboard, leads (view, status, star, notes, spam, export)
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const store = require('../lib/store');
const mailer = require('../lib/mailer');
const leads = require('../lib/leads');
const chart = require('../lib/chart');
const { check } = require('../lib/validate');
const { publicUser } = require('./auth');

const router = express.Router();
// leads imported from WordPress without a date carry a placeholder date in 2000
const OLD = (iso) => Boolean(iso) && String(iso) < '2001';
const ROLES = { superadmin: 'Super Admin', admin: 'Admin', student: 'Student' };
const RANGES = [['today', 'Today'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last 12 months'], ['all', 'All time']];

// ── access ────────────────────────────────────────────────────
router.use((req, res, next) => {
  if (!req.session.user) return res.redirect(`/login/?next=${encodeURIComponent(req.originalUrl)}`);
  const fresh = store.find('users', (u) => u.id === req.session.user.id); // pick up role changes immediately
  if (!fresh) { req.session.destroy(() => {}); return res.redirect('/login/'); }
  const pu = publicUser(fresh);
  // only touch the session when something really changed (role, name…) – otherwise it's re-saved on every page
  if (Object.keys(pu).some((k) => req.session.user[k] !== pu[k])) req.session.user = pu;
  if (!['superadmin', 'admin'].includes(fresh.role)) return res.status(403).render('404', { meta: { title: 'Access denied' }, forbidden: true });
  Object.assign(res.locals, {
    me: req.session.user,
    isSuper: fresh.role === 'superadmin',
    ROLES, RANGES,
    STATUSES: leads.STATUSES,
    statusInfo: leads.statusInfo,
    unreadCount: leads.query({ unread: true }).length,
    section: '',
    fmtDate: (iso) => (OLD(iso) ? 'Old lead (WordPress)' : new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })),
    fmtDay: (iso) => OLD(iso) ? 'Old lead (WordPress)' : new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }),
    ago: (iso) => {
      if (OLD(iso)) return 'Old (WordPress)';
      const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
      if (s < 60) return 'just now';
      if (s < 3600) return `${Math.floor(s / 60)} min ago`;
      if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
      if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
      return new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });
    },
    waLink: (phone) => { const d = String(phone || '').replace(/\D/g, ''); return d ? `https://wa.me/${d.length === 10 ? `91${d}` : d}` : ''; },
  });
  next();
});

function superOnly(req, res, next) {
  if (!res.locals.isSuper) return res.status(403).render('admin/denied', { section: '' });
  next();
}
const by = (req) => req.session.user.name || req.session.user.username;
const flash = (req, type, message) => { req.session.flash = { type, message }; };

// ── Dashboard ─────────────────────────────────────────────────
router.get('/', (req, res) => {
  const range = RANGES.some(([k]) => k === req.query.range) ? req.query.range : '30';
  const s = leads.stats(range);
  const formSeries = {};
  const all = leads.query({ range, status: '' });
  for (const f of s.forms) {
    const counts = Object.fromEntries(s.series.map((d) => [d.day, 0]));
    for (const r of all) if (r.formKey === f.key) { const k = leads.dayKey(r.createdAt); if (k in counts) counts[k]++; }
    formSeries[f.key] = chart.sparkline(Object.values(counts));
  }
  res.render('admin/dashboard', { section: 'dashboard', s, range, chartSvg: chart.lineChart(s.series), formSeries });
});

// ── Leads list ────────────────────────────────────────────────
function filtersFrom(q) {
  return {
    q: String(q.q || '').slice(0, 100),
    form: String(q.form || ''),
    status: String(q.status || ''),
    starred: q.starred === '1',
    unread: q.unread === '1',
    from: /^\d{4}-\d{2}-\d{2}$/.test(q.from || '') ? q.from : '',
    to: /^\d{4}-\d{2}-\d{2}$/.test(q.to || '') ? q.to : '',
    range: RANGES.some(([k]) => k === q.range) ? q.range : 'all',
  };
}
const qs = (f, extra = {}) => new URLSearchParams(Object.entries({ ...f, ...extra }).filter(([, v]) => v !== '' && v !== false && v !== 'all' && v != null).map(([k, v]) => [k, v === true ? '1' : v])).toString();

router.get('/leads/', (req, res) => {
  const f = filtersFrom(req.query);
  const rows = leads.query(f);
  const per = 25;
  const pages = Math.max(1, Math.ceil(rows.length / per));
  const page = Math.min(pages, Math.max(1, Number(req.query.page) || 1));
  const forms = leads.stats('all').forms;
  res.render('admin/leads', { section: 'leads', f, rows: rows.slice((page - 1) * per, page * per), total: rows.length, page, pages, forms, qs });
});

router.get('/leads/export.csv', (req, res) => {
  const f = filtersFrom(req.query);
  const rows = leads.query(f);
  const cols = [['createdAt', 'Date'], ['formName', 'Form'], ['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'], ['course', 'Course'], ['company', 'Company'], ['message', 'Message'], ['status', 'Status'], ['page', 'Page'], ['notes', 'Notes']];
  const cell = (v) => {
    let s = Array.isArray(v) ? v.map((n) => `${n.text} (${n.by})`).join(' | ') : String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [cols.map((c) => cell(c[1])).join(',')]
    .concat(rows.map((r) => cols.map(([k]) => cell(k === 'createdAt' ? res.locals.fmtDate(r[k]) : k === 'status' ? leads.statusInfo(r.status).label : r[k])).join(',')))
    .join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="leads-${leads.todayKey()}.csv"`);
  res.send(`﻿${csv}`);
});

router.post('/leads/bulk', async (req, res, next) => {
  try {
    const ids = [].concat(req.body.ids || []).map(String).slice(0, 500);
    const action = String(req.body.action || '');
    const back = typeof req.body._back === 'string' && req.body._back.startsWith('/admin/') ? req.body._back : '/admin/leads/';
    if (!ids.length || !action) { flash(req, 'error', 'Select at least one lead and an action.'); return res.redirect(303, back); }
    if (action === 'delete') {
      if (!res.locals.isSuper) { flash(req, 'error', 'Only a Super Admin can delete leads.'); return res.redirect(303, back); }
      for (const id of ids) await leads.remove(id);
      flash(req, 'success', `${ids.length} lead(s) deleted.`);
      return res.redirect(303, back);
    }
    const patch = action === 'read' ? { read: true } : action === 'unread' ? { read: false } : action === 'star' ? { starred: true } : action === 'unstar' ? { starred: false }
      : action.startsWith('status:') ? { status: action.slice(7) } : null;
    if (!patch) { flash(req, 'error', 'Unknown action.'); return res.redirect(303, back); }
    for (const id of ids) await leads.update(id, patch, by(req));
    flash(req, 'success', `${ids.length} lead(s) updated.`);
    res.redirect(303, back);
  } catch (e) { next(e); }
});

// ── Single lead ───────────────────────────────────────────────
router.get('/leads/:id/', async (req, res, next) => {
  try {
    let lead = leads.find(req.params.id);
    if (!lead) return next();
    if (!lead.lead.read) lead = { lead: await leads.update(req.params.id, { read: true }, by(req)) };
    const list = leads.query({ status: 'all' });
    const i = list.findIndex((r) => r.id === req.params.id);
    res.render('admin/lead', { section: 'leads', l: lead.lead, prev: list[i + 1] || null, next: list[i - 1] || null });
  } catch (e) { next(e); }
});

router.post('/leads/:id/', async (req, res, next) => {
  try {
    if (!leads.find(req.params.id)) return next();
    const patch = {};
    if (req.body.status) patch.status = String(req.body.status);
    if (req.body.starred !== undefined) patch.starred = req.body.starred === '1';
    if (req.body.read !== undefined) patch.read = req.body.read === '1';
    if (req.body.note && String(req.body.note).trim()) patch.note = String(req.body.note).trim();
    await leads.update(req.params.id, patch, by(req));
    if (patch.read === false) { flash(req, 'success', 'Marked as unread.'); return res.redirect(303, '/admin/leads/'); }
    res.redirect(303, `/admin/leads/${req.params.id}/`);
  } catch (e) { next(e); }
});

router.post('/leads/:id/delete', superOnly, async (req, res, next) => {
  try {
    await leads.remove(req.params.id);
    flash(req, 'success', 'Lead deleted.');
    res.redirect(303, '/admin/leads/');
  } catch (e) { next(e); }
});

// ── Users (super admin) ───────────────────────────────────────
router.get('/users/', superOnly, (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const role = String(req.query.role || '');
  let users = store.all('users').map(({ passwordHash, resetHash, ...u }) => u).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  if (role) users = users.filter((u) => u.role === role);
  if (q) users = users.filter((u) => `${u.username} ${u.email} ${u.name}`.toLowerCase().includes(q));
  res.render('admin/users', { section: 'users', users, q, role, form: {}, errors: {} });
});

router.post('/users/', superOnly, async (req, res, next) => {
  try {
    const { data, errors } = check({
      name: { label: 'Name', required: true, max: 100 },
      username: { label: 'Username', required: true, min: 3, max: 40 },
      email: { label: 'Email', required: true, type: 'email', max: 150 },
      password: { label: 'Password', required: true, min: 8, max: 200 },
    }, req.body);
    const role = ROLES[req.body.role] ? req.body.role : 'admin';
    if (data.username && !/^[a-zA-Z0-9._@-]+$/.test(data.username)) errors.username = 'Use only letters, numbers, dots, dashes and underscores.';
    if (!errors.username && store.find('users', (u) => u.username.toLowerCase() === data.username.toLowerCase())) errors.username = 'This username is taken.';
    if (!errors.email && store.find('users', (u) => u.email.toLowerCase() === data.email.toLowerCase())) errors.email = 'An account with this email already exists.';
    if (Object.keys(errors).length) {
      const users = store.all('users').map(({ passwordHash, resetHash, ...u }) => u);
      return res.status(422).render('admin/users', { section: 'users', users, q: '', role: '', form: req.body, errors, openForm: true });
    }
    await store.insert('users', { name: data.name, username: data.username, email: data.email.toLowerCase(), role, passwordHash: await bcrypt.hash(data.password, 10), createdBy: by(req) });
    flash(req, 'success', `${ROLES[role]} account created for ${data.name}. Share the password with them securely.`);
    res.redirect(303, '/admin/users/');
  } catch (e) { next(e); }
});

router.post('/users/:id/role', superOnly, async (req, res) => {
  const role = ROLES[req.body.role] ? req.body.role : null;
  if (!role) { flash(req, 'error', 'Unknown role.'); return res.redirect(303, '/admin/users/'); }
  if (req.params.id === req.session.user.id) { flash(req, 'error', 'You cannot change your own role.'); return res.redirect(303, '/admin/users/'); }
  const target = store.find('users', (u) => u.id === req.params.id);
  if (target && target.role === 'superadmin' && role !== 'superadmin' && store.filter('users', (u) => u.role === 'superadmin').length <= 1) {
    flash(req, 'error', 'There must be at least one Super Admin.'); return res.redirect(303, '/admin/users/');
  }
  await store.update('users', req.params.id, { role });
  flash(req, 'success', `Role changed to ${ROLES[role]}.`);
  res.redirect(303, '/admin/users/');
});

router.post('/users/:id/password', superOnly, async (req, res) => {
  const pw = String(req.body.password || '');
  if (pw.length < 8) { flash(req, 'error', 'Password must be at least 8 characters.'); return res.redirect(303, '/admin/users/'); }
  await store.update('users', req.params.id, { passwordHash: await bcrypt.hash(pw, 10), resetHash: null });
  flash(req, 'success', 'Password updated. Share it with the user securely.');
  res.redirect(303, '/admin/users/');
});

router.post('/users/:id/delete', superOnly, async (req, res) => {
  if (req.params.id === req.session.user.id) { flash(req, 'error', 'You cannot delete your own account.'); return res.redirect(303, '/admin/users/'); }
  const target = store.find('users', (u) => u.id === req.params.id);
  if (target && target.role === 'superadmin' && store.filter('users', (u) => u.role === 'superadmin').length <= 1) {
    flash(req, 'error', 'There must be at least one Super Admin.'); return res.redirect(303, '/admin/users/');
  }
  await store.remove('users', req.params.id);
  flash(req, 'success', 'User deleted.');
  res.redirect(303, '/admin/users/');
});

// ── Settings (super admin) ────────────────────────────────────
const getSetting = (key, dflt) => { const r = store.find('settings', (s) => s.key === key); return r ? r.value : dflt; };
async function setSetting(key, value) {
  const r = store.find('settings', (s) => s.key === key);
  return r ? store.update('settings', r.id, { value }) : store.insert('settings', { key, value });
}

router.get('/settings/', superOnly, (req, res) => {
  const forms = leads.stats('all').forms;
  res.render('admin/settings', {
    section: 'settings',
    notify: getSetting('notifyEmails', process.env.MAIL_TO || 'info@titindia.com'),
    successMsg: getSetting('formSuccessMessage', process.env.FORM_SUCCESS_MESSAGE || 'Thanks for contacting us! We will be in touch with you shortly.'),
    formNames: getSetting('formNames', {}),
    forms,
    outbox: store.all('outbox').length,
    smtp: Boolean(process.env.SMTP_HOST),
    lastMailError: store.all('outbox').filter((m) => m.error).slice(-1)[0] || null,
  });
});

// Send a test email to the lead-notification addresses and show the result
router.post('/settings/test-email/', superOnly, async (req, res) => {
  const to = mailer.adminTo();
  if (!mailer.configured()) { flash(req, 'error', 'Email sending is not set up (no SMTP settings), so no test email was sent.'); return res.redirect(303, '/admin/settings/'); }
  const r = await mailer.send({ to, subject: 'Test email – Trinkets Institute website', html: '<p>This is a test from Admin → Settings. New-lead emails will arrive like this one.</p>' });
  if (r && r.error) flash(req, 'error', `The test email to ${to} failed: ${r.error}`);
  else flash(req, 'success', `Test email sent to ${to}. Check the inbox (and the spam folder).`);
  res.redirect(303, '/admin/settings/');
});

router.post('/settings/', superOnly, async (req, res) => {
  const emails = String(req.body.notifyEmails || '').split(/[,;\s]+/).map((e) => e.trim()).filter(Boolean);
  const bad = emails.filter((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e));
  if (!emails.length || bad.length) { flash(req, 'error', bad.length ? `Not a valid email: ${bad.join(', ')}` : 'Enter at least one email address.'); return res.redirect(303, '/admin/settings/'); }
  await setSetting('notifyEmails', emails.join(', '));
  const msg = String(req.body.formSuccessMessage || '').trim().slice(0, 500);
  if (msg) await setSetting('formSuccessMessage', msg);
  const names = {};
  for (const [k, v] of Object.entries(req.body)) {
    if (k.startsWith('formName__') && String(v).trim()) names[k.slice(10).replace('__', ':')] = String(v).trim().slice(0, 80);
  }
  await setSetting('formNames', names);
  flash(req, 'success', 'Settings saved.');
  res.redirect(303, '/admin/settings/');
});

// Old admin URLs → new pages
router.get(['/enquiries/', '/contacts/', '/curriculum_requests/', '/corporate/'], (req, res) => {
  const key = { enquiries: 'app:enquiry', contacts: 'app:contact', curriculum_requests: 'app:curriculum', corporate: 'app:corporate' }[req.path.split('/')[1]];
  res.redirect(301, `/admin/leads/?form=${encodeURIComponent(key)}`);
});

module.exports = router;
module.exports.getSetting = getSetting;
