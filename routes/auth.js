/**
 * Accounts: sign up, sign in (with "remember me"), lost / reset password,
 * my account, sign out. Works from the header popup (AJAX) and from the
 * full pages. /wp-login.php keeps working for old links.
 */
const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const store = require('../lib/store');
const mailer = require('../lib/mailer');
const { check, EMAIL_RE } = require('../lib/validate');

const router = express.Router();
const BASE_URL = () => (process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

const wantsJson = (req) => req.xhr || (req.get('accept') || '').includes('application/json');
const STAFF = new Set(['superadmin', 'admin']);
const isStaff = (u) => Boolean(u && STAFF.has(u.role));
const publicUser = (u) => ({ id: u.id, username: u.username, email: u.email, name: u.name || u.username, role: u.role, staff: STAFF.has(u.role) });
const findUser = (login) => {
  const l = String(login || '').trim().toLowerCase();
  return store.find('users', (u) => u.username.toLowerCase() === l || u.email.toLowerCase() === l);
};
const safeNext = (u) => (typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') ? u : null);

function respond(req, res, status, payload, view, viewData) {
  if (wantsJson(req)) return res.status(status).json(payload);
  if (payload.ok && payload.redirect) return res.redirect(303, payload.redirect);
  return res.status(status).render(view, { meta: { title: viewData.title }, ...viewData, message: payload.message, ok: payload.ok, errors: payload.errors || {}, form: req.body });
}

function login(req, user, remember) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.user = publicUser(user);
      if (remember) req.session.cookie.maxAge = 30 * 24 * 3600 * 1000;
      req.session.save((e) => (e ? reject(e) : resolve()));
    });
  });
}

async function checkLogin(loginName, password) {
  const user = findUser(loginName);
  return user && (await bcrypt.compare(String(password || ''), user.passwordHash)) ? user : null;
}

async function registerUser({ username, email, password, confirm }) {
  const { data, errors } = check({
    username: { label: 'Username', required: true, min: 3, max: 40 },
    email: { label: 'Email', required: true, type: 'email', max: 150 },
    password: { label: 'Password', required: true, min: 6, max: 200 },
    confirm_password: { label: 'Confirm password', required: true, max: 200 },
  }, { username, email, password, confirm_password: confirm });
  if (data.username && !/^[a-zA-Z0-9._@-]+$/.test(data.username)) errors.username = 'Use only letters, numbers, dots, dashes and underscores.';
  if (data.password && data.confirm_password && data.password !== data.confirm_password) errors.confirm_password = 'Passwords do not match.';
  if (!errors.username && findUser(data.username)) errors.username = 'This username is already registered.';
  if (!errors.email && findUser(data.email)) errors.email = 'An account with this email already exists.';
  if (Object.keys(errors).length) return { ok: false, errors };
  const user = await store.insert('users', {
    username: data.username, email: data.email.toLowerCase(), name: data.username, role: 'student',
    passwordHash: await bcrypt.hash(data.password, 10),
  });
  await mailer.send({ to: user.email, subject: 'Welcome to Trinkets Institute of Technology', html: `<p>Hi ${user.username},</p><p>Your account has been created. You can sign in at <a href="${BASE_URL()}/login/">${BASE_URL()}/login/</a>.</p>` });
  return { ok: true, user };
}

// ── Sign in ───────────────────────────────────────────────────
router.get(['/login/', '/wp-login.php'], (req, res) => {
  if (req.query.action === 'lostpassword') return res.redirect('/lost-password/');
  if (req.query.action === 'logout') return res.redirect('/logout/');
  if (req.query.action === 'register') return res.redirect('/register/');
  if (req.session.user) return res.redirect('/my-account/');
  res.render('auth/login', { meta: { title: 'Sign in' }, title: 'Sign in', errors: {}, form: {}, next: safeNext(req.query.next) || '' });
});

router.post(['/login/', '/login'], authLimiter, async (req, res, next) => {
  try {
    const user = await checkLogin(req.body.login, req.body.password);
    const view = { title: 'Sign in', next: req.body.next || '' };
    if (!user) return respond(req, res, 401, { ok: false, message: 'Incorrect username/email or password.' }, 'auth/login', view);
    await login(req, user, req.body.remember === 'on' || req.body.remember === 'true');
    const redirect = safeNext(req.body.next) || (isStaff(user) ? '/admin/' : '/my-account/');
    return respond(req, res, 200, { ok: true, message: `Welcome back, ${user.name || user.username}!`, redirect }, 'auth/login', view);
  } catch (e) { next(e); }
});

// ── Sign up ───────────────────────────────────────────────────
router.get('/register/', (req, res) => {
  if (req.session.user) return res.redirect('/my-account/');
  res.render('auth/register', { meta: { title: 'Sign up' }, title: 'Sign up', errors: {}, form: {} });
});

router.post(['/register/', '/register'], authLimiter, async (req, res, next) => {
  try {
    const view = { title: 'Sign up' };
    const r = await registerUser({ username: req.body.username, email: req.body.email, password: req.body.password, confirm: req.body.confirm_password });
    if (!r.ok) return respond(req, res, 422, { ok: false, message: 'Please correct the highlighted fields.', errors: r.errors }, 'auth/register', view);
    const { user } = r;
    await login(req, user, false);
    return respond(req, res, 200, { ok: true, message: 'Your account has been created.', redirect: '/my-account/' }, 'auth/register', view);
  } catch (e) { next(e); }
});

// ── Lost / reset password ─────────────────────────────────────
router.get('/lost-password/', (req, res) => res.render('auth/lost-password', { meta: { title: 'Lost password' }, title: 'Lost password', errors: {}, form: {} }));

