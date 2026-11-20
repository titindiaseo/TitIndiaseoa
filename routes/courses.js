const express = require('express');
const content = require('../lib/content');
const store = require('../lib/store');
const { pages, pageTitle, cityPagesFor, inCategory, CATEGORIES, CITY_NAMES } = require('../data/courses');

const router = express.Router();

function resolve(slug) {
  const p = pages.get(slug);
  if (!p) return null;
  const { course, city } = p;
  return {
    slug,
    course,
    city,
    cityName: city ? CITY_NAMES[city] || city : null,
    title: pageTitle(course, city),
    category: CATEGORIES[course.category],
  };
}

router.get('/courses/:slug/', (req, res, next) => {
  const info = resolve(req.params.slug);
  if (!info) return next();
  const imported = content.course(info.slug);
  const related = inCategory(info.course.category).filter((c) => c !== info.course).slice(0, 6);
  res.render('course', {
    meta: {
      title: imported?.title || `${info.title}${info.city && info.city !== 'online' ? ' | Job Oriented Training' : ''}`,
      description: `${info.title} at Trinkets Institute of Technology – ${info.course.summary}`,
      image: info.course.image,
    },
    ...info,
    imported,
    related,
    cityPages: cityPagesFor(info.course),
  });
});

// Printable curriculum (shown after the Download Curriculum form)
router.get('/courses/:slug/curriculum/', (req, res, next) => {
  const info = resolve(req.params.slug);
  if (!info) return next();
  const reqRow = req.query.r ? store.find('curriculum_requests', (r) => r.id === req.query.r) : null;
  if (!reqRow && !(req.session.user && req.session.user.staff)) {
    req.session.flash = { type: 'error', message: 'Please fill in the Download Curriculum form to get the curriculum.' };
    return res.redirect(`/courses/${info.slug}/#curriculum-form`);
  }
  res.render('curriculum', { meta: { title: `${info.title} – Curriculum` }, ...info, requester: reqRow });
});

module.exports = router;
