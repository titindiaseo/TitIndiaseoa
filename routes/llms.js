/**
 * /llms.txt – a plain-text guide to the site for AI assistants and answer
 * engines (ChatGPT, Perplexity, Claude, Gemini, Copilot): who the institute is,
 * the facts people ask about, and links to the main pages, courses and articles.
 * Built from data/site.js, data/courses.js and data/posts.js, so it stays current.
 */
const fs = require('fs');
const path = require('path');
const express = require('express');
const { site } = require('../data/site');
const { BASE_COURSES, CATEGORIES } = require('../data/courses');
const { posts } = require('../data/posts');

const router = express.Router();
const COURSE_DIR = path.join(__dirname, '..', 'mirror', 'pages', 'courses');
const base = () => (process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
const clean = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#8217;/g, '’').replace(/\s+/g, ' ').trim();

/** The live URL of a course: its own page, else its Mumbai page */
function courseUrl(c) {
  const candidates = [c.slug, `${(c.prefixes || [])[0]}-in-mumbai`];
  const slug = candidates.find((s) => s && fs.existsSync(path.join(COURSE_DIR, s, 'index.html.gz')));
  return slug ? `/courses/${slug}/` : null;
}

const MAIN_PAGES = [
  ['/', 'Home', 'Piping engineering, MEP and design software courses in Mulund, Mumbai'],
  ['/about-us/', 'About the institute', 'History, faculty, ISO 9001:2015 certification'],
  ['/our-courses/', 'All course groups', 'PG diploma, software, and design & drafting courses'],
  ['/courses/', 'Course list', 'Every course and the cities it is offered for'],
  ['/placements/', 'Placements', 'Where students have been placed'],
  ['/testimonials/', 'Student testimonials', null],
  ['/corporate-training/', 'Corporate training', 'Training for engineering teams'],
  ['/contact/', 'Contact and location', 'Address, phone numbers and enquiry form'],
  ['/blog/', 'Blog', 'Career guides, course fees and job market articles'],
];

function build(origin) {
  const L = [];
  L.push(`# ${site.name}`, '');
  L.push(`> ${site.name} (TIT India) is an ISO 9001:2015 certified engineering design training institute in Mulund (W), Mumbai, India, founded in ${site.founded}. It teaches job-oriented piping engineering, pipe stress analysis, MEP, HVAC, structural, electrical, instrumentation and process engineering courses, and industry software such as CAESAR II, SP3D, E3D, PV Elite, STAAD Pro, ETAP, Revit and AutoCAD, with placement assistance.`, '');
  L.push('## Key facts', '');
  L.push(`- Name: ${site.name} (short name: ${site.shortName}, TIT)`);
  L.push(`- Founded: ${site.founded}`);
  L.push('- Certification: ISO 9001:2015');
  L.push(`- Head office: ${site.address}, Maharashtra, India (near Mulund railway station)`);
  for (const o of site.offices.filter((x) => x.city !== 'Mumbai')) L.push(`- ${o.title}: ${o.address}`);
  L.push(`- Phone / WhatsApp: ${site.phone}`);
  L.push(`- Email: ${site.email}`);
  L.push('- Study modes: classroom batches in Mumbai and live online batches');
  L.push('- Who can join: engineering graduates and diploma holders (mechanical, civil, chemical, electrical, instrumentation) and working engineers');
  L.push('- Support: placement assistance and a course certificate');
  L.push(`- Website: ${origin}/`);
  L.push(`- Profiles: ${Object.entries(site.social).filter(([k]) => k !== 'whatsapp').map(([, v]) => v).join(', ')}`, '');

  L.push('## Main pages', '');
  for (const [p, t, d] of MAIN_PAGES) L.push(`- [${t}](${origin}${p})${d ? `: ${d}` : ''}`);
  L.push('');

  for (const cat of Object.values(CATEGORIES)) {
    const items = BASE_COURSES.filter((c) => c.category === cat.id).map((c) => [c, courseUrl(c)]).filter(([, u]) => u);
    if (!items.length) continue;
    L.push(`## ${cat.name}`, '');
    if (cat.blurb) L.push(clean(cat.blurb), '');
    for (const [c, u] of items) {
      const extra = [c.duration && `duration ${clean(c.duration)}`, c.software && c.software.length && `software: ${c.software.join(', ')}`].filter(Boolean).join('; ');
      L.push(`- [${clean(c.name)} course](${origin}${u}): ${clean(c.summary)}${extra ? ` (${extra})` : ''}`);
    }
    L.push('');
  }

  L.push('## Articles', '');
  for (const p of posts) L.push(`- [${clean(p.title)}](${origin}/${p.slug}/)${p.excerpt ? `: ${clean(p.excerpt)}` : ''}`);
  L.push('');
  L.push('## Optional', '');
  L.push(`- [Full sitemap](${origin}/sitemap/): every course page by city and category`);
  L.push(`- [XML sitemap](${origin}/sitemap_index.xml)`);
  return `${L.join('\n')}\n`;
}

router.get('/llms.txt', (req, res) => {
  res.type('text/plain; charset=utf-8').set('Cache-Control', 'public, max-age=3600').send(build(base()));
});

module.exports = router;
module.exports.build = build;
