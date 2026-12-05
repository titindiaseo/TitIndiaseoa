/**
 * Serves the exact copy of the WordPress site made by `npm run mirror`.
 * Pages are stored gzipped with the old domain replaced by a placeholder,
 * which is swapped for the current address on every request – so the copy
 * works on localhost, a staging domain or titindia.com without changes.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { enhance } = require('./enhance');
const removed = require('./removed');

const DIR = path.resolve(process.env.MIRROR_DIR || path.join(__dirname, '..', 'mirror'));
// The copied CSS/JS/images/videos live in the site's ./public folder, which
// Vercel serves from its CDN. (A custom MIRROR_DIR keeps its own public/.)
const PUBLIC_DIR = path.resolve(process.env.MIRROR_PUBLIC_DIR
  || (process.env.MIRROR_DIR ? path.join(DIR, 'public') : path.join(__dirname, '..', 'public')));
const P = '{{ORIGIN}}';
const PE = '{{ORIGIN_ESC}}';

const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (_) { return d; } };

const state = { loaded: false };
function load() {
  state.enabled = fs.existsSync(path.join(DIR, 'pages'));
  state.forms = readJson('forms.json', {});
  state.cards = readJson('course-cards.json', []);
  state.redirects = readJson('redirects.json', {});
  state.info = readJson('mirror.json', null);
  state.sitemaps = null;
  state.loaded = true;
}
load();

function originOf(req) {
  return `${req.protocol}://${req.get('host')}`;
}

function fill(text, req) {
  const o = originOf(req);
  return text.split(PE).join(o.replace(/\//g, '\\/')).split(P).join(o);
}

function pagePath(urlPath) {
  let clean;
  try { clean = decodeURIComponent(urlPath); } catch (_) { return null; }
  clean = clean.replace(/^\/+|\/+$/g, '');
  if (clean.includes('..') || clean.includes('\0')) return null;
  const f = path.join(DIR, 'pages', clean, 'index.html.gz');
  return fs.existsSync(f) ? f : null;
}

function readPage(urlPath, { raw = false } = {}) {
  const f = pagePath(urlPath);
  if (!f) return null;
  const html = zlib.gunzipSync(fs.readFileSync(f)).toString('utf8');
  if (raw) return html;
  const norm = `/${String(urlPath).replace(/^\/+|\/+$/g, '')}${urlPath === '/' || urlPath === '' ? '' : '/'}`.replace(/^\/\/$/, '/');
  return enhance(html, norm, fs.statSync(f).mtimeMs);
}

function sendHtml(req, res, html, status = 200) {
  if (status === 200 && req.method === 'GET') require('./views').record(require('./views').formsInHtml(html), req.get('user-agent') || '');
  res.status(status).type('html').set('Cache-Control', 'public, max-age=300').send(fill(html, req));
}

// Paths that belong to the Node app, never to the copy
const APP_PATHS = /^\/(admin|api|login|register|lost-password|reset-password|my-account|logout)(\/|$)/;

const FILE_TYPES = { '.xml': 'application/xml', '.txt': 'text/plain', '.xsl': 'text/xsl' };

// ── Sitemaps & robots.txt ─────────────────────────────────────
// WordPress's own sitemaps are used when they were copied; otherwise they are
// built from the copied pages (same names and layout as Yoast).
function walkPages(dir = path.join(DIR, 'pages'), out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walkPages(f, out);
    else if (e.name === 'index.html.gz') out.push(f);
  }
  return out;
}

function buildSitemapData() {
  const root = path.join(DIR, 'pages');
  const groups = { post: [], page: [], lp_course: [], category: [] };
  for (const f of walkPages()) {
    const rel = path.relative(root, path.dirname(f)).split(path.sep).join('/');
    const url = rel ? `/${rel}/` : '/';
    if (url.startsWith('/__404') || /\/page\/\d+\/$/.test(url) || url.startsWith('/author/') || url.startsWith('/tag/') || removed.targetFor(url) || removed.isPrivate(url)) continue;
    const head = zlib.gunzipSync(fs.readFileSync(f)).toString('utf8', 0, 200000);
    const body = (head.match(/<body[^>]*class="([^"]*)"/i) || [])[1] || '';
    const lastmod = fs.statSync(f).mtime.toISOString().slice(0, 10);
    let type = 'page';
    if (/\bsingle-lp_course\b/.test(body) || /^\/courses\/[^/]+\/$/.test(url)) type = 'lp_course';
    else if (/\bsingle-post\b/.test(body)) type = 'post';
    else if (url.startsWith('/category/')) type = 'category';
    groups[type].push({ url, lastmod });
  }
  for (const g of Object.values(groups)) g.sort((a, b) => a.url.localeCompare(b.url));
  const files = {};
  if (groups.post.length) files['post-sitemap.xml'] = groups.post;
  files['page-sitemap.xml'] = groups.page;
  const per = 200;
  for (let i = 0; i < Math.max(1, Math.ceil(groups.lp_course.length / per)); i++) {
    if (groups.lp_course.length) files[`lp_course-sitemap${i ? i + 1 : (groups.lp_course.length > per ? 1 : '')}.xml`] = groups.lp_course.slice(i * per, (i + 1) * per);
  }
  if (groups.category.length && !removed.isRemovedSitemap('category-sitemap.xml')) files['category-sitemap.xml'] = groups.category;
  return files;
}

function xsl() {
  return fs.existsSync(path.join(PUBLIC_DIR, 'main-sitemap.xsl')) ? '<?xml-stylesheet type="text/xsl" href="/main-sitemap.xsl"?>\n' : '';
}

function generatedSitemap(name, origin) {
  if (!state.sitemaps) state.sitemaps = buildSitemapData();
  const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  if (name === 'sitemap_index.xml') {
    return `<?xml version="1.0" encoding="UTF-8"?>\n${xsl()}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
      Object.entries(state.sitemaps).map(([n, list]) => `\t<sitemap>\n\t\t<loc>${x(origin)}/${n}</loc>\n\t\t<lastmod>${list.reduce((m, u) => (u.lastmod > m ? u.lastmod : m), '')}</lastmod>\n\t</sitemap>`).join('\n')
    }\n</sitemapindex>\n`;
  }
  const list = state.sitemaps[name];
  if (!list) return null;
  return `<?xml version="1.0" encoding="UTF-8"?>\n${xsl()}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    list.map((u) => `\t<url>\n\t\t<loc>${x(origin + u.url)}</loc>\n\t\t<lastmod>${u.lastmod}</lastmod>\n\t</url>`).join('\n')
  }\n</urlset>\n`;
}

function sitemaps(req, res, next) {
  if (!state.enabled || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
  const name = req.path.slice(1);
  const isSitemap = /^[\w-]*sitemap[\w-]*\.xml$/i.test(name);
  if (!isSitemap && name !== 'robots.txt') return next();
  if (removed.isRemovedSitemap(name)) return res.status(410).type('text/plain').set('Cache-Control', 'public, max-age=3600').send('This sitemap has been removed.');
  const saved = path.join(DIR, 'files', `${name}.gz`);
  if (fs.existsSync(saved) && !(state.redirects[req.path] && state.redirects[req.path] !== req.path)) {
    let text = zlib.gunzipSync(fs.readFileSync(saved)).toString('utf8');
    if (isSitemap) text = removed.cleanSitemap(text); // theme demo pages are not listed
    return res.type(FILE_TYPES[path.extname(name)]).set('Cache-Control', 'public, max-age=3600').send(fill(text, req));
  }
  if (name === 'sitemap.xml' || name === 'wp-sitemap.xml') return res.redirect(301, '/sitemap_index.xml');
  const origin = originOf(req);
  if (name === 'robots.txt') {
    return res.type('text/plain').send(`User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\n\nSitemap: ${origin}/sitemap_index.xml\n`);
  }
  const xml = generatedSitemap(name, origin);
  if (!xml) return next();
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml);
}

function middleware(req, res, next) {
  if (!state.enabled || (req.method !== 'GET' && req.method !== 'HEAD') || APP_PATHS.test(req.path)) return next();

  const to = state.redirects[req.path];
  if (to && to !== req.path) return res.redirect(301, to + (req.url.slice(req.path.length) || ''));

  // other saved files (sitemaps & robots.txt are handled by sitemaps())
  const name = req.path.slice(1);
  if (name && !name.includes('/') && FILE_TYPES[path.extname(name)]) {
    const f = path.join(DIR, 'files', `${name}.gz`);
    if (fs.existsSync(f)) return res.type(FILE_TYPES[path.extname(name)]).send(fill(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8'), req));
  }

  if (req.query.search_query !== undefined || req.query.s !== undefined) return next(); // search is dynamic
  if (!req.path.endsWith('/') && !/\.html?$/.test(req.path)) {
    if (pagePath(req.path + '/')) return res.redirect(301, `${req.path}/${req.url.slice(req.path.length)}`);
    return next();
  }
  const html = readPage(req.path);
  if (html) return sendHtml(req, res, html);
  next();
}

/** WordPress's own 404 page (if copied) */
function notFound(req, res, next) {
  if (!state.enabled || req.method !== 'GET' || APP_PATHS.test(req.path)) return next();
  const html = readPage('/__404/');
  if (!html) return next();
  sendHtml(req, res, html, 404);
}

