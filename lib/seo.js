/**
 * SEO fixes applied to the copied WordPress pages when they are served
 * (the files in mirror/ are never changed, so re-running `npm run mirror`
 * keeps these fixes):
 *
 *  1. Titles & meta descriptions – content/seo.json first; then automatic
 *     ones for archive pages; "Page 2 of 472" → "Page 2"; titles over 60
 *     characters shortened. og:/twitter: tags follow.
 *  2. Structured data – the Rank Math graph gets a full EducationalOrganization
 *     (address, phone, profiles); WordPress user accounts ("honeylemon") are
 *     replaced as author by the organisation; the WPForms spinner is no longer
 *     the page image; course pages get Course markup.
 *  3. Headings – home page: one H1 with the main topic (the slider slogans
 *     become H2); other pages: one H1 (extra in-article H1s become H2).
 *  4. Images – header logo: alt text, right `sizes`, high fetch priority and
 *     a preload; width/height added where missing; alt="" where missing.
 *  5. Footer credit – one credit (MyDigitalCrown), nofollow except on the
 *     home page.
 */
const fs = require('fs');
const path = require('path');
const { site } = require('../data/site');
const { pages: coursePages, CATEGORIES, cityPagesFor, pageTitle } = require('../data/courses');
const { imageSize } = require('./image-size');
const removed = require('./removed');
const listings = require('./listings');

const O = '{{ORIGIN}}';
const BRAND = 'Trinkets Institute';
const MAX_TITLE = 60;
const PUBLIC = path.join(__dirname, '..', 'public');
const SEO_FILE = path.join(__dirname, '..', 'content', 'seo.json');
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')); } catch (_) { return {}; } };
// public/ is not in the Vercel server bundle: image sizes come from data/image-sizes.json (scripts/image-sizes.js)
const IMAGE_SIZES = readJson('data/image-sizes.json');
// old URL → new URL, followed to the end of a chain (read directly: lib/mirror.js requires this file)
const REDIRECTS = (() => {
  const r = readJson('mirror/redirects.json'); const out = {};
  for (const from of Object.keys(r)) {
    let to = r[from]; const seen = new Set([from]);
    while (r[to] && !seen.has(to)) { seen.add(to); to = r[to]; }
    if (/^\/[^/]/.test(from) && /^\//.test(to)) out[from] = to;
  }
  return out;
})();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s) => String(s).replace(/&#0?39;|&#8217;|&rsquo;/g, '’').replace(/&#8211;|&ndash;/g, '–').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const textOf = (html) => unesc(String(html).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

// ── content/seo.json (reloaded when it changes) ───────────────
let seoCache = { m: -1, data: {} };
function overrides() {
  try {
    const m = fs.statSync(SEO_FILE).mtimeMs;
    if (m !== seoCache.m) seoCache = { m, data: JSON.parse(fs.readFileSync(SEO_FILE, 'utf8')) };
  } catch (_) { seoCache = { m: 0, data: {} }; }
  return seoCache.data;
}
const stamp = () => { try { return fs.statSync(SEO_FILE).mtimeMs; } catch (_) { return 0; } };

// ── 1. titles & descriptions ──────────────────────────────────
const getTitle = (html) => { const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i); return m ? unesc(m[1].trim()) : null; };
const getMeta = (html, attr, key) => {
  const m = html.match(new RegExp(`<meta[^>]+${attr}=["']${key}["'][^>]*>`, 'i'));
  if (!m) return null;
  const c = m[0].match(/content=["']([^"']*)["']/i);
  return c ? unesc(c[1]) : '';
};

