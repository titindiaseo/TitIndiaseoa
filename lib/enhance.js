/**
 * Changes applied to the copied WordPress pages when they are served
 * (the files in mirror/ are never modified, so re-running `npm run mirror`
 * keeps these changes):
 *
 *  1. hoistStyles – stylesheets that WordPress printed at the bottom of the
 *     page are moved into <head>. Otherwise the browser draws the page before
 *     they load and the Course Enquiry / login popups and the mega menu flash
 *     on screen for a moment on every page load.
 *  2. faqSection  – the ElementsKit FAQ widget is replaced by a full-width,
 *     two-column accordion with 12 questions (6 left, 6 right) + FAQ schema.
 *  3. homeSeo     – content/home-seo.html is shown above the footer on the
 *     home page.
 *  4. dropRemoved – links to the theme demo pages in lib/removed.js are taken
 *     out: demo post cards (blog lists, related posts, prev/next), demo
 *     category items and tag-cloud links.
 *  5. seo         – titles, descriptions, structured data, home page H1,
 *     image attributes and footer credit (see lib/seo.js).
 */
const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const { faqsFor } = require('../data/faqs');
const removed = require('./removed');
const seo = require('./seo');

const CONTENT = path.join(__dirname, '..', 'content');
const CSS_VERSION = fs.existsSync(path.join(__dirname, '..', 'public', 'tit', 'enhance.css'))
  ? Math.round(fs.statSync(path.join(__dirname, '..', 'public', 'tit', 'enhance.css')).mtimeMs).toString(36) : '1';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const textOf = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#8217;|&rsquo;/g, '’').replace(/&#8211;/g, '–').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();

// ── 1. stylesheets into <head> ────────────────────────────────
function hoistStyles(html) {
  const bodyIdx = html.search(/<body[\s>]/i);
  if (bodyIdx < 0) return html;
  const headEnd = html.lastIndexOf('</head>', bodyIdx);
  if (headEnd < 0) return html;
  const keep = [];
  let body = html.slice(bodyIdx).replace(/<(script|noscript|template|textarea|svg)\b[\s\S]*?<\/\1>/gi, (m) => { keep.push(m); return `\u0000${keep.length - 1}\u0000`; });
  const moved = [];
  body = body.replace(/<link\b[^>]*\brel=["']?stylesheet["']?[^>]*>|<style\b[^>]*>[\s\S]*?<\/style>/gi, (m) => { moved.push(m); return ''; });
  if (!moved.length) return html;
  body = body.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[Number(i)]);
  return `${html.slice(0, headEnd)}${moved.join('\n')}\n${html.slice(headEnd, bodyIdx)}${body}`;
}

// ── shared CSS for the added sections ─────────────────────────
function addCss(html) {
  const tag = `<link rel="stylesheet" id="tit-enhance-css" href="/tit/enhance.css?v=${CSS_VERSION}" media="all">`;
  return html.includes('tit-enhance-css') ? html : html.replace(/<\/head>/i, `${tag}\n</head>`);
}

// ── 2. FAQ section ────────────────────────────────────────────
function faqHtml(items) {
  const col = (arr, offset) => arr.map((f, i) => `
      <details class="tit-faq__item" name="tit-faq"${offset + i === 0 ? ' open' : ''}>
        <summary class="tit-faq__q"><span class="tit-faq__num">${String(offset + i + 1).padStart(2, '0')}</span><span class="tit-faq__text">${esc(f.q)}</span><span class="tit-faq__icon" aria-hidden="true"></span></summary>
        <div class="tit-faq__a">${f.a}</div>
      </details>`).join('');
  const half = Math.ceil(items.length / 2);
  const schema = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map((f) => ({ '@type': 'Question', name: textOf(f.q), acceptedAnswer: { '@type': 'Answer', text: textOf(f.a) } })) };
  return `
<section class="tit-faq" id="faq" aria-labelledby="tit-faq-title">
  <div class="tit-faq__inner">
    <div class="tit-faq__head">
      <span class="tit-faq__eyebrow">FAQ</span>
      <h2 id="tit-faq-title" class="tit-faq__title">Frequently Asked Questions</h2>
    </div>
    <div class="tit-faq__grid">
      <div class="tit-faq__col">${col(items.slice(0, half), 0)}
      </div>
      <div class="tit-faq__col">${col(items.slice(half), half)}
      </div>
    </div>
  </div>
  <script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
</section>`;
}

const isCoursePage = (urlPath, html) => /^\/courses\/(?!page\/)[^/]+\/$/.test(urlPath) && /<body[^>]*\bsingle-lp_course\b/i.test(html.slice(0, html.indexOf('<body') + 2000));

