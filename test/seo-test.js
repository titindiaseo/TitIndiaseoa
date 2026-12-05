#!/usr/bin/env node
/** Tests lib/seo.js on titindia.com-style markup. */
const { seo, shortTitle, trimDescription } = require('../lib/seo');
const { fromBuffer } = require('../lib/image-size');

let failures = 0;
const ok = (c, l) => { console.log(`  ${c ? '✓' : '✗'} ${l}`); if (!c) failures++; };
const O = '{{ORIGIN}}';
const schemaOf = (html) => JSON.parse(html.match(/class="rank-math-schema">([\s\S]*?)<\/script>/)[1])['@graph'];

const head = (title, desc, graph) => `<!DOCTYPE html><html><head><title>${title}</title>
${desc !== null ? `<meta name="description" content="${desc}"/>` : ''}
<meta property="og:title" content="${title}" /><meta property="og:description" content="${desc || ''}" />
<meta property="og:image" content="${O}/wp-content/uploads/2025/05/Caesar.webp" />
<meta name="twitter:title" content="${title}" />
<script type="application/ld+json" class="rank-math-schema">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
</head>`;
const footer = `<footer id="colophon"><p>Website Designed with ♥ by <a href="https://americanwebtech.com/" target="_blank" rel="noopener">American Webtech</a> and <a href="https://mydigitalcrown.in/search-engine-optimisation.html">SEO Company In Mumbai</a></p></footer></body></html>`;
const graph = [
  { '@type': 'Organization', '@id': `${O}/#organization`, name: 'Trinkets Institute' },
  { '@type': 'ImageObject', '@id': `${O}/wp-content/plugins/wpforms/assets/images/submit-spin.svg`, url: 'x' },
  { '@type': 'WebPage', '@id': `${O}/#webpage`, primaryImageOfPage: { '@id': `${O}/wp-content/plugins/wpforms/assets/images/submit-spin.svg` } },
  { '@type': 'Person', '@id': `${O}/author/honeylemon/`, name: 'honeylemon' },
  { '@type': 'Article', headline: 'x', author: { '@id': `${O}/author/honeylemon/`, name: 'honeylemon' } },
];