/**
 * Assets that weren't copied (e.g. scripts loaded on demand by Elementor):
 * fetch them once from the old site and keep them, while it is still online.
 */
function assetFallback(origin) {
  const base = (origin || '').replace(/\/$/, '');
  return async (req, res, next) => {
    if (!base || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
    if (!/^\/wp-(content|includes)\//.test(req.path) || req.path.includes('..')) return next();
    let srcHost;
    try { srcHost = new URL(base).host; } catch (_) { return next(); }
    if (srcHost === req.get('host') || req.get('x-tit-mirror')) return next(); // never loop back to ourselves
    try {
      const r = await fetch(base + req.path, { headers: { 'x-tit-mirror': '1', 'User-Agent': 'TIT-site' } });
      if (!r.ok) return next();
      const buf = Buffer.from(await r.arrayBuffer());
      if (!process.env.VERCEL) { // Vercel's disk is read-only: just pass the file through
        try {
          const dest = path.join(PUBLIC_DIR, decodeURIComponent(req.path));
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.writeFile(dest, buf, () => {});
        } catch (_) { /* keep serving */ }
      }
      res.type(path.extname(req.path) || 'application/octet-stream').set('Cache-Control', 'public, max-age=86400').send(buf);
    } catch (_) { next(); }
  };
}

module.exports = { DIR, state, load, sitemaps, middleware, notFound, assetFallback, readPage, sendHtml, fill, publicDir: PUBLIC_DIR };
