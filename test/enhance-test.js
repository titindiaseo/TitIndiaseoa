#!/usr/bin/env node
/** Tests the page enhancements (style hoisting, FAQ section, home SEO block) on titindia.com-style markup. */
const fs = require('fs');
const path = require('path');
const { enhance, hoistStyles } = require('../lib/enhance');

let failures = 0;
const ok = (c, l) => { console.log(`  ${c ? '✓' : '✗'} ${l}`); if (!c) failures++; };

const faqItem = (q, a) => `<div class="elementskit-single-faq elementor-repeater-item-x"><div class="elementskit-faq-header"><h2 class="elementskit-faq-title">${q}</h2></div><div class="elementskit-faq-body"><p>${a}</p></div></div>`;
const ORIGINAL_QS = [
  ['What is the Piping Engineering course about?', 'Original answer <strong>one</strong>.'],
  ['Who should enroll in the Piping Engineering course in Mumbai?', 'Original answer two.'],
  ['What are the career opportunities after completing the Piping Engineering course in Mumbai', 'Original answer three.'],
  ['What is the duration of the Piping Engineering course in Mumbai?', 'Original answer four.'],
  ['Do institutes in Mumbai provide certification for the Piping Engineering course?', 'Original answer five.'],
  ['What is the fee structure for the Piping Engineering course in Mumbai?', 'Original answer six.'],
];
const page = `<!DOCTYPE html><html><head><title>t</title><link rel="stylesheet" id="head-css" href="/a.css"></head>
<body class="lp_course-template-default single single-lp_course">
<header class="site-header">menu</header>
<div id="content"><div data-elementor-type="single-page" class="elementor elementor-location-single">
<div class="elementor-element e-flex e-con-boxed e-con e-parent" id="sec1"><div class="e-con-inner">
  <div class="elementor-element e-con-full e-con e-child col-left"><div class="elementor-widget elementor-widget-theme-post-content"><div data-elementor-type="wp-post" class="elementor elementor-16407">
    <div class="elementor-element e-con e-parent" id="inner1"><div class="elementor-widget elementor-widget-text-editor"><p>Industry-Focused Training</p></div></div>
    <div class="elementor-element e-con e-parent" id="inner2"><div class="elementor-element elementor-widget elementor-widget-elementskit-faq" data-widget_type="elementskit-faq.default"><div class="ekit-wid-con">${ORIGINAL_QS.map(([q, a]) => faqItem(q, a)).join('')}</div></div></div>
  </div></div></div>
  <div class="elementor-element e-con-full e-con e-child col-right">Download Curriculum</div>
</div></div>
<div class="elementor-element e-con e-parent" id="sec2">Next section</div>
</div></div>
<link rel='stylesheet' id='e-popup-css' href='/wp-content/plugins/elementor-pro/popup.min.css?ver=3' media='all' />
<style id="inline-body-css">.elementor-location-popup{display:none}</style>
<div data-elementor-type="popup" class="elementor elementor-22378 elementor-location-popup">Course Enquiry popup</div>
<script>var tpl = '<style>.not-moved{}</style>';</script>
<noscript><link rel="stylesheet" href="/noscript.css"></noscript>
<footer id="colophon" class="site-footer footer-v1">Footer</footer>
</body></html>`;