console.log('\nHome page');
const home = `${head('Best Piping Engineering Course in Mumbai | 100% Job Supports', 'Piping Engineering Course in Mumbai, Join Trinkets Institute’s.', graph)}<body class="home">
<header><img width="2500" height="357" src="${O}/wp-content/uploads/2024/02/tit-india-header-logo-001.jpg" alt="" srcset="${O}/wp-content/uploads/2024/02/tit-india-header-logo-001-1024x146.jpg 1024w" sizes="(max-width: 2500px) 100vw, 2500px" /></header>
<div class="edubin-slider"><div class="content-box"><h3 class="edubin-slider-subtitle anim-to-top" ></h3><h1 class="slider-title anim-to-right" >Empower Your <br><span>Engineering</span> Future</h1></div>
<div class="content-box"><h3 class="edubin-slider-subtitle anim-to-top" ></h3><h1 class="slider-title anim-to-right" >Boost Your <span>Career</span></h1></div></div>
${footer}`;
let o = seo(home, '/');
ok(o.includes('<title>Piping Engineering Course in Mumbai | Trinkets Institute</title>'), 'title from content/seo.json');
ok(/<meta name="description" content="Job-oriented piping engineering[^"]+"/.test(o) && /og:description" content="Job-oriented/.test(o), 'description + og:description from content/seo.json');
ok((o.match(/<h1\b/g) || []).length === 1 && /tit-home-h1[^>]*>Piping Engineering &amp; MEP Design Courses in Mumbai<\/h1>/.test(o), 'one H1 with the main topic');
ok((o.match(/<h2 class="slider-title/g) || []).length === 2 && !/<h3[^>]*><\/h3>/.test(o), 'slider slogans are H2, no empty headings');
let g = schemaOf(o);
ok(!g.some((n) => n['@type'] === 'Article') && !JSON.stringify(g).includes('honeylemon') && !JSON.stringify(g).includes('submit-spin'), 'no Article, honeylemon or spinner in home schema');
const org = g.find((n) => n['@id'] === `${O}/#organization`);
ok(org && org['@type'].includes('EducationalOrganization') && org.address.postalCode === '400080' && org.telephone && org.sameAs.length >= 4, 'organisation with address, phone and profiles');
ok(g.find((n) => n['@type'] === 'WebPage').primaryImageOfPage.url.endsWith('Caesar.webp'), 'page image is the real og:image');
ok(/alt="Trinkets Institute of Technology"/.test(o) && /fetchpriority="high"/.test(o) && /sizes="\(max-width: 1200px\) 86vw, 1040px"/.test(o), 'header logo: alt, fetchpriority, sizes');
ok(/<link rel="preload" as="image"[^>]+media="\(min-width: 768px\)"/.test(o), 'header logo preloaded on desktop');
ok(!o.includes('americanwebtech') && /<a href="https:\/\/mydigitalcrown\.in\/search-engine-optimisation\.html">SEO Company In Mumbai<\/a>/.test(o), 'footer: only MyDigitalCrown, followed on the home page');

console.log('\nCourse page');
const course = `${head('#1 Best E3D Piping Course in Noida | Learn from Industry Experts | Trinkets Institute', 'Piping design skills with our E3D Piping Course in Noida. Learn from industry experts with hands-on training and 100% job-oriented guidance.', [{ '@type': 'BreadcrumbList', itemListElement: [] }])}<body class="lp_course-template-default single single-lp_course">
<h1 class="entry-title">E3D Piping Course in Noida</h1><img src="${O}/wp-content/uploads/x.png">${footer}`;
o = seo(course, '/courses/e3d-piping-course-in-noida/');
ok(o.includes('<title>Best E3D Piping Course in Noida | Trinkets Institute</title>'), 'long title shortened to the keyword + brand');
g = schemaOf(o);
const c = g.find((n) => n['@type'] === 'Course');
ok(c && c.name === 'E3D Piping Course in Noida' && c.provider['@id'] === `${O}/#organization` && c.offers[0].category === 'Paid' && c.hasCourseInstance.length === 2, 'Course markup (name, provider, offers, instances)');
ok(g.some((n) => n['@id'] === `${O}/#organization`), 'provider organisation included');
ok(/<img src="[^"]+x\.png" alt="">/.test(o), 'alt="" added where missing');
ok(/mydigitalcrown[^>]+rel="nofollow"/.test(o) && !o.includes('americanwebtech'), 'footer credit nofollow on other pages');

console.log('\nArchives & posts');
o = seo(`${head('Courses - Page 3 of 472 - Trinkets Institute', 'Courses Archive - Page 3 of 472 - Trinkets Institute', [])}<body><h1>Courses</h1></body></html>`, '/courses/page/3/');
ok(/<title>All Engineering Courses – Page 3 \| Trinkets Institute<\/title>/.test(o) && /description" content="Browse every course[^"]+Page 3\."/.test(o), 'pagination: own title + description with page number');
o = seo(`${head('Software Courses - Trinkets Institute', null, [])}<body><h1>Category</h1></body></html>`, '/course-category/software-courses/page/2/');
ok(/<title>Software Courses – Page 2 \| Trinkets Institute<\/title>/.test(o) && /<meta name="description" content="Software Courses at Trinkets Institute[^"]+Page 2\."/.test(o), 'course category: missing description added, page in title');
o = seo(`${head('Post', 'A post about piping courses in Mumbai with enough words to be a real description.', graph)}<body><h1 class="entry-title">Post</h1><h1 class="page-title screen-reader-text">Post</h1><h1 class="wp-block-heading"></h1><h1 class="wp-block-heading">Section</h1></body></html>`, '/some-post/');
ok((o.match(/<h1\b/g) || []).length === 1 && o.includes('<h2 class="wp-block-heading">Section</h2>') && o.includes('<p class="page-title screen-reader-text">'), 'posts: one H1, sections H2, hidden duplicate <p>');
g = schemaOf(o);
ok(g.find((n) => n['@type'] === 'Article').author['@id'] === `${O}/#organization` && !g.some((n) => n['@type'] === 'Person'), 'author is the organisation, not a WordPress account');

console.log('\nLinks, widgets, sharing tags');
o = seo(`<!DOCTYPE html><html lang="en-US"><head><title>Blog - Trinkets Institute</title><meta property="og:locale" content="en_US" /></head><body>
<a class="ekit" href="${O}/courses/advance-pipe-stress-engineering/">Stress</a>
<section id="block-4" class="widget widget_block"><div><h2 class="wp-block-heading">Recent Comments</h2><div class="no-comments wp-block-latest-comments">No comments to show.</div></div></section>
<section id="block-5" class="widget widget_block"><div class="wp-block-group"><h2 class="wp-block-heading">Archives</h2><ul class="wp-block-archives-list wp-block-archives"><li><a href='${O}/2026/05/'>May 2026</a></li></ul></div></section>
<section id="block-6" class="widget widget_block"><h2>Categories</h2></section>
<h1>Courses</h1><img src="${O}/wp-content/uploads/2024/02/logo.png" alt="lyonde-logo"><img src="${O}/wp-content/uploads/2025/05/utilization-of-space.png" alt=""></body></html>`, '/courses/page/4/');
ok(o.includes(`href="${O}/courses/advance-pipe-stress-engineering-course-in-mumbai/"`), 'menu links to redirected URLs point at the final page');
ok(!o.includes('wp-block-archives') && !o.includes('No comments to show') && o.includes('block-6'), 'Archives and empty Recent Comments widgets removed, others kept');
ok(o.includes('<html lang="en-IN"') && o.includes('og:locale" content="en_IN"'), 'Indian English language and locale');
ok(/og:image" content="[^"]+tit-india-home-slider-01\.jpg"/.test(o) && /twitter:card" content="summary_large_image"/.test(o) && /twitter:image"/.test(o), 'default share image + twitter card added');
ok(o.includes('<h1>Courses – Page 4</h1>'), 'paginated H1 carries the page number');
ok(/alt="Lyonde logo" width="912" height="128"/.test(o), 'file-name alt made readable; size from data/image-sizes.json');
ok(o.includes('utilization-of-space-1.png" alt="" width="'), 'missing upload swapped for its existing -1 copy');

o = seo(`<html><head><title>About</title></head><body><div class="e-con"><div class="elementor-element elementor-widget elementor-widget-heading"><div class="elementor-widget-container"><h2>Our story</h2></div></div>
<div class="elementor-element elementor-hidden-desktop elementor-hidden-tablet elementor-hidden-mobile e-con"><h2>Meet our Teachers</h2><div class="elementor-element elementor-invisible elementor-widget elementor-widget-edubin-teacher-addons"><div class="elementor-widget-container"><div class="teacher"><a href="https://thepixelcurve.com/edubin/lp/team-single/"><img src="https://thepixelcurve.com/x.jpg"></a><h4>Damian Green</h4><span>Chairman</span></div></div></div></div></div><h1>About</h1></body></html>`, '/about-us/');
ok(!o.includes('thepixelcurve') && !o.includes('Damian Green') && !o.includes('Meet our Teachers') && o.includes('<h2>Our story</h2>') && o.includes('</div><h1>About</h1>'), 'hidden theme demo team removed, real content kept');

console.log('\nCourse city pages');
o = seo(`<!DOCTYPE html><html><head><title>Best CAESAR II Course in Hyderabad | 100% Placement Supports</title><meta property="og:title" content="Best CAESAR II Course in Hyderabad | 100% Jobs Supports" /></head><body class="single single-lp_course"><h1>CAESAR II Course in Hyderabad</h1><p>Pair it with the CEASAR II and CEASER II tools.</p><section class="tit-faq" id="faq"></section></body></html>`, '/courses/caesar-ii-course-in-hyderabad/');
ok(!/CEAS[AE]R/.test(o) && o.includes('the CAESAR II and CAESAR II tools'), 'CAESAR misspellings corrected');
ok(o.includes('| 100% Placement Support</title>') && o.includes('100% Job Support"'), '"Supports" grammar fixed in title and og:title');
const block = (o.match(/<section class="tit-course-cities">[\s\S]*?<\/section>/) || [''])[0];
ok(block && o.indexOf('tit-course-cities') < o.indexOf('class="tit-faq"'), 'other-cities block placed before the FAQ');
ok(block.includes(`href="${O}/courses/caesar-ii-course-in-mumbai/"`) && block.includes('/courses/caesar-ii-course-in-navi-mumbai/') && !block.includes('caesar-ii-course-in-pune/') && !block.includes('caesar-ii-course-in-hyderabad/'), 'links to the main course page and the kept cities only, not to itself');
const { faqsFor } = require('../data/faqs');
const f = faqsFor('/courses/staad-pro-course-in-hyderabad/', [{ q: 'What is the fee structure for the STAAD Pro course in Hyderabad?', a: '<p>The fee typically ranges between ₹15,000 to ₹40,000, depending on the institute.</p>' }, { q: 'What is STAAD Pro?', a: '<p>Structural design software.</p>' }]);
ok(f.length === 12 && f[0].q === 'What is STAAD Pro?' && !f.some((x) => /15,000/.test(x.a)), 'FAQ answers about other institutes replaced by TIT answers');

console.log('\nHelpers');
ok(shortTitle('Advanced Pipe Stress Engineering Course in Mumbai: Complete Career Guide (2026) - Trinkets Institute') === 'Advanced Pipe Stress Engineering Course in Mumbai | Trinkets Institute'.slice(0, 0) + 'Advanced Pipe Stress Engineering Course in Mumbai', 'very long title → keyword part');
ok(trimDescription('A'.repeat(120) + '. ' + 'B'.repeat(80)).endsWith('.'), 'long description ends at a sentence');
const png = Buffer.alloc(24); png.writeUInt32BE(0x89504e47, 0); png.writeUInt32BE(640, 16); png.writeUInt32BE(480, 20);
ok(JSON.stringify(fromBuffer(png)) === '{"width":640,"height":480}', 'image size from PNG header');
ok(JSON.stringify(fromBuffer(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"></svg>'.padEnd(30)))) === '{"width":120,"height":40}', 'image size from SVG viewBox');

console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll SEO checks passed ✔');
process.exitCode = failures ? 1 : 0;
