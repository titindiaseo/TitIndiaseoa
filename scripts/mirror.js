#!/usr/bin/env node
/**
 * Makes an exact copy of the live WordPress site so Node can serve it
 * pixel-for-pixel: every page's real HTML, plus every CSS, JS, font, image
 * and video it uses.
 *
 *   npm run mirror                      # copy everything from https://titindia.com
 *   npm run mirror -- --refresh         # re-download assets that already exist
 *   npm run mirror -- --limit=50        # quick trial with 50 pages
 *   SOURCE_URL=https://old.titindia.com npm run mirror
 *
 * Output (folder ./mirror):
 *   pages/<path>/index.html.gz   every page (origin replaced by a placeholder)
 *   files/<file>.gz              sitemaps, robots.txt
 *   ../public/wp-content/...     all assets, same paths as WordPress (site's public/ folder)
 *   forms.json                   WPForms field map (ids, labels, dropdown choices)
 *   course-cards.json            course cards, for the course search box
 *   redirects.json               redirects WordPress made (e.g. /sitemap.xml)
 *
 * Run it while the WordPress site is still online. Safe to run again.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { parse } = require('node-html-parser');

const SOURCE = new URL(process.env.SOURCE_URL || 'https://titindia.com');
const ORIGIN = SOURCE.origin;
const HOST = SOURCE.host.replace(/^www\./, '');
const OUT = path.resolve(process.env.MIRROR_DIR || path.join(__dirname, '..', 'mirror'));
// assets go to the site's ./public folder (served by Vercel's CDN)
const PUBLIC_OUT = path.resolve(process.env.MIRROR_PUBLIC_DIR
  || (process.env.MIRROR_DIR ? path.join(OUT, 'public') : path.join(__dirname, '..', 'public')));
const argv = process.argv.slice(2);
const REFRESH = argv.includes('--refresh');
const LIMIT = Number((argv.find((a) => a.startsWith('--limit=')) || '').split('=')[1] || 5000);
const CONCURRENCY = 6;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

const P = '{{ORIGIN}}';      // placeholder for "https://titindia.com"
const PE = '{{ORIGIN_ESC}}'; // placeholder for "https:\/\/titindia.com" (inside JSON)

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hostRe = `(?:www\\.)?${esc(HOST)}(?::\\d+)?`;
const ORIGIN_ESC_RE = new RegExp(`(?:https?:)?\\\\/\\\\/${hostRe}`, 'gi');
const ORIGIN_RE = new RegExp(`(?:https?:)?//${hostRe}`, 'gi');

const SKIP_PATH = /^\/(wp-admin|wp-login\.php|wp-json|xmlrpc\.php|wp-cron\.php|feed|comments\/feed|lp-checkout|lp-profile|cart|checkout|my-account)(\/|$)|\/feed\/?$|\/trackback\/?$|\/embed\/?$/i;
const ASSET_EXT = /\.(css|js|mjs|map|png|jpe?g|gif|svg|webp|avif|ico|bmp|woff2?|ttf|eot|otf|mp4|webm|ogg|mp3|wav|pdf|xsl|json|txt|xml)$/i;
const PAGE_LIKE = (p) => !ASSET_EXT.test(p) || /\.html?$/i.test(p);

fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
      return res;
    } catch (e) {
      if (i === tries) throw e;
      await sleep(800 * i);
    }
  }
}

function placeholder(text) {
  return text.replace(ORIGIN_ESC_RE, PE).replace(ORIGIN_RE, P);
}

function pageFile(p) {
  const clean = decodeURIComponent(p).replace(/^\/+|\/+$/g, '');
  if (clean.includes('..')) return null;
  return path.join(OUT, 'pages', clean, 'index.html.gz');
}
function writeGz(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, zlib.gzipSync(Buffer.from(text), { level: 9 }));
}

// ── assets ───────────────────────────────────────────────────
const assetSeen = new Set();
const assetQueue = [];
let assetsOk = 0; const assetFail = [];

function queueAsset(p) {
  if (!p) return;
  p = p.split(/[?#]/)[0].replace(/&(quot|amp|#0?39);?.*$/, '').replace(/\\+$/, '');
  try { p = decodeURI(p); } catch (_) { /* keep */ }
  if (!p.startsWith('/') || p.startsWith('//') || p.includes('..') || !ASSET_EXT.test(p)) return;
  if (/^\/[^/]*\.(xml|txt)$/i.test(p)) return; // sitemaps & robots.txt are saved separately
  if (assetSeen.has(p)) return;
  assetSeen.add(p);
  assetQueue.push(p);
}