function faqSection(html, urlPath) {
  const hasWidget = html.includes('elementor-widget-elementskit-faq');
  if (!hasWidget && !isCoursePage(urlPath, html)) return html;
  const root = parse(html, { comment: true, blockTextElements: { script: true, noscript: true, style: true, pre: true } });
  let widgets = root.querySelectorAll('.elementor-widget-elementskit-faq');
  let anchorOnly = false;
  if (!widgets.length) {
    // course page without a FAQ: add one below the course content + sidebar
    const content = root.querySelector('.elementor-widget-theme-post-content') || root.querySelector('.elementor-location-single');
    if (!content) return html;
    widgets = [content]; anchorOnly = true;
  }
  if (!widgets.every((w) => w.range)) return html;

  const existing = [];
  for (const w of widgets) {
    for (const item of w.querySelectorAll('.elementskit-single-faq')) {
      const q = textOf((item.querySelector('.elementskit-faq-title') || { text: '' }).text);
      const body = item.querySelector('.elementskit-faq-body');
      const a = body ? body.innerHTML.trim() : '';
      if (q && a) existing.push({ q, a });
    }
  }
  const items = faqsFor(urlPath, anchorOnly ? [] : existing);
  if (!items.length) return html;

  // full-width placement: after the OUTERMOST section holding the widget. Course
  // pages are a template (outer section = course content column + sidebar) with
  // the course's own sections nested inside the content column.
  let section = null;
  for (let n = widgets[0].parentNode; n && n.classList; n = n.parentNode) {
    const c = n.classList;
    if ((c.contains('e-con') && c.contains('e-parent')) || c.contains('elementor-top-section')) section = n;
  }
  const ops = anchorOnly ? [] : widgets.map((w) => ({ at: w.range[0], end: w.range[1], text: '' }));
  if (section && section.range) ops.push({ at: section.range[1], end: section.range[1], text: faqHtml(items) });
  else if (anchorOnly) ops.push({ at: widgets[0].range[1], end: widgets[0].range[1], text: faqHtml(items) });
  else ops[0].text = faqHtml(items);
  ops.sort((a, b) => b.at - a.at || b.end - a.end);
  let out = html;
  for (const op of ops) out = out.slice(0, op.at) + op.text + out.slice(op.end);
  return out;
}

// ── 3. SEO content on the home page ───────────────────────────
let seoCache = { m: 0, html: '' };
function seoContent() {
  const f = path.join(CONTENT, 'home-seo.html');
  try {
    const m = fs.statSync(f).mtimeMs;
    if (m !== seoCache.m) seoCache = { m, html: fs.readFileSync(f, 'utf8').trim() };
  } catch (_) { seoCache = { m: 0, html: '' }; }
  return seoCache.html;
}

function homeSeo(html, urlPath) {
  if (urlPath !== '/') return html;
  const content = seoContent();
  if (!content) return html;
  const block = `<section class="tit-seo" aria-label="About our courses"><div class="tit-seo__inner">${content}</div></section>\n`;
  const i = html.search(/<footer\b[^>]*id=["']colophon["']/i);
  const j = i >= 0 ? i : html.search(/<footer\b/i);
  return j >= 0 ? html.slice(0, j) + block + html.slice(j) : html;
}

// ── 4. links to removed theme demo pages ──────────────────────
const LINK_RE = /<a\b[^>]*\bhref=["'](?:\{\{ORIGIN\}\}|https?:\/\/[^/"']+)?(\/[^"'#?]*)/gi;
const hasClass = (n, re) => Boolean(n && n.getAttribute && re.test(n.getAttribute('class') || ''));
const closest = (n, re) => { for (let x = n.parentNode; x && x.getAttribute; x = x.parentNode) if (hasClass(x, re)) return x; return null; };

function dropRemoved(html) {
  let found = false;
  // demo pages only: links to consolidated course pages are rewritten (lib/seo.js linkFix), not removed
  for (const m of html.matchAll(LINK_RE)) if (removed.ruleTarget(m[1])) { found = true; break; }
  if (!found) return html;
  const root = parse(html, { comment: true, blockTextElements: { script: true, noscript: true, style: true, pre: true } });
  const cut = [];
  for (const a of root.querySelectorAll('a[href]')) {
    let p;
    try { p = new URL(a.getAttribute('href').replace(/^\{\{ORIGIN\}\}/, 'http://x'), 'http://x').pathname; } catch (_) { continue; }
    if (!removed.ruleTarget(p)) continue;
    let node = null;
    if (/^\/(category|tag)\//.test(p)) {
      node = closest(a, /(^|\s)(cat-item|tag-item)(\s|$)/) || a; // category list item, or the tag-cloud link
    } else {
      // a demo post: its whole card (blog list / archive / related post / prev-next)
      node = closest(a, /(^|\s)(hentry|nav-item)(\s|$)|\bpost-\d+\b/);
      if (!node) {
        const wrap = closest(a, /(^|\s)post-item-wrap(\s|$)/);
        node = wrap && hasClass(wrap.parentNode, /edubin-col-/) ? wrap.parentNode : wrap;
      }
      node = node || a;
    }
    if (node.range) cut.push(node.range);
  }
  if (!cut.length) return html;
  // outermost ranges only, removed from the end
  cut.sort((x, y) => x[0] - y[0] || y[1] - x[1]);
  const keep = [];
  for (const r of cut) if (!keep.length || r[0] >= keep[keep.length - 1][1]) keep.push(r);
  let out = html;
  for (const [s0, e0] of keep.reverse()) out = out.slice(0, s0) + out.slice(e0);
  return out;
}

// ── pipeline + small cache ────────────────────────────────────
const cache = new Map();
const MAX = 40;

function stamp() {
  const m = (f) => { try { return fs.statSync(path.join(CONTENT, f)).mtimeMs; } catch (_) { return 0; } };
  return `${m('home-seo.html')}:${m('faqs.json')}:${seo.stamp()}`;
}

function enhance(html, urlPath, fileMtime = 0) {
  const key = `${urlPath}|${fileMtime}|${stamp()}`;
  if (cache.has(key)) return cache.get(key);
  let out = hoistStyles(html);
  out = faqSection(out, urlPath);
  out = homeSeo(out, urlPath);
  out = dropRemoved(out);
  out = seo.seo(out, urlPath); // titles, descriptions, schema, H1, images, footer (lib/seo.js)
  out = addCss(out); // FAQ, SEO and course-article styles
  cache.set(key, out);
  if (cache.size > MAX) cache.delete(cache.keys().next().value);
  return out;
}

module.exports = { enhance, hoistStyles, faqSection, homeSeo, dropRemoved };
