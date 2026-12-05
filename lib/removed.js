/**
 * Theme demo pages that came with the Edubin / LearnPress demo import
 * (course grids, blog layouts, demo homepages, lorem-ipsum posts, shop and
 * account placeholders). They are not part of the real site, so each one is
 * sent permanently (301) to the closest real page, and removed from the
 * sitemaps.
 *
 * This runs before the copied site is served, so it still works if
 * `npm run mirror` copies these pages again.
 */

// path (without trailing slash, with an optional /page/N) → target
const opt = '(?:/page/\\d+)?/?$';
const RULES = [
  // course grid / filter demos → the real course archive
  [new RegExp(`^/(lp-course-grid-0[1-6]|lp-course-grid-layout|lp-filter-left-sidebar|lp-filter-right-sidebar|lp-advanced-course-filter|lp-filter-category|courses1)${opt}`), '/courses/'],
  // blog layout demos → the blog
  [new RegExp(`^/(2-columns|3-columns|2-columns-sidebar|blog-grid|blog-lists|blog-widget)${opt}`), '/blog/'],
  // demo blog posts, categories and tags → the blog
  [new RegExp(`^/(a-critical-review-of-mobile-learning-integration|a-guide-for-teachers-and-education-staff|educational-technology-mobile-learning|free-online-courses-from-top-universities|how-to-learn-english-quickly-and-effectively|how-to-learn-faster-and-remember|how-to-start-a-business-with-education|how-to-turn-education-into-success|learn-exactly-how-i-improved-education|primary-and-secondary-school-final-exams|tips-for-success-in-an-online-course|transforming-education-for-holistic-student|what-everyone-must-know-about-education|what-you-should-have-asked-your-teachers)/?$`), '/blog/'],
  [new RegExp(`^/category/(graduation|learning|photography|university)${opt}`), '/blog/'],
  [new RegExp(`^/tag/(bba|college|diploma|lms|wordpress)${opt}`), '/blog/'],
  // demo homepages (home-cooking-courses-learnpress, home-gym-coaching-learnpress …)
  [/^\/home-[a-z0-9-]+-learnpress\/?$/, '/'],
  // demo programme / pricing / team / event pages
  [/^\/(program-details|program-details-\d+|programs-\d+|pricing-table-\d+|our-programs)\/?$/, '/our-courses/'],
  [/^\/(team-grid-\d+|team-single|our-team)\/?$/, '/about-us/'],
  [/^\/(term-conditions|lp-term-conditions|refund-policy)\/?$/, '/terms-conditions/'],
  [/^\/contact-us\/?$/, '/contact/'],
  [/^\/(faqs|cart-2|shop|shop-2|lp-checkout-2|wpem-event-grid|event-grid|lp-become-a-teacher|lp-become-a-teacher-2|instructor-2|instructors|instructors-2|cart|checkout|lp-checkout|lp-profile|instructor)\/?$/, '/'],
  // demo account pages → the site's own account pages
  [/^\/(user-login|user-login-2|user-account|user-account-2|my-account-2|lp-profile-2)\/?$/, '/login/'],
  [/^\/(user-register|user-register-2)\/?$/, '/register/'],
  [/^\/(forgot-password|forgot-password-2|reset-password-2)\/?$/, '/lost-password/'],
];

function targetFor(urlPath) {
  for (const [re, to] of RULES) if (re.test(urlPath)) return to;
  return null;
}

function middleware(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const to = targetFor(req.path);
  if (!to) return next();
  res.set('Cache-Control', 'public, max-age=86400');
  return res.redirect(301, to);
}

// Sitemaps that are no longer published (answered with 410 Gone, left out of the index)
const REMOVED_SITEMAPS = new Set(['category-sitemap.xml']);
const isRemovedSitemap = (name) => REMOVED_SITEMAPS.has(String(name).replace(/^\//, ''));

// Account pages: real pages of this site, but not for search results (noindex, not in sitemaps)
const PRIVATE_RE = /^\/(login|register|lost-password|reset-password|my-account|logout|admin)(\/|$)/;
const isPrivate = (urlPath) => PRIVATE_RE.test(urlPath);

/** Drop removed pages (<url>) and removed sitemaps (<sitemap>) from a sitemap */
function cleanSitemap(xml) {
  const out = xml.replace(/[ \t]*<sitemap>[\s\S]*?<\/sitemap>\s*/g, (block) => {
    const loc = (block.match(/<loc>([^<]+)<\/loc>/) || [])[1] || '';
    return isRemovedSitemap(loc.split('/').pop()) ? '' : block;
  });
  return out.replace(/[ \t]*<url>[\s\S]*?<\/url>\s*/g, (block) => {
    const loc = (block.match(/<loc>([^<]+)<\/loc>/) || [])[1] || '';
    let p;
    try { p = new URL(loc.replace(/^\{\{ORIGIN\}\}/, 'http://x')).pathname; } catch (_) { return block; }
    return targetFor(p) || isPrivate(p) ? '' : block;
  });
}

module.exports = { RULES, targetFor, middleware, cleanSitemap, isRemovedSitemap, isPrivate };