/** Find every same-origin asset path in a page / CSS / JS text (after placeholdering) */
function collectAssets(text) {
  const t = text.split(PE).join(P).replace(/\\\//g, '/');
  for (const m of t.matchAll(/\/(?:wp-content|wp-includes)\/[^"'\s()<>,;\\|]+/g)) queueAsset(m[0]);
  for (const m of t.matchAll(new RegExp(`${esc(P)}(/[^"'\\s()<>,;\\\\]+)`, 'g'))) if (ASSET_EXT.test(m[1].split('?')[0])) queueAsset(m[1]);
  for (const m of t.matchAll(/(?:src|href|data-src|poster)=["'](\/[^"'#]+)["']/g)) if (ASSET_EXT.test(m[1].split('?')[0])) queueAsset(m[1]);
}

function collectCssRefs(css, cssPath) {
  const base = new URL(cssPath, 'http://x');
  const refs = [...css.matchAll(/url\(\s*['"]?([^'")]+?)['"]?\s*\)/g)].map((m) => m[1])
    .concat([...css.matchAll(/@import\s+['"]([^'"]+)['"]/g)].map((m) => m[1]));
  for (const r of refs) {
    if (/^(data:|#|about:)/.test(r)) continue;
    if (/^https?:|^\/\//.test(r)) { if (r.includes(HOST)) queueAsset(new URL(r, ORIGIN).pathname); continue; }
    queueAsset(new URL(r, base).pathname);
  }
}

async function downloadAsset(p) {
  const dest = path.join(PUBLIC_OUT, p);
  if (!REFRESH && fs.existsSync(dest) && fs.statSync(dest).size > 0) {
    if (/\.css$/i.test(p)) collectCssRefs(fs.readFileSync(dest, 'utf8'), p);
    return;
  }
  const res = await get(ORIGIN + encodeURI(p));
  if (!res.ok) { assetFail.push(`${p} (HTTP ${res.status})`); return; }
  let buf = Buffer.from(await res.arrayBuffer());
  if (/\.(css|js|mjs|json|svg|xsl)$/i.test(p)) {
    const text = buf.toString('utf8');
    if (/\.css$/i.test(p)) collectCssRefs(text, p);
    collectAssets(placeholder(text));
    // absolute links to the old domain inside CSS/JS become root-relative
    buf = Buffer.from(text.replace(ORIGIN_ESC_RE, '').replace(ORIGIN_RE, ''));
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  assetsOk++;
}

// ── pages ────────────────────────────────────────────────────
const pageSeen = new Set();
const pageQueue = [];
const redirects = {};
const forms = {};
const courseCards = new Map();
let pagesOk = 0; const pageFail = [];

function normPath(href) {
  if (!href) return null;
  let u;
  try { u = new URL(href.replace(new RegExp(esc(P), 'g'), ORIGIN), ORIGIN + '/'); } catch (_) { return null; }
  if (u.host.replace(/^www\./, '') !== HOST) return null;
  if (u.search) return null; // query pages (?s=, ?replytocom=) are dynamic
  let p = u.pathname;
  if (SKIP_PATH.test(p) || !PAGE_LIKE(p)) return null;
  if (!p.endsWith('/') && !/\.html?$/i.test(p)) p += '/';
  return p;
}

function queuePage(p) {
  if (!p || pageSeen.has(p) || pageSeen.size >= LIMIT) return;
  pageSeen.add(p);
  pageQueue.push(p);
}

function extractForms(root) {
  for (const f of root.querySelectorAll('form.wpforms-form')) {
    const id = f.getAttribute('data-formid');
    if (!id || forms[id]) continue;
    const fields = {};
    for (const c of f.querySelectorAll('.wpforms-field')) {
      const fid = (c.id.match(/field_(\d+)-container/) || [])[1];
      if (!fid) continue;
      const type = ((c.classList.value.find((k) => /^wpforms-field-(?!container|hp|label|row|required|limit|medium|large|small)/.test(k)) || '').replace('wpforms-field-', ''));
      const label = (c.querySelector('label.wpforms-field-label') || c.querySelector('legend') || c.querySelector('label') || { text: '' }).text.replace(/\s+/g, ' ').replace(/\*/g, '').trim();
      const hidden = /display:\s*none|position:\s*absolute|wpforms-field-hp/i.test(c.getAttribute('style') || '') || c.classList.contains('wpforms-field-hp');
      const choices = {};
      for (const o of c.querySelectorAll('option')) if (o.getAttribute('value')) choices[o.getAttribute('value')] = o.text.trim();
      fields[fid] = { type, label, hidden, ...(Object.keys(choices).length ? { choices } : {}) };
    }
    const conf = f.parentNode && f.parentNode.querySelector('.wpforms-confirmation-container-full');
    forms[id] = { title: f.getAttribute('data-formid'), fields, confirmation: conf ? conf.innerHTML : null };
  }
}

function extractCourseCards(root) {
  const grid = root.querySelector('.edubin-course-archive') || root.querySelector('.learn-press-courses');
  if (!grid) return;
  for (const card of grid.childNodes) {
    if (card.nodeType !== 1) continue;
    const a = card.querySelector('h2 a, h3 a, h4 a, h5 a, .course-title a, a[href*="/courses/"]');
    const title = (card.querySelector('h2, h3, h4, h5, .course-title') || a || { text: '' }).text.replace(/\s+/g, ' ').trim();
    const href = a ? a.getAttribute('href') : '';
    if (title && !courseCards.has(href || title)) courseCards.set(href || title, { title, href, html: card.toString() });
  }
}

async function mirrorPage(p) {
  const res = await get(ORIGIN + p);
  const finalPath = new URL(res.url).pathname;
  if (new URL(res.url).host.replace(/^www\./, '') === HOST && finalPath !== p && !pageSeen.has(finalPath)) {
    redirects[p] = finalPath; queuePage(finalPath);
  } else if (finalPath !== p) {
    redirects[p] = finalPath;
  }
  if (!res.ok) { pageFail.push(`${p} (HTTP ${res.status})`); return; }
  const type = res.headers.get('content-type') || '';
  if (!type.includes('html')) return;
  if (redirects[p]) return; // saved under its final path

  const html = placeholder(await res.text());
  const file = pageFile(p);
  if (!file) return;
  writeGz(file, html);
  pagesOk++;

  collectAssets(html);
  const root = parse(html, { comment: false, blockTextElements: { script: true, style: true } });
  extractForms(root);
  if (/^\/courses\/(page\/\d+\/)?$/.test(p)) extractCourseCards(root);
  for (const a of root.querySelectorAll('a[href]')) queuePage(normPath(a.getAttribute('href')));
}

async function seedFromSitemaps() {
  const found = [];
  const problems = [];
  const visit = async (u, depth = 0) => {
    if (depth > 2) return;
    const res = await get(u).catch((e) => { problems.push(`${u}: ${e.cause ? e.cause.code || e.cause.message : e.message}`); return null; });
    if (!res) return;
    if (!res.ok) { problems.push(`${u}: HTTP ${res.status}`); return; }
    const finalUrl = new URL(res.url);
    const xml = await res.text();
    const name = finalUrl.pathname.replace(/^\//, '');
    if (name && !name.includes('/')) writeGz(path.join(OUT, 'files', `${name}.gz`), placeholder(xml));
    for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
      const loc = m[1].replace(/&amp;/g, '&');
      if (/\.xml($|\?)/.test(loc)) await visit(loc, depth + 1);
      else if (!/\/wp-content\//.test(loc)) found.push(loc);
    }
    for (const m of xml.matchAll(/<\?xml-stylesheet[^>]*href="([^"]+)"/g)) queueAsset(new URL(m[1], ORIGIN).pathname);
  };
  for (const s of ['/sitemap_index.xml', '/sitemap.xml', '/wp-sitemap.xml']) {
    const before = found.length;
    await visit(ORIGIN + s);
    if (found.length > before) {
      if (s !== '/sitemap_index.xml') redirects['/sitemap_index.xml'] = s;
      break;
    }
  }
  if (fs.existsSync(path.join(OUT, 'files', 'sitemap_index.xml.gz'))) {
    for (const alias of ['/sitemap.xml', '/wp-sitemap.xml']) {
      if (!fs.existsSync(path.join(OUT, 'files', `${alias.slice(1)}.gz`))) redirects[alias] = '/sitemap_index.xml';
    }
  }
  const robots = await get(`${ORIGIN}/robots.txt`).catch(() => null);
  if (robots && robots.ok) writeGz(path.join(OUT, 'files', 'robots.txt.gz'), placeholder(await robots.text()));
  const saved = fs.existsSync(path.join(OUT, 'files')) ? fs.readdirSync(path.join(OUT, 'files')).filter((f) => f.endsWith('.xml.gz')).length : 0;
  console.log(`  ${saved} sitemap file(s) saved`);
  if (problems.length) {
    console.log('  Could not read some sitemaps (the server will build sitemaps from the copied pages instead):');
    problems.slice(0, 10).forEach((p) => console.log(`   - ${p}`));
  }
  return found;
}

/** Every page/post/course/category WordPress knows about, from its REST API */
async function seedFromApi() {
  const links = [];
  for (const type of ['pages', 'posts', 'lp_course', 'categories']) {
    let page = 1; let total = 1;
    do {
      const res = await get(`${ORIGIN}/wp-json/wp/v2/${type}?per_page=100&page=${page}&_fields=link`).catch(() => null);
      if (!res || !res.ok) break;
      total = Number(res.headers.get('x-wp-totalpages') || 1);
      const rows = await res.json().catch(() => []);
      if (!Array.isArray(rows)) break;
      rows.forEach((r) => r && r.link && links.push(r.link));
      page++;
    } while (page <= total);
  }
  return links;
}

async function pool(queue, worker, label) {
  let active = 0; let done = 0;
  await new Promise((resolve) => {
    const tick = () => {
      if (!queue.length && !active) return resolve();
      while (active < CONCURRENCY && queue.length) {
        const item = queue.shift(); active++;
        worker(item).catch((e) => (label === 'pages' ? pageFail : assetFail).push(`${item} (${e.message})`))
          .finally(() => { active--; done++; if (done % 10 === 0 || !queue.length) process.stdout.write(`\r  ${label}: ${done} done, ${queue.length} queued   `); tick(); });
      }
    };
    tick();
  });
  process.stdout.write('\n');
}

(async () => {
  if (typeof fetch !== 'function') { console.error('Node 18 or newer is required.'); process.exit(1); }
  console.log(`Mirroring ${ORIGIN} → ${OUT}`);

  console.log('Reading sitemaps …');
  const seeds = await seedFromSitemaps();
  ['/', ...seeds].forEach((u) => queuePage(normPath(u)));
  console.log(`  ${pageQueue.length} pages listed in sitemaps`);
  const before = pageQueue.length;
  (await seedFromApi()).forEach((u) => queuePage(normPath(u)));
  console.log(`  ${pageQueue.length - before} more from the WordPress API (the rest are found by following links)`);

  // WordPress's own 404 page, used for unknown URLs
  const nf = await get(`${ORIGIN}/__tit-page-that-does-not-exist__/`).catch(() => null);
  if (nf && (nf.headers.get('content-type') || '').includes('html')) {
    const h = placeholder(await nf.text());
    writeGz(path.join(OUT, 'pages', '__404', 'index.html.gz'), h);
    collectAssets(h);
  }

  console.log('Copying pages …');
  await pool(pageQueue, mirrorPage, 'pages');

  console.log('Copying CSS, JS, fonts, images and videos …');
  // CSS files can reference more files, so keep going until nothing new is queued
  while (assetQueue.length) await pool(assetQueue, downloadAsset, 'assets');

  fs.writeFileSync(path.join(OUT, 'forms.json'), JSON.stringify(forms, null, 2));
  fs.writeFileSync(path.join(OUT, 'course-cards.json'), JSON.stringify([...courseCards.values()], null, 2));
  fs.writeFileSync(path.join(OUT, 'redirects.json'), JSON.stringify(redirects, null, 2));
  fs.writeFileSync(path.join(OUT, 'mirror.json'), JSON.stringify({ source: ORIGIN, date: new Date().toISOString(), pages: pagesOk, assets: assetSeen.size }, null, 2));

  console.log(`\nDone: ${pagesOk} pages, ${assetSeen.size} asset files (${assetsOk} downloaded now), ${Object.keys(forms).length} forms, ${courseCards.size} course cards.`);
  if (pageFail.length) { console.log(`${pageFail.length} page(s) failed:`); pageFail.slice(0, 25).forEach((f) => console.log(`  - ${f}`)); }
  if (assetFail.length) { console.log(`${assetFail.length} asset(s) failed:`); assetFail.slice(0, 25).forEach((f) => console.log(`  - ${f}`)); }
  console.log('\nRestart the server (npm start) to serve the copied site.');
})().catch((e) => { console.error(`\nMirror failed: ${e.stack || e.message}`); process.exit(1); });
