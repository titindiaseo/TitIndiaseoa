require('dotenv').config();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const compression = require('compression');

const JsonSessionStore = require('./lib/session-store');
const store = require('./lib/store');
const courses = require('./data/courses');
const siteData = require('./data/site');
const { ensureAdmin } = require('./routes/auth');
const mirror = require('./lib/mirror');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const PROD = process.env.NODE_ENV === 'production';
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, '');

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);
app.set('strict routing', false);

// ── one address: other hosts (www., *.vercel.app) → 301 to BASE_URL ──
app.use(require('./lib/canonical-host').canonicalHost({ baseUrl: BASE_URL }));

app.use(helmet({
  contentSecurityPolicy: mirror.state.enabled ? false : {
    useDefaults: true,
    directives: {
      'img-src': ["'self'", 'data:', 'https:'],
      'media-src': ["'self'", 'https:'],
      'frame-src': ["'self'", 'https://www.google.com', 'https://maps.google.com', 'https://www.youtube.com'],
      'script-src': ["'self'"],
      'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
      'upgrade-insecure-requests': PROD ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
}));
app.use(compression());
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// ── theme demo pages: 301 to the closest real page (lib/removed.js) ──
app.use(require('./lib/removed').middleware);
app.use(require('./lib/listings').middleware);   // course list pages past the last page
// sign-in, account and admin pages stay out of search results
app.use((req, res, next) => { if (require('./lib/removed').isPrivate(req.path)) res.set('X-Robots-Tag', 'noindex, nofollow'); next(); });

// ── sitemaps & robots.txt of the copied site (before static files, so a
//    stray saved copy can never shadow them) ─────────────────────
app.use(mirror.sitemaps);
app.use(require('./routes/llms'));                  // /llms.txt for AI assistants

// ── static files ──────────────────────────────────────────────
// ./public holds the copy of the WordPress site's assets (npm run mirror) and
// this app's own CSS/JS. On Vercel these are served by the CDN (express.static
// is skipped there); locally Express serves them.
app.use(express.static(mirror.publicDir, { maxAge: PROD ? '7d' : 0, redirect: false, index: false, setHeaders: (res, f) => { if (f.endsWith('.xsl')) res.type('text/xsl'); } }));
if (path.resolve(mirror.publicDir) !== path.join(__dirname, 'public')) {
  app.use(express.static(path.join(__dirname, 'public'), { maxAge: PROD ? '7d' : 0, redirect: false, index: false }));
}
// anything not copied yet is fetched from the old site (and kept, when running locally)
const ORIGIN = (process.env.IMAGE_FALLBACK_ORIGIN ?? 'https://titindia.com').replace(/\/$/, '');
app.use(mirror.assetFallback(ORIGIN));
app.use('/wp-content/uploads', (req, res, next) => {
  if (!ORIGIN || mirror.state.enabled) return next();
  res.redirect(302, `${ORIGIN}/wp-content/uploads${req.path}`);
});

// ── database: ready before anything reads leads, users or sessions ──
// First request on a new server instance: connect, create the table, load the
// data and make sure the Super Admin from the environment exists. After that,
// each request picks up changes other instances saved (cheap: only new rows).
let ready = null;
const startup = () => {
  if (!ready) ready = store.sync().then(() => ensureAdmin()).catch((e) => { ready = null; throw e; });
  return ready;
};
// Pages that read or write leads, accounts or sessions wait for fresh data.
// Ordinary page views by visitors don't touch the database at all (fast).
const DB_PAGES = /^\/(admin|login|register|lost-password|reset-password|my-account|logout|api|wp-login\.php|wp-admin)(\/|$)|\/curriculum\/?$/;
app.use((req, res, next) => {
  const signedIn = Boolean(req.cookies && req.cookies['tit.sid']);
  const reading = req.method === 'GET' || req.method === 'HEAD';
  const fail = (err) => {
    console.error('[db]', err);
    res.status(503).set('Retry-After', '5').type('text/plain').send('The site is temporarily unavailable. Please try again in a moment.');
  };
  if (reading && !signedIn && !DB_PAGES.test(req.path) && !req.query.r) {
    startup().catch((e) => console.error('[db]', e.message)); // warm up in the background
    return next();
  }
  // forms, sign-in and the admin: always fresh. Signed-in people reading pages: up to 5 s old.
  const maxAge = reading && !DB_PAGES.test(req.path) ? 5000 : 0;
  startup().then(() => store.sync(maxAge)).then(() => next(), fail);
});

// ── sessions (only created for logged-in users) ───────────────
app.use(session({
  name: 'tit.sid',
  secret: process.env.SESSION_SECRET || 'change-this-secret-in-.env',
  store: new JsonSessionStore(),
  resave: false,
  saveUninitialized: false,
  // 'auto': HTTPS-only cookie on https (Vercel), normal cookie on http://localhost
  cookie: { httpOnly: true, sameSite: 'lax', secure: 'auto' },
}));

// ── CSRF: double-submit cookie ────────────────────────────────
app.use((req, res, next) => {
  let token = req.cookies.tit_csrf;
  if (!token || !/^[a-f0-9]{32}$/.test(token)) {
    token = crypto.randomBytes(16).toString('hex');
    res.cookie('tit_csrf', token, { httpOnly: true, sameSite: 'lax', secure: req.secure });
  }
  res.locals.csrf = token;
  if (req.method === 'POST' && (req.path === '/wp-admin/admin-ajax.php' || req.path === '/wp-login.php')) {
    // Posted by the copied WordPress pages, which have no token: require same-site origin instead
    const from = req.get('origin') || req.get('referer') || '';
    let ok = false;
    try { ok = new URL(from).host === req.get('host'); } catch (_) { ok = false; }
    if (!ok) return res.status(403).json({ success: false, data: 'Invalid request origin.' });
    return next();
  }
  if (req.method === 'POST') {
    const sent = (req.body && req.body._csrf) || req.get('x-csrf-token');
    if (!sent || sent !== req.cookies.tit_csrf) {
      const msg = 'Your session expired. Please refresh the page and try again.';
      if (req.xhr || (req.get('accept') || '').includes('application/json')) return res.status(403).json({ ok: false, message: msg });
      return res.status(403).send(msg);
    }
  }
  next();
});

// ── canonical trailing slash (like WordPress) ─────────────────
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  const p = req.path;
  if (p !== '/' && !p.endsWith('/') && !path.extname(p) && !p.startsWith('/api/')) {
    const q = req.url.slice(p.length);
    return res.redirect(301, `${p}/${q}`);
  }
  next();
});