function setTitle(html, title) {
  return html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`);
}
function setMeta(html, attr, key, value, { add = false } = {}) {
  const re = new RegExp(`<meta([^>]+)${attr}=["']${key}["']([^>]*)>`, 'i');
  if (re.test(html)) return html.replace(re, (tag) => tag.replace(/content=["'][^"']*["']/i, `content="${esc(value)}"`));
  if (!add) return html;
  return html.replace(/<\/title>/i, `</title>\n<meta ${attr}="${key}" content="${esc(value)}"/>`);
}

/** Shorten a title over 60 characters: keep the first part (the keyword), drop "#1" and slogans. */
function shortTitle(title) {
  if (title.length <= MAX_TITLE) return title;
  const parts = title.split(/\s*\|\s*|\s+[-–]\s+/).map((s) => s.trim()).filter(Boolean);
  const main = (parts[0] || title).replace(/^#1\s*/, '').replace(/\s+/g, ' ').trim();
  const beforeColon = main.split(/\s*:\s*/)[0];
  const candidates = [`${main} | ${BRAND}`, main, `${beforeColon} | ${BRAND}`, beforeColon];
  for (const c of candidates) if (c.length <= MAX_TITLE) return c;
  return `${beforeColon.slice(0, MAX_TITLE - 1).replace(/\s+\S*$/, '')}…`;
}

const CAT_BY_SLUG = Object.fromEntries(Object.values(CATEGORIES).flatMap((c) => [[c.slug, c], [`${c.slug}-courses`, c]]));

function autoDescription(urlPath, page) {
  const suffix = page > 1 ? ` Page ${page}.` : '';
  if (/^\/courses\/(page\/\d+\/)?$/.test(urlPath)) {
    return `Browse all engineering design courses at Trinkets Institute of Technology, Mumbai: piping, MEP, HVAC, structural, electrical and software.${suffix}`;
  }
  const cat = urlPath.match(/^\/course-category\/([^/]+)\//);
  if (cat && CAT_BY_SLUG[cat[1]]) return `${CAT_BY_SLUG[cat[1]].name} at Trinkets Institute, Mumbai. ${CAT_BY_SLUG[cat[1]].blurb}`.replace(/^(.*)$/, (d) => trimDescription(d, 160 - suffix.length)) + suffix;
  return null;
}

/** Descriptions over 160 characters: end at the last full sentence, else at a word. */
function trimDescription(d, max = 160) {
  if (d.length <= max) return d;
  const cut = d.slice(0, max);
  const dot = Math.max(cut.lastIndexOf('. '), cut.endsWith('.') ? cut.length - 1 : -1);
  if (dot >= 100) return cut.slice(0, dot + 1);
  return `${cut.slice(0, max - 5).replace(/[\s,;:–-]+\S*$/, '')}…`;
}

function metaFix(html, urlPath) {
  const page = Number((urlPath.match(/\/page\/(\d+)\/$/) || [])[1] || 1);
  const base = page > 1 ? urlPath.replace(/page\/\d+\/$/, '') : urlPath;
  const all = overrides();
  const own = all[urlPath] || {};
  const inherited = page > 1 ? (all[base] || {}) : {};

  let title = getTitle(html);
  let desc = getMeta(html, 'name', 'description');
  const titleBefore = title; const descBefore = desc;

  // "Blog – Page 2 | Trinkets Institute" (the page number is never cut off)
  const paged = (t) => {
    const b = t.replace(/\s*\|.*$/, '').replace(/\s+[-–]\s+Trinkets Institute\s*$/i, '').trim();
    const full = `${b} – Page ${page} | ${BRAND}`;
    return full.length <= MAX_TITLE ? full : `${b} – Page ${page}`;
  };
  if (own.title) title = shortTitle(own.title);
  else if (inherited.title) title = paged(inherited.title);
  else if (title) {
    const t = title.replace(/\s*[-–]?\s*Page \d+ of \d+/i, '');
    title = page > 1 ? paged(t) : shortTitle(t);
  }

  if (own.description) desc = own.description;
  else if (inherited.description) desc = `${trimDescription(inherited.description, 150)} Page ${page}.`;
  else if (!desc || desc.length < 70) desc = autoDescription(urlPath, page) || desc;
  if (desc) desc = trimDescription(desc);

  let out = html;
  if (title && title !== titleBefore) {
    out = setTitle(out, title);
    out = setMeta(out, 'property', 'og:title', title);
    out = setMeta(out, 'name', 'twitter:title', title);
  }
  if (desc && desc !== descBefore) {
    out = setMeta(out, 'name', 'description', desc, { add: true });
    out = setMeta(out, 'property', 'og:description', desc);
    out = setMeta(out, 'name', 'twitter:description', desc);
  }
  return out;
}

// ── 2. structured data ────────────────────────────────────────
const SAME_AS = Object.entries(site.social).filter(([k]) => k !== 'whatsapp').map(([, v]) => v);
const ADDRESS = {
  '@type': 'PostalAddress',
  streetAddress: '823, Ecstasy Business Park, City of Joy, JSD Road, Mulund (W)',
  addressLocality: 'Mumbai',
  addressRegion: 'Maharashtra',
  postalCode: '400080',
  addressCountry: 'IN',
};
const ORG_ID = `${O}/#organization`;
function organization(existing = {}) {
  return {
    ...existing,
    '@type': ['EducationalOrganization', 'LocalBusiness'],
    '@id': ORG_ID,
    name: site.name,
    alternateName: ['Trinkets Institute', site.shortName],
    url: `${O}/`,
    logo: existing.logo || { '@type': 'ImageObject', url: `${O}/wp-content/uploads/2025/04/logo.svg` },
    image: `${O}/wp-content/uploads/2024/02/tit-india-header-logo-001.jpg`,
    email: site.email,
    telephone: site.phoneRaw,
    address: ADDRESS,
    foundingDate: String(site.founded),
    sameAs: SAME_AS,
  };
}

function walk(node, fn) {
  if (Array.isArray(node)) return node.map((n) => walk(n, fn));
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      const r = fn(k, v);
      if (r === undefined) continue; // drop key
      out[k] = r === v ? walk(v, fn) : r;
    }
    return out;
  }
  return node;
}

const isType = (n, t) => n && (n['@type'] === t || (Array.isArray(n['@type']) && n['@type'].includes(t)));

function courseNode(urlPath, html, ogImage, desc) {
  const slug = (urlPath.match(/^\/courses\/([^/]+)\/$/) || [])[1];
  const info = slug && coursePages.get(slug);
  const h1 = textOf((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
  const name = h1 || (info ? info.course.name : null);
  if (!name) return null;
  return {
    '@type': 'Course',
    '@id': `${O}${urlPath}#course`,
    name,
    description: desc || (info && info.course.summary) || name,
    url: `${O}${urlPath}`,
    ...(ogImage ? { image: ogImage } : {}),
    inLanguage: 'en-IN',
    provider: { '@id': ORG_ID },
    educationalCredentialAwarded: 'Certificate',
    offers: [{ '@type': 'Offer', category: 'Paid' }],
    hasCourseInstance: [
      { '@type': 'CourseInstance', courseMode: 'Onsite', location: { '@type': 'Place', name: `${site.name}, Mulund (W)`, address: ADDRESS } },
      { '@type': 'CourseInstance', courseMode: 'Online' },
    ],
  };
}

const SCHEMA_RE = /<script type="application\/ld\+json" class="rank-math-schema">([\s\S]*?)<\/script>/i;

function schemaFix(html, urlPath, isCourse) {
  const ogImage = getMeta(html, 'property', 'og:image');
  const desc = getMeta(html, 'name', 'description');
  const m = html.match(SCHEMA_RE);
  let data;
  try { data = m ? JSON.parse(m[1]) : { '@context': 'https://schema.org', '@graph': [] }; } catch (_) { return html; }
  let graph = Array.isArray(data['@graph']) ? data['@graph'] : [data];

  // drop WordPress user accounts and the WPForms spinner
  const dropped = new Set();
  graph = graph.filter((n) => {
    const id = String(n['@id'] || '');
    if ((isType(n, 'Person') && id.includes('/author/')) || (isType(n, 'ImageObject') && id.includes('submit-spin'))) { dropped.add(id); return false; }
    return true;
  });
  if (urlPath === '/') graph = graph.filter((n) => !isType(n, 'Article')); // the home page is not an article

  const image = ogImage ? { '@type': 'ImageObject', url: ogImage } : undefined;
  graph = walk(graph, (k, v) => {
    if (v && typeof v === 'object' && !Array.isArray(v) && dropped.has(String(v['@id'] || ''))) {
      if (k === 'author' || k === 'creator') return { '@id': ORG_ID };
      if (/image/i.test(k)) return image; // undefined → key removed
      return undefined;
    }
    return v;
  });

  let hasOrg = false;
  graph = graph.map((n) => {
    if (n['@id'] === ORG_ID || isType(n, 'Organization')) { hasOrg = true; return organization(n); }
    if (isType(n, 'WebSite') && urlPath === '/') return { ...n, name: site.name, alternateName: ['Trinkets Institute', site.shortName] };
    return n;
  });

  const course = isCourse ? courseNode(urlPath, html, ogImage, desc) : null;
  if (course) graph.push(course);
  const needsOrg = course || JSON.stringify(graph).includes(ORG_ID);
  if (needsOrg && !hasOrg) graph.unshift(organization());

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  const tag = `<script type="application/ld+json" class="rank-math-schema">${json}</script>`;
  if (m) return html.replace(SCHEMA_RE, () => tag);
  if (!graph.length) return html;
  return html.replace(/<\/head>/i, `${tag}\n</head>`);
}

// ── 3. home page H1 ───────────────────────────────────────────
const HOME_H1 = 'Piping Engineering &amp; MEP Design Courses in Mumbai';
function homeH1(html, urlPath) {
  if (urlPath !== '/') return html;
  let out = html.replace(/<h1(\s+class="slider-title[^"]*"[^>]*)>([\s\S]*?)<\/h1>/gi, '<h2$1>$2</h2>');
  let first = true;
  out = out.replace(/<h3(\s+class="edubin-slider-subtitle[^"]*"[^>]*)>\s*<\/h3>/gi, (_, attrs) => {
    if (first) { first = false; return `<h1${attrs.replace('edubin-slider-subtitle', 'edubin-slider-subtitle tit-home-h1')}>${HOME_H1}</h1>`; }
    return `<div${attrs}></div>`; // empty headings
  });
  return out;
}

/** Other pages: one H1. Empty H1s go, a hidden duplicate becomes a <p>, in-article H1s become H2. */
function oneH1(html, urlPath) {
  if (urlPath === '/') return html;
  const page = Number((urlPath.match(/\/page\/(\d+)\/$/) || [])[1] || 1);
  const bodyAt = html.search(/<body[\s>]/i);
  if (bodyAt < 0) return html;
  let kept = false;
  const body = html.slice(bodyAt).replace(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/gi, (tag, attrs, inner) => {
    const empty = !textOf(inner);
    const hidden = /screen-reader-text|sr-only|visually-hidden/.test(attrs);
    if (!kept && !empty && !hidden) {
      kept = true;
      // pages 2, 3 … of a list get their own H1 ("Courses – Page 2")
      if (page > 1 && !/Page \d+/i.test(textOf(inner))) return `<h1${attrs}>${inner} – Page ${page}</h1>`;
      return tag;
    }
    if (empty) return '';
    if (hidden) return `<p${attrs}>${inner}</p>`;
    return `<h2${attrs}>${inner}</h2>`;
  });
  return html.slice(0, bodyAt) + body;
}

// ── 4. images ─────────────────────────────────────────────────
const BANNER = 'tit-india-header-logo-001';
const BANNER_SIZES = '(max-width: 1200px) 86vw, 1040px';
const LOGO_ALT = site.name;

function setAttr(tag, name, value) {
  const re = new RegExp(`\\s${name}=("[^"]*"|'[^']*'|[^\\s>]+)`, 'i');
  const v = ` ${name}="${esc(value)}"`;
  if (re.test(tag)) return tag.replace(re, v);
  return tag.replace(/\s*\/?>$/, (end) => `${v}${end}`);
}
const attrOf = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}=["']([^"']*)["']`, 'i')); return m ? m[1] : null; };

function localFile(src) {
  if (!src) return null;
  const p = src.replace(/^\{\{ORIGIN\}\}/, '').split(/[?#]/)[0];
  if (!p.startsWith('/wp-content/')) return null;
  let decoded;
  try { decoded = decodeURIComponent(p); } catch (_) { return null; }
  if (decoded.includes('..')) return null;
  return path.join(PUBLIC, decoded);
}

/** "lyonde-logo" → "Lyonde logo", "IMG_2041" → "" (file names are not descriptions) */
function readableAlt(alt) {
  const a = alt.trim();
  if (!/^[\w.]+([-_][\w.]+)+$/.test(a) || /\s/.test(a)) return alt;
  const words = a.replace(/\.(jpe?g|png|gif|webp|svg)$/i, '').replace(/[-_](\d+x\d+|\d{1,3}|scaled|e\d{6,})$/gi, '').split(/[-_]+/).filter(Boolean);
  if (!words.length || /^(img|image|dsc|screenshot|photo|wp)$/i.test(words[0]) && words.slice(1).every((w) => /^\d+$/.test(w))) return '';
  const s = words.join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function sizeOf(src) {
  const p = (src || '').replace(/^\{\{ORIGIN\}\}/, '').split(/[?#]/)[0];
  let key = p;
  try { key = decodeURIComponent(p); } catch (_) { /* keep as is */ }
  const known = IMAGE_SIZES[key];
  if (known) return { width: known[0], height: known[1] };
  const f = localFile(src);
  return f ? imageSize(f) : null;
}

function imageFix(html) {
  const bodyAt = html.search(/<body[\s>]/i);
  if (bodyAt < 0) return html;
  let bannerDone = false; let preload = '';
  const body = html.slice(bodyAt).replace(/<img\b[^>]*>/gi, (tag) => {
    let t = tag;
    // a missing upload whose WordPress copy ("name-1.png") exists: use the copy (no broken image)
    const s0 = attrOf(t, 'src') || '';
    const k0 = s0.replace(/^\{\{ORIGIN\}\}/, '').split(/[?#]/)[0];
    if (k0.startsWith('/wp-content/uploads/') && !IMAGE_SIZES[k0]) {
      const copy = k0.replace(/(\.[a-z]+)$/i, '-1$1');
      if (IMAGE_SIZES[copy]) t = setAttr(t, 'src', s0.replace(k0, copy));
    }
    const src = attrOf(t, 'src') || attrOf(t, 'data-src') || '';
    const alt = attrOf(t, 'alt');
    const isLogo = src.includes(BANNER) || /\/(logo\.(png|svg)|tit-india-logo-white-001\.svg)$/.test(src.split('?')[0]);
    if (isLogo && !alt) t = setAttr(t, 'alt', LOGO_ALT);
    else if (alt === null) t = setAttr(t, 'alt', '');
    else if (readableAlt(alt) !== alt) t = setAttr(t, 'alt', readableAlt(alt));
    if (src.includes(BANNER) && attrOf(t, 'srcset')) {
      t = setAttr(t, 'sizes', BANNER_SIZES);
      if (!bannerDone) {
        bannerDone = true;
        t = setAttr(t, 'fetchpriority', 'high');
        t = t.replace(/\sloading=("lazy"|'lazy'|lazy)/i, '');
        preload = `<link rel="preload" as="image" href="${attrOf(t, 'src')}" imagesrcset="${attrOf(t, 'srcset')}" imagesizes="${BANNER_SIZES}" media="(min-width: 768px)" fetchpriority="high">\n`;
      }
    }
    if (!/\swidth=/i.test(t) && !/\sheight=/i.test(t)) {
      const size = sizeOf(src);
      if (size) t = setAttr(setAttr(t, 'width', size.width), 'height', size.height);
    }
    return t;
  });
  let head = html.slice(0, bodyAt);
  if (preload && !head.includes('rel="preload" as="image"')) head = head.replace(/<\/head>/i, `${preload}</head>`);
  return head + body;
}

// ── 5. footer credit ──────────────────────────────────────────
function footerCredit(html, urlPath) {
  let out = html.replace(/<a\b[^>]*americanwebtech\.com[^>]*>[\s\S]*?<\/a>\s*and\s*/i, '');
  if (urlPath !== '/') {
    out = out.replace(/<a\b([^>]*href=["']https?:\/\/(?:www\.)?mydigitalcrown\.in[^"']*["'][^>]*)>/gi, (tag) => {
      const rel = attrOf(tag, 'rel');
      if (rel && /nofollow/i.test(rel)) return tag;
      return setAttr(tag, 'rel', rel ? `${rel} nofollow` : 'nofollow');
    });
  }
  return out;
}

// ── 6. links, widgets, sharing tags ───────────────────────────
/** Links to old URLs that redirect (mega menu, related posts) point straight at the final page. */
function linkFix(html) {
  const bodyAt = html.search(/<body[\s>]/i);
  if (bodyAt < 0) return html;
  const body = html.slice(bodyAt).replace(/(\shref=)(["'])(\{\{ORIGIN\}\})?(\/[^"'#?]*)([^"']*)\2/gi, (m, pre, q, origin, p, rest) => {
    const to = REDIRECTS[p] || REDIRECTS[`${p}/`] || removed.courseTarget(p);
    return to ? `${pre}${q}${origin || ''}${to}${rest}${q}` : m;
  });
  return html.slice(0, bodyAt) + body;
}

/** Blog sidebar: the monthly "Archives" list (all those URLs redirect home) and an empty "Recent Comments" box. */
function widgetFix(html) {
  return html.replace(/<section\b[^>]*class=["'][^"']*\bwidget_block\b[^"']*["'][^>]*>(?:(?!<section\b)[\s\S])*?<\/section>/gi,
    (block) => (/wp-block-archives|wp-block-latest-comments/.test(block) ? '' : block));
}

/**
 * Theme demo widgets left (hidden) on the home and About pages: made-up
 * teachers ("Chairman", "Instructor, Art"), demo testimonials and logo
 * carousels, with photos and links from the theme maker's demo site.
 * Search engines and AI assistants read hidden text, so they are removed.
 */
const DEMO_HOST = 'thepixelcurve.com';
function demoFix(html) {
  if (!html.includes(DEMO_HOST)) return html;
  let out = html; let from = 0;
  // a widget, or a section that is hidden on every screen size (so its heading goes too)
  const open = /<div\b[^>]*class=["']([^"']*\belementor-element\b[^"']*)["'][^>]*>/gi;
  const removable = (cls) => /\belementor-widget\b/.test(cls) || /elementor-hidden-desktop/.test(cls) && /elementor-hidden-tablet/.test(cls) && /elementor-hidden-mobile/.test(cls);
  for (;;) {
    open.lastIndex = from;
    const m = open.exec(out);
    if (!m) break;
    // find the matching </div>
    const tags = /<div\b[^>]*>|<\/div>/gi; tags.lastIndex = m.index + m[0].length;
    let depth = 1; let end = -1; let t;
    while ((t = tags.exec(out))) {
      depth += t[0][1] === '/' ? -1 : 1;
      if (depth === 0) { end = tags.lastIndex; break; }
    }
    if (end < 0) break;
    if (removable(m[1]) && out.slice(m.index, end).includes(DEMO_HOST)) { out = out.slice(0, m.index) + out.slice(end); from = m.index; }
    else from = m.index + m[0].length;
  }
  return out;
}

const DEFAULT_IMAGE = `${O}/wp-content/uploads/2025/05/tit-india-home-slider-01.jpg`;
/** Indian English, and a share image on every page (WhatsApp, LinkedIn, Facebook, X, AI previews). */
function socialFix(html) {
  let out = html.replace(/(<html\b[^>]*\slang=)["']en-US["']/i, '$1"en-IN"');
  out = setMeta(out, 'property', 'og:locale', 'en_IN');
  let img = getMeta(out, 'property', 'og:image');
  if (!img) {
    img = DEFAULT_IMAGE;
    out = setMeta(out, 'property', 'og:image', img, { add: true });
    out = out.replace(/(<meta property="og:image" [^>]*>)/, `$1\n<meta property="og:image:width" content="1600"/>\n<meta property="og:image:height" content="900"/>\n<meta property="og:image:alt" content="${esc(site.name)}"/>`);
  }
  if (!getMeta(out, 'name', 'twitter:card')) out = setMeta(out, 'name', 'twitter:card', 'summary_large_image', { add: true });
  if (!getMeta(out, 'name', 'twitter:image')) out = setMeta(out, 'name', 'twitter:image', img, { add: true });
  return out;
}

// ── 7. course pages ───────────────────────────────────────────
const COURSE_DIR = path.join(__dirname, '..', 'mirror', 'pages', 'courses');
const hasPage = (() => { const c = new Map(); return (slug) => { if (!c.has(slug)) c.set(slug, fs.existsSync(path.join(COURSE_DIR, slug, 'index.html.gz'))); return c.get(slug); }; })();
const FAQ_RE = /<section class="tit-faq"|<div class="elementor-element elementor-element-\w+ e-flex e-con-boxed e-con e-parent"[^>]*>\s*<div class="e-con-inner">\s*<div class="elementor-element[^"]*elementor-widget-elementskit-faq/;

/** Links to the same course in the other cities (city pages only had links from the course listings) */
function courseBlock(slug) {
  const page = coursePages.get(slug);
  if (!page || !page.course) return '';
  const course = page.course;
  const others = cityPagesFor(course).filter((p) => p.slug !== slug && hasPage(p.slug) && !removed.targetFor(`/courses/${p.slug}/`));
  if (!others.length) return '';
  const main = [course.slug, `${(course.prefixes || [])[0]}-in-mumbai`].find((x) => x && x !== slug && hasPage(x));
  let html = `<section class="tit-course-cities"><h2>${esc(course.name)} course in other cities</h2>`;
  html += `<p>Classroom batches are held at the head office in Mulund (W), Mumbai; students from other cities join the live online batches.</p><ul class="tit-city-links">`;
  if (main) html += `<li><a href="${O}/courses/${main}/"><strong>${esc(pageTitle(course, coursePages.get(main) ? coursePages.get(main).city : 'mumbai'))}</strong></a></li>`;
  for (const p of others) if (p.slug !== main) html += `<li><a href="${O}/courses/${p.slug}/">${esc(pageTitle(course, p.city))}</a></li>`;
  return `${html}</ul></section>\n`;
}

function courseFix(html, urlPath) {
  const slug = urlPath.split('/')[2];
  let out = html;
  // typos and grammar seen on many course pages
  const bodyAt = out.search(/<body[\s>]/i);
  out = out.slice(0, bodyAt) + out.slice(bodyAt).replace(/\bCEAS[AE]R\b/g, 'CAESAR');
  out = out.replace(/(<title>[^<]*?|<meta (?:property="og:title"|name="twitter:title") content="[^"]*?)\b(Placement|Jobs?) Supports\b/g, (m, pre, w) => `${pre}${w === 'Jobs' ? 'Job' : w} Support`);
  const block = courseBlock(slug);
  if (block) {
    const m = out.match(FAQ_RE);
    if (m) out = out.slice(0, m.index) + block + out.slice(m.index);
  }
  return out;
}

const isCoursePage = (urlPath, html) => /^\/courses\/(?!page\/)[^/]+\/$/.test(urlPath) && /<body[^>]*\bsingle-lp_course\b/i.test(html);

function seo(html, urlPath) {
  let out = metaFix(html, urlPath);
  out = socialFix(out);
  out = schemaFix(out, urlPath, isCoursePage(urlPath, out));
  if (isCoursePage(urlPath, out)) out = courseFix(out, urlPath);
  out = homeH1(out, urlPath);
  out = oneH1(out, urlPath);
  out = imageFix(out);
  out = footerCredit(out, urlPath);
  out = listings.listingFix(out, urlPath);
  out = linkFix(out);
  out = widgetFix(out);
  out = demoFix(out);
  return out;
}

module.exports = { seo, stamp, shortTitle, trimDescription, oneH1, metaFix, schemaFix, homeH1, imageFix, footerCredit, linkFix, widgetFix, socialFix, readableAlt, demoFix, courseFix, courseBlock };
