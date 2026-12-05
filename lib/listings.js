/**
 * Course listings after the course pages were consolidated (lib/removed.js):
 * /courses/, /courses/page/N/ and /course-category/<cat>/(page/N/) are rebuilt
 * from the course cards of the pages that stay, 10 per page, main course pages
 * first. List pages past the new last page 301 to the first page of the list.
 */
const fs = require('fs');
const path = require('path');
const removed = require('./removed');
const { pages: COURSE_PAGES } = require('../data/courses');

const DIR = path.resolve(process.env.MIRROR_DIR || path.join(__dirname, '..', 'mirror'));
const PER_PAGE = 10;
const RANK = { mumbai: 0, undefined: 0, null: 0, online: 1, thane: 2, 'navi-mumbai': 3 };

let cache = null; let cacheMtime = -1;
function cards() {
  const file = path.join(DIR, 'course-cards.json');
  let mtime = 0;
  try { mtime = fs.statSync(file).mtimeMs; } catch (_) { mtime = 0; }
  if (cache && mtime === cacheMtime) return cache;
  cacheMtime = mtime;
  let all = [];
  try { all = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (_) { all = []; }
  const slugOf = (c) => String(c.href || '').replace(/\/$/, '').split('/').pop();
  cache = all
    .map((c, i) => ({ ...c, slug: slugOf(c), i }))
    .filter((c) => removed.isKeptCourse(c.slug))
    .sort((a, b) => {
      const ra = RANK[(COURSE_PAGES.get(a.slug) || {}).city] ?? 4; const rb = RANK[(COURSE_PAGES.get(b.slug) || {}).city] ?? 4;
      return ra - rb || a.i - b.i;
    });
  return cache;
}

/** '/courses/page/3/' → { base: '/courses/', page: 3, category: null } */
function parse(urlPath) {
  const m = urlPath.match(/^(\/courses\/|\/course-category\/([\w-]+)\/)(?:page\/(\d+)\/)?$/);
  if (!m) return null;
  return { base: m[1], category: m[2] || null, page: Number(m[3] || 1) };
}

function listFor(category) {
  const all = cards();
  return category ? all.filter((c) => c.html.includes(`course_category-${category}`)) : all;
}

const pageCount = (category) => Math.max(1, Math.ceil(listFor(category).length / PER_PAGE));

/** 301 target for a list page past the last page, else null */
function overflowTarget(urlPath) {
  const l = parse(urlPath);
  if (!l || l.page <= 1 || !cards().length) return null;
  const n = pageCount(l.category);
  if (l.page <= n) return null;
  return l.base;
}

function middleware(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (req.query.search_query !== undefined || req.query.s !== undefined) return next();
  const to = overflowTarget(req.path);
  if (!to) return next();
  res.set('Cache-Control', 'public, max-age=86400');
  return res.redirect(301, to);
}

/** end index of the element whose start tag begins at `start` (balanced <div>s) */
function divEnd(html, start) {
  const tags = /<div\b[^>]*>|<\/div>/gi;
  tags.lastIndex = html.indexOf('>', start) + 1;
  let depth = 1; let t;
  while ((t = tags.exec(html))) {
    depth += t[0][1] === '/' ? -1 : 1;
    if (depth === 0) return tags.lastIndex;
  }
  return -1;
}

const O = '{{ORIGIN}}';
function pagination(base, page, n) {
  if (n <= 1) return '';
  const href = (p) => `${O}${p === 1 ? base : `${base}page/${p}/`}`;
  let li = '';
  if (page > 1) li += `<li><a class="page-numbers" href="${href(page - 1)}" title="previous"><i class="edubin-pagination-icon flaticon-back-1"></i></a></li>`;
  for (let p = 1; p <= n; p++) {
    li += p === page ? `<li class="active"><span class="page-numbers current">${p}</span></li>` : `<li><a class="page-numbers" href="${href(p)}"> ${p}</a></li>`;
  }
  if (page < n) li += `<li><a class="page-numbers" href="${href(page + 1)}" title="next"><i class="edubin-pagination-icon flaticon-next"></i></a></li>`;
  return `<nav class="edubin-pagination-wrapper"><ul class="page-number">${li}</ul></nav>`;
}

/** Rebuild the card grid and the page numbers of a course list page */
function listingFix(html, urlPath) {
  const l = parse(urlPath);
  if (!l || !cards().length) return html;
  const list = listFor(l.category);
  const n = pageCount(l.category);
  if (l.page > n) return html;
  const gridAt = html.search(/<div class="[^"]*\bedubin-course-archive"[^>]*>/);
  if (gridAt < 0) return html;
  const open = html.slice(gridAt, html.indexOf('>', gridAt) + 1);
  const end = divEnd(html, gridAt);
  if (end < 0) return html;
  const slice = list.slice((l.page - 1) * PER_PAGE, l.page * PER_PAGE);
  let out = `${html.slice(0, gridAt)}${open}\n${slice.map((c) => c.html).join('\n')}\n</div>${html.slice(end)}`;
  const nav = pagination(l.base, l.page, n);
  const navRe = /<nav class="(?:edubin-pagination-wrapper|navigation pagination)">[\s\S]*?<\/nav>/;
  if (navRe.test(out)) out = out.replace(navRe, nav);
  else if (nav) {
    const after = divEnd(out, out.indexOf(open));
    out = out.slice(0, after) + nav + out.slice(after);
  }
  return out;
}

module.exports = { listingFix, middleware, overflowTarget, pageCount, cards, PER_PAGE };
