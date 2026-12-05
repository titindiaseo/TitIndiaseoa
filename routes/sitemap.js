/**
 * XML sitemaps with the same structure as the original Yoast setup:
 *  /sitemap.xml (also /sitemap_index.xml) → post, page, lp_course 1–3
 *  (the category sitemap was removed: /category-sitemap.xml answers 410)
 * plus /robots.txt and a human-readable /sitemap/ page.
 */
const express = require('express');
const { posts } = require('../data/posts');
const { pages: coursePages, pageTitle, CATEGORIES } = require('../data/courses');

const router = express.Router();
const base = () => (process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
const today = () => new Date().toISOString().slice(0, 10);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const STATIC_PAGES = ['/', '/about-us/', '/our-courses/', '/our-courses/pg-diploma-courses/', '/our-courses/software-courses/',
  '/our-courses/design-and-drafting-courses/', '/courses/', '/corporate-training/', '/services/', '/placements/', '/gallery-awards/',
  '/testimonials/', '/contact/', '/blog/', '/disclaimer/', '/privacy-policy/', '/terms-conditions/'];

const { isKeptCourse } = require('../lib/removed');
// only the course pages that stay after the consolidation (the other city pages 301)
const courseSlugs = () => [...coursePages.keys()].filter(isKeptCourse);
const CHUNK = Math.ceil(courseSlugs().length / 3);

function urlset(urls) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    urls.map((u) => `  <url><loc>${esc(base() + u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')
  }\n</urlset>\n`;
}

function sendXml(res, xml) {
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml);
}

router.get(['/sitemap.xml', '/sitemap_index.xml'], (req, res) => {
  const maps = ['post-sitemap.xml', 'page-sitemap.xml', 'lp_course-sitemap1.xml', 'lp_course-sitemap2.xml', 'lp_course-sitemap3.xml'];
  sendXml(res, `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    maps.map((m) => `  <sitemap><loc>${base()}/${m}</loc><lastmod>${today()}</lastmod></sitemap>`).join('\n')
  }\n</sitemapindex>\n`);
});

router.get('/post-sitemap.xml', (req, res) => sendXml(res, urlset([{ loc: '/blog/', lastmod: today() }, ...posts.map((p) => ({ loc: `/${p.slug}/`, lastmod: p.date }))])));
router.get('/page-sitemap.xml', (req, res) => sendXml(res, urlset(STATIC_PAGES.map((loc) => ({ loc, lastmod: today() })))));
router.get('/category-sitemap.xml', (req, res) => res.status(410).type('text/plain').send('This sitemap has been removed.'));
router.get('/lp_course-sitemap:n.xml', (req, res, next) => {
  const n = Number(req.params.n);
  if (![1, 2, 3].includes(n)) return next();
  const slice = courseSlugs().slice((n - 1) * CHUNK, n * CHUNK);
  sendXml(res, urlset((n === 1 ? [{ loc: '/courses/' }] : []).concat(slice.map((s) => ({ loc: `/courses/${s}/`, lastmod: today() })))));
});

router.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nDisallow: /admin/\nDisallow: /my-account/\nDisallow: /api/\nAllow: /\n\nSitemap: ${base()}/sitemap.xml\n`);
});

// Human-readable sitemap page
router.get('/sitemap/', (req, res) => {
  const groups = Object.values(CATEGORIES).map((cat) => ({
    cat,
    items: [...coursePages.entries()].filter(([s, p]) => p.course.category === cat.id && isKeptCourse(s))
      .map(([slug, p]) => ({ slug, title: pageTitle(p.course, p.city) }))
      .sort((a, b) => a.title.localeCompare(b.title)),
  }));
  res.render('sitemap', { meta: { title: 'Sitemap', description: 'Every page on the Trinkets Institute of Technology website: courses by city and category, blog articles, and pages about the institute in Mulund, Mumbai.' }, staticPages: STATIC_PAGES, groups, posts });
});

module.exports = router;
