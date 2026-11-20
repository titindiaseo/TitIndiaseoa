const express = require('express');
const content = require('../lib/content');
const { posts, CATEGORIES } = require('../data/posts');

const router = express.Router();
const PER_PAGE = 10;

function withImported(p) {
  const imp = content.post(p.slug);
  if (!imp) return p;
  return { ...p, title: imp.title || p.title, html: imp.html, excerpt: imp.excerpt || p.excerpt, image: imp.image || p.image, date: imp.date || p.date };
}

function list(req, res, filtered, pageNum, base, heading) {
  const total = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  if (pageNum < 1 || pageNum > total) return false;
  res.render('blog', {
    meta: { title: heading + (pageNum > 1 ? ` – Page ${pageNum}` : '') },
    heading,
    posts: filtered.slice((pageNum - 1) * PER_PAGE, pageNum * PER_PAGE).map(withImported),
    page: pageNum, total, base,
    recent: posts.slice(0, 5),
    categories: CATEGORIES,
  });
  return true;
}

router.get('/blog/', (req, res, next) => {
  const q = String(req.query.s || '').toLowerCase().trim();
  const filtered = q ? posts.filter((p) => `${p.title} ${p.excerpt}`.toLowerCase().includes(q)) : posts;
  if (!list(req, res, filtered, 1, '/blog/', q ? `Search results for “${req.query.s}”` : 'Blog')) next();
});
router.get('/blog/page/:n/', (req, res, next) => {
  if (!list(req, res, posts, Number(req.params.n), '/blog/', 'Blog')) next();
});
router.get(['/category/:cat/', '/category/:cat/page/:n/'], (req, res, next) => {
  const name = CATEGORIES[req.params.cat];
  if (!name) return next();
  const filtered = posts.filter((p) => p.category === req.params.cat);
  if (!list(req, res, filtered, Number(req.params.n || 1), `/category/${req.params.cat}/`, `Category: ${name}`)) {
    if (!filtered.length) return res.render('blog', { meta: { title: name }, heading: `Category: ${name}`, posts: [], page: 1, total: 1, base: '', recent: posts.slice(0, 5), categories: CATEGORIES });
    next();
  }
});
router.get(['/author/:author/', '/author/:author/page/:n/'], (req, res, next) => {
  const filtered = posts.filter((p) => p.author === req.params.author);
  if (!filtered.length || !list(req, res, filtered, Number(req.params.n || 1), `/author/${req.params.author}/`, `Author: ${req.params.author}`)) next();
});

// Single posts live at the site root, like WordPress: /<slug>/
const bySlug = new Map(posts.map((p, i) => [p.slug, i]));
router.get('/:slug/', (req, res, next) => {
  const i = bySlug.get(req.params.slug);
  if (i === undefined) return next();
  const post = withImported(posts[i]);
  res.render('post', {
    meta: { title: post.title, description: post.excerpt, image: post.image, type: 'article' },
    post,
    prev: posts[i + 1] || null,
    next: posts[i - 1] || null,
    recent: posts.filter((p) => p.slug !== post.slug).slice(0, 5),
    categories: CATEGORIES,
  });
});

module.exports = router;