console.log('\nStylesheets moved into <head> (no popup flash)');
const h = hoistStyles(page);
const head = h.slice(0, h.indexOf('</head>'));
const body = h.slice(h.search(/<body[\s>]/));
ok(head.includes("id='e-popup-css'") && head.includes('id="inline-body-css"'), 'body stylesheet + inline style now in <head>');
ok(head.indexOf('head-css') < head.indexOf('e-popup-css'), 'original CSS order kept (head CSS first)');
ok(!/rel=['"]?stylesheet/.test(body.replace(/<noscript>[\s\S]*?<\/noscript>/, '')), 'no stylesheets left in <body>');
ok(body.includes("var tpl = '<style>.not-moved{}</style>'"), 'text inside <script> untouched');
ok(body.includes('<noscript><link rel="stylesheet" href="/noscript.css"></noscript>'), '<noscript> fallback untouched');
ok(body.includes('Course Enquiry popup') && body.includes('Footer'), 'page content intact');

console.log('\nFAQ section (course page)');
const url = '/courses/piping-engineering-course-in-mumbai/';
const out = enhance(page, url, 1);
const qs = [...out.matchAll(/<span class="tit-faq__text">([^<]+)<\/span>/g)].map((m) => m[1]);
ok(qs.length === 12, `12 questions (${qs.length})`);
const cols = out.split('class="tit-faq__col"').slice(1).map((c) => (c.match(/tit-faq__item/g) || []).length);
ok(cols.length === 2 && cols[0] === 6 && cols[1] === 6, `6 left + 6 right (${cols.join(' + ')})`);
ok(ORIGINAL_QS.every(([q], i) => qs[i] === q.replace(/&/g, '&amp;')), 'original 6 questions kept first, in order');
ok(out.includes('Original answer <strong>one</strong>.'), 'original answers keep their formatting');
ok(new Set(qs.map((q) => q.toLowerCase())).size === 12, 'no duplicate questions');
ok(!/duration|certificat|fee/i.test(qs.slice(6).join(' ')), 'added questions avoid topics already answered');
ok(!out.includes('elementskit-faq-title'), 'old FAQ widget removed');
const secEnd = out.indexOf('id="sec2"');
const faqAt = out.indexOf('<section class="tit-faq"');
ok(faqAt > out.indexOf('Download Curriculum') && faqAt < secEnd, 'FAQ placed full-width below both columns (after the sidebar)');
ok((out.match(/<details/g) || []).length === 12 && (out.match(/ open>/g) || []).length === 1, 'accordion: 12 items, first one open');
const ld = JSON.parse(out.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
ok(ld['@type'] === 'FAQPage' && ld.mainEntity.length === 12 && !/<[a-z]/.test(ld.mainEntity[0].acceptedAnswer.text), 'FAQPage schema with 12 plain-text answers');
ok(out.includes('/tit/enhance.css'), 'FAQ stylesheet linked');
console.log('    Added questions:'); qs.slice(6).forEach((q) => console.log(`      • ${q}`));

console.log('\nFAQ for a city page, a software course and a non-course page');
const strip = (p) => p.replace(/<div class="ekit-wid-con">[\s\S]*?<\/div><\/div><\/div>\n/, '<div class="ekit-wid-con"></div></div></div>\n');
let o = enhance(strip(page), '/courses/sp3d-piping-course-in-pune/', 2);
let q2 = [...o.matchAll(/<span class="tit-faq__text">([^<]+)<\/span>/g)].map((m) => m[1]);
ok(q2.length === 12 && q2.some((q) => /Pune/.test(q)) && o.includes('students from Pune'), 'city page: 12 questions mentioning the city');
ok(q2[0] === 'What is the SP3D Piping course in Pune about?', 'software course wording reads naturally');
o = enhance(strip(page), '/some-blog-post/', 3);
ok([...o.matchAll(/tit-faq__item/g)].length === 12, 'non-course page: 12 general institute questions');

const noFaq = page.replace(/<div class="elementor-element elementor-widget elementor-widget-elementskit-faq"[\s\S]*?<\/div><\/div><\/div>\n/, '</div>\n');
o = enhance(noFaq, '/courses/autocad-course-in-mumbai/', 7);
const at = o.indexOf('<section class="tit-faq"');
ok(at > o.indexOf('Download Curriculum') && at < o.indexOf('id="sec2"') && (o.match(/tit-faq__item/g) || []).length === 12, 'course page with no FAQ gets one (12, full width)');
ok(!enhance(noFaq.replace('single-lp_course', 'page-template'), '/about-us/', 8).includes('tit-faq'), 'normal pages without a FAQ are left alone');

console.log('\nCustom FAQs (content/faqs.json)');
const file = path.join(__dirname, '..', 'content', 'faqs.json');
const before = fs.readFileSync(file, 'utf8');
try {
  fs.writeFileSync(file, JSON.stringify({ [url]: Array.from({ length: 12 }, (_, i) => ({ q: `Custom question ${i + 1}?`, a: `Custom answer ${i + 1}` })) }));
  fs.utimesSync(file, new Date(), new Date(Date.now() + 5000));
  o = enhance(page, url, 4);
  ok(o.includes('Custom question 1?') && o.includes('Custom question 12?') && !o.includes('Original answer two'), 'custom FAQs replace automatic ones');
} finally { fs.writeFileSync(file, before); }

console.log('\nHome page SEO section');
const home = `<!DOCTYPE html><html><head></head><body><div id="page"><div id="content">Home</div><footer id="colophon" class="site-footer">Footer</footer></div></body></html>`;
o = enhance(home, '/', 5);
ok(o.indexOf('<section class="tit-seo"') > o.indexOf('Home') && o.indexOf('<section class="tit-seo"') < o.indexOf('<footer id="colophon"'), 'SEO content just above the footer');
ok(o.includes('Job-Oriented Engineering Design Courses in Mumbai') && o.includes('/tit/enhance.css'), 'content from content/home-seo.html, styled');
ok(!enhance(home, '/about-us/', 6).includes('tit-seo'), 'only on the home page');

console.log('\nLinks to removed theme demo pages');
const blog = `<!DOCTYPE html><html><head></head><body><div id="content">
<div class="edubin-post-one-single-grid post-1096 hentry"><h4><a href="{{ORIGIN}}/how-to-learn-faster-and-remember/">Demo post</a></h4></div>
<div class="edubin-post-one-single-grid post-77 hentry"><h4><a href="{{ORIGIN}}/mep-course-in-mumbai/">Real post</a></h4><a href="{{ORIGIN}}/tag/bba/">BBA</a></div>
<div class="edubin-row"><div class="edubin-col-lg-4"><div class="post-item-wrap"><a href="{{ORIGIN}}/learn-exactly-how-i-improved-education/">Related demo</a></div></div></div>
<ul><li class="cat-item cat-item-1"><a href="{{ORIGIN}}/category/uncategorized/">Uncategorized</a></li><li class="cat-item cat-item-16"><a href="{{ORIGIN}}/category/photography/">Photography</a></li></ul>
<div class="tagcloud"><a href="{{ORIGIN}}/tag/wordpress/">WordPress</a><a href="{{ORIGIN}}/tag/piping-engineering-course/">Piping</a></div>
</div><footer id="colophon">Footer</footer></body></html>`;
o = enhance(blog, '/blog/', 7);
ok(!/Demo post|Related demo|Photography|WordPress|BBA/.test(o), 'demo post cards, demo categories and demo tags removed');
ok(o.includes('Real post') && o.includes('Uncategorized') && o.includes('>Piping<'), 'real posts, categories and tags kept');

console.log('\nConsolidated course pages');
const article = enhance(`<!DOCTYPE html><html><head><title>Course in Thane</title></head><body class="single single-lp_course"><div class="post-29726 lp_course type-lp_course hentry"><h1>Advance Pipe Stress Engineering Course in Thane</h1><p>See also the <a href="{{ORIGIN}}/courses/staad-pro-course-in-hyderabad/">STAAD Pro course</a>.</p></div></body></html>`, '/courses/advance-pipe-stress-engineering-course-in-thane/', 3);
ok(article.includes('<h1>Advance Pipe Stress Engineering Course in Thane</h1>') && article.includes('href="{{ORIGIN}}/courses/staad-pro-course-in-mumbai/"'), 'a page linking to a consolidated city page keeps its content; the link points at the main course page');

console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll enhancement checks passed ✔');
process.exit(failures ? 1 : 0);