// ── locals for every view ─────────────────────────────────────
app.use((req, res, next) => {
  Object.assign(res.locals, siteData, {
    courses,
    user: req.session.user || null,
    path: req.path,
    baseUrl: BASE_URL,
    year: new Date().getFullYear(),
    flash: req.session.flash || null,
    meta: {},
  });
  if (req.session.flash) delete req.session.flash;
  next();
});

// ── routes ────────────────────────────────────────────────────
app.use(require('./routes/wordpress'));   // WPForms, /wp-login.php, course search
app.use(mirror.middleware);               // exact copy of every WordPress page
app.use(require('./routes/forms'));
app.use(require('./routes/auth').router);
app.use('/admin', require('./routes/admin'));
app.use(require('./routes/sitemap'));
app.use(require('./routes/pages'));
app.use(require('./routes/courses'));
app.use(require('./routes/blog'));

// 404
app.use(mirror.notFound);
app.use((req, res) => {
  res.status(404).render('404', { meta: { title: 'Page not found' } });
});

// errors
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  if (req.xhr || (req.get('accept') || '').includes('application/json')) return res.status(500).json({ ok: false, message: 'Something went wrong. Please try again.' });
  res.status(500).render('404', { meta: { title: 'Something went wrong' }, error: true });
});

if (require.main === module) {
  startup().then(() => {
    app.listen(PORT, () => {
      console.log(`Trinkets Institute site running at ${BASE_URL}`);
      if (mirror.state.enabled) console.log(`Serving the copy of ${mirror.state.info ? mirror.state.info.source : 'the WordPress site'} made ${mirror.state.info ? mirror.state.info.date.slice(0, 10) : ''} (${mirror.state.info ? mirror.state.info.pages : '?'} pages).`);
      else console.log('No copy of the WordPress site yet – run "npm run mirror" to copy titindia.com exactly.');
    });
  });
}

module.exports = app;