router.post(['/lost-password/', '/lost-password'], authLimiter, async (req, res, next) => {
  try {
    const view = { title: 'Lost password' };
    const user = findUser(req.body.login);
    if (user) {
      const token = crypto.randomBytes(24).toString('hex');
      await store.update('users', user.id, { resetHash: crypto.createHash('sha256').update(token).digest('hex'), resetExpires: Date.now() + 3600 * 1000 });
      const link = `${BASE_URL()}/reset-password/?key=${token}&login=${encodeURIComponent(user.username)}`;
      await mailer.send({ to: user.email, subject: 'Password reset – Trinkets Institute of Technology', html: `<p>Someone requested a password reset for <b>${user.username}</b>.</p><p><a href="${link}">Click here to set a new password</a> (valid for 1 hour).</p><p>If this wasn't you, ignore this email.</p>` });
      if (!mailer.configured()) console.log(`[reset link] ${link}`);
    }
    // Same answer either way so accounts can't be discovered
    return respond(req, res, 200, { ok: true, message: 'If an account exists for that username or email, a password reset link has been sent to its email address.' }, 'auth/lost-password', view);
  } catch (e) { next(e); }
});

function validReset(q) {
  const user = store.find('users', (u) => u.username === q.login);
  if (!user || !user.resetHash || !q.key || user.resetExpires < Date.now()) return null;
  const hash = crypto.createHash('sha256').update(String(q.key)).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(user.resetHash)) ? user : null;
}

router.get('/reset-password/', (req, res) => {
  const user = validReset(req.query);
  res.render('auth/reset-password', { meta: { title: 'Reset password' }, title: 'Reset password', valid: Boolean(user), key: req.query.key || '', login: req.query.login || '', errors: {}, form: {} });
});

router.post(['/reset-password/', '/reset-password'], authLimiter, async (req, res, next) => {
  try {
    const user = validReset(req.body);
    const view = { title: 'Reset password', valid: Boolean(user), key: req.body.key, login: req.body.login };
    if (!user) return respond(req, res, 400, { ok: false, message: 'This reset link is invalid or has expired.' }, 'auth/reset-password', view);
    const pw = String(req.body.password || '');
    if (pw.length < 6) return respond(req, res, 422, { ok: false, message: 'Password must be at least 6 characters.', errors: { password: 'Password must be at least 6 characters.' } }, 'auth/reset-password', view);
    if (pw !== req.body.confirm_password) return respond(req, res, 422, { ok: false, message: 'Passwords do not match.', errors: { confirm_password: 'Passwords do not match.' } }, 'auth/reset-password', view);
    await store.update('users', user.id, { passwordHash: await bcrypt.hash(pw, 10), resetHash: null, resetExpires: null });
    req.session.flash = { type: 'success', message: 'Your password has been reset. Please sign in.' };
    return respond(req, res, 200, { ok: true, message: 'Password updated.', redirect: '/login/' }, 'auth/reset-password', view);
  } catch (e) { next(e); }
});

// ── My account ────────────────────────────────────────────────
function requireUser(req, res, next) {
  if (!req.session.user) return res.redirect(`/login/?next=${encodeURIComponent(req.originalUrl)}`);
  next();
}

router.get('/my-account/', requireUser, (req, res) => {
  const email = req.session.user.email;
  const mine = (n) => store.filter(n, (r) => r.userId === req.session.user.id || (r.email || '').toLowerCase() === email).reverse();
  res.render('auth/account', { meta: { title: 'My Account' }, enquiries: mine('enquiries'), curriculum: mine('curriculum_requests'), errors: {} });
});

router.post('/my-account/', requireUser, async (req, res, next) => {
  try {
    const user = store.find('users', (u) => u.id === req.session.user.id);
    const name = String(req.body.name || '').trim().slice(0, 100);
    const patch = {};
    if (name) patch.name = name;
    if (req.body.new_password) {
      if (!(await bcrypt.compare(String(req.body.current_password || ''), user.passwordHash))) {
        req.session.flash = { type: 'error', message: 'Current password is incorrect.' };
        return res.redirect('/my-account/');
      }
      if (String(req.body.new_password).length < 6) {
        req.session.flash = { type: 'error', message: 'New password must be at least 6 characters.' };
        return res.redirect('/my-account/');
      }
      patch.passwordHash = await bcrypt.hash(String(req.body.new_password), 10);
    }
    const updated = await store.update('users', user.id, patch);
    req.session.user = publicUser(updated);
    req.session.flash = { type: 'success', message: 'Your account has been updated.' };
    res.redirect('/my-account/');
  } catch (e) { next(e); }
});

router.all(['/logout/', '/logout'], (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('tit.sid');
    res.redirect('/');
  });
});

// ── First admin account from .env ─────────────────────────────
async function ensureAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    if (!store.find('users', (u) => u.role === 'superadmin')) console.warn('No super admin. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to create one.');
    return;
  }
  if (!EMAIL_RE.test(email)) return console.warn('ADMIN_EMAIL is not a valid email address.');
  const existing = store.find('users', (u) => u.email === email);
  if (existing) {
    if (existing.role !== 'superadmin') await store.update('users', existing.id, { role: 'superadmin' });
    return;
  }
  // fixed id: if two servers start at the same moment on an empty database they
  // write the same row instead of creating two Super Admins
  const fixedId = `admin-${require('crypto').createHash('sha256').update(email).digest('hex').slice(0, 16)}`;
  await store.insert('users', { id: fixedId, username: process.env.ADMIN_USERNAME || 'admin', email, name: 'Super Admin', role: 'superadmin', passwordHash: await bcrypt.hash(password, 10) });
  console.log(`Super admin account created: ${email}`);
}

module.exports = { router, ensureAdmin, requireUser, login, checkLogin, registerUser, safeNext, isStaff, publicUser };
