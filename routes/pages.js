const express = require('express');
const content = require('../lib/content');
const { posts } = require('../data/posts');
const { CATEGORIES, inCategory, BASE_COURSES } = require('../data/courses');

const router = express.Router();

const page = (view, title, extra = {}) => (req, res) => {
  const imported = content.page(extra.importSlug || view);
  res.render(view, { meta: { title, description: extra.description }, imported, ...extra });
};

router.get('/', (req, res) => {
  const featured = (cat, n) => inCategory(cat).filter((c) => c.featured).slice(0, n);
  res.render('home', {
    meta: { title: null, description: 'Trinkets Institute of Technology, Mumbai – industry oriented PG Diploma, software and design & drafting courses in Piping, MEP, HVAC, Structural, Electrical and Instrumentation engineering with placement assistance.' },
    featured: { pg: featured('pg-diploma', 6), sw: featured('software', 6), dd: featured('design-drafting', 3) },
    latestPosts: posts.slice(0, 3),
  });
});

router.get('/about-us/', page('about', 'About Us', { description: 'About Trinkets Institute of Technology – ISO 9001:2015 certified engineering training institute in Mumbai since 2011.' }));
router.get('/corporate-training/', (req, res) => res.render('corporate', {
  meta: { title: 'Corporate Training', description: 'Customised corporate training programmes for engineering teams.' },
  imported: content.page('corporate-training'),
  showcase: inCategory('pg-diploma').slice(0, 8),
}));
router.get('/services/', page('services', 'Services'));
router.get('/placements/', page('placements', 'Placements'));
router.get('/gallery-awards/', page('gallery', 'Gallery / Awards', { importSlug: 'gallery-awards' }));
router.get('/testimonials/', page('testimonials', 'Testimonials'));
router.get('/contact/', page('contact', 'Contact', { description: 'Contact Trinkets Institute of Technology – Mulund (W), Mumbai. Call +91 9820 924 788.' }));
router.get('/contact-us/', (req, res) => res.redirect(301, '/contact/'));

// Legal pages
const LEGAL = {
  'privacy-policy': 'Privacy Policy',
  'terms-conditions': 'Terms & Conditions',
  disclaimer: 'Disclaimer',
};
Object.entries(LEGAL).forEach(([slug, title]) => {
  router.get(`/${slug}/`, (req, res) => res.render('legal', { meta: { title }, slug, title, imported: content.page(slug) }));
});

// Course listing pages
router.get('/our-courses/', (req, res) => res.render('our-courses', { meta: { title: 'Our Courses' }, groups: Object.values(CATEGORIES).map((cat) => ({ cat, list: inCategory(cat.id) })) }));

const CAT_PAGES = { 'pg-diploma-courses': 'pg-diploma', 'software-courses': 'software', 'design-and-drafting-courses': 'design-drafting' };
Object.entries(CAT_PAGES).forEach(([slug, id]) => {
  router.get(`/our-courses/${slug}/`, (req, res) => res.render('category', { meta: { title: CATEGORIES[id].name }, cat: CATEGORIES[id], list: inCategory(id) }));
});
const CAT_ARCHIVE = { 'pg-diploma-courses': 'pg-diploma', 'software-courses': 'software', 'design-and-drafting': 'design-drafting' };
Object.entries(CAT_ARCHIVE).forEach(([slug, id]) => {
  router.get(`/course-category/${slug}/`, (req, res) => res.render('category', { meta: { title: CATEGORIES[id].name }, cat: CATEGORIES[id], list: inCategory(id) }));
});

// "All courses" archive with search + filter (the original /courses/ page)
router.get(['/courses/', '/courses1/'], (req, res) => {
  const q = String(req.query.s || req.query.q || '').trim().toLowerCase();
  const cat = String(req.query.category || '');
  let list = BASE_COURSES;
  if (cat && CATEGORIES[cat]) list = list.filter((c) => c.category === cat);
  if (q) list = list.filter((c) => `${c.name} ${c.summary}`.toLowerCase().includes(q));
  res.render('courses-archive', { meta: { title: 'All Courses' }, list, q: req.query.s || req.query.q || '', cat });
});

// Old WordPress page aliases
router.get('/program-details/', (req, res) => res.redirect(301, '/our-courses/'));
router.get('/programs-01/', (req, res) => res.redirect(301, '/our-courses/'));
router.get('/lp-filter-category/', (req, res) => res.redirect(301, '/courses/'));
router.get('/team-grid-02/', (req, res) => res.redirect(301, '/about-us/'));
router.get(['/blog-grid/', '/blog-lists/', '/blog-widget/', '/2-columns/', '/3-columns/', '/2-columns-sidebar/'], (req, res) => res.redirect(301, '/blog/'));
// Theme demo homepages (home-*-learnpress) → home
router.get(/^\/home-[a-z0-9-]+-learnpress\/$/, (req, res) => res.redirect(301, '/'));
router.get(/^\/program-details-\d+\/$/, (req, res) => res.redirect(301, '/our-courses/'));

module.exports = router;
