#!/usr/bin/env node
/**
 * Tests `npm run mirror` + serving + form handling against a small fake
 * WordPress site that uses the same markup as titindia.com
 * (Elementor/Edubin pages, WPForms with payment-select course dropdown,
 * escaped JSON asset paths, CSS url() fonts, paginated course grid).
 *   node test/mirror-test.js
 */
const os = require('os');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { execFile } = require('child_process');

const SRC_PORT = 4100;
const SRC = `http://localhost:${SRC_PORT}`;
const MIRROR = fs.mkdtempSync(path.join(os.tmpdir(), 'tit-mirror-'));
let failures = 0;
const ok = (c, l) => { console.log(`  ${c ? '✓' : '✗'} ${l}`); if (!c) failures++; };

const head = (title) => `<!DOCTYPE html><html><head><title>${title}</title>
<link rel="canonical" href="${SRC}/x/"><link rel="sitemap" type="application/xml" href="${SRC}/sitemap_index.xml">
<link rel="stylesheet" href="${SRC}/wp-content/cache/wpfc-minified/a.css?ver=6.5">
<script>var wpforms_settings = {"ajaxurl":"http:\\/\\/localhost:${SRC_PORT}\\/wp-admin\\/admin-ajax.php","hero":"http:\\/\\/localhost:${SRC_PORT}\\/wp-content\\/uploads\\/2025\\/05\\/esc.jpg"};</script>
<script src="/wp-content/plugins/wpforms/wpforms.min.js?ver=1.9"></script>
</head><body><header class="site-header"><img src="${SRC}/wp-content/uploads/2024/02/logo.png" alt="logo">
<nav><a href="${SRC}/">Home</a><a href="/about-us/">About Us</a><a href="${SRC}/courses/">Courses</a><a href="https://facebook.com/x">FB</a><a href="/?s=x">Search</a><a href="${SRC}/wp-login.php?action=lostpassword">Lost</a></nav></header>`;
const foot = `<footer><img srcset="${SRC}/wp-content/uploads/a-300.jpg 300w, ${SRC}/wp-content/uploads/a-600.jpg 600w" src="${SRC}/wp-content/uploads/a.jpg"></footer>
<form class="edubin-login-form-container" action="${SRC}/wp-login.php" method="post"><input name="log"><input name="pwd" type="password"><input name="rememberme" type="checkbox"></form>
</body></html>`;
const enquiry = `<div class="wpforms-container"><form id="wpforms-form-21992" class="wpforms-validate wpforms-form wpforms-ajax-form" data-formid="21992" method="post" action="/">
<div id="wpforms-21992-field_3-container" class="wpforms-field wpforms-field-text" style="position: absolute !important; overflow: hidden !important;"><label class="wpforms-field-label">Dropdown</label><input name="wpforms[fields][3]"></div>
<div id="wpforms-21992-field_1-container" class="wpforms-field wpforms-field-name"><label class="wpforms-field-label">Name <span class="wpforms-required-label">*</span></label><input name="wpforms[fields][1]"></div>
<div id="wpforms-21992-field_4-container" class="wpforms-field wpforms-field-phone"><label class="wpforms-field-label">Phone *</label><input name="wpforms[fields][4]"></div>
<div id="wpforms-21992-field_2-container" class="wpforms-field wpforms-field-email"><label class="wpforms-field-label">Email *</label><input name="wpforms[fields][2]"></div>
<div id="wpforms-21992-field_6-container" class="wpforms-field wpforms-field-payment-select wpforms-field-select"><label class="wpforms-field-label">Dropdown Items</label><select name="wpforms[fields][6]"><option value="">Select a Course Category</option><option value="1">Piping Engineering</option><option value="2">Advance Pipe Stress Engineering</option></select></div>
<input type="hidden" name="wpforms[id]" value="21992"><button type="submit" name="wpforms[submit]">Submit</button></form></div>`;
const card = (slug, t) => `<div class="edubin-course-style-1 edubin-col-lg-4"><div class="course"><h3 class="course-title"><a href="${SRC}/courses/${slug}/">${t}</a></h3><img src="${SRC}/wp-content/uploads/${slug}.jpg"></div></div>`;

const PAGES = {
  '/': head('Home') + '<main><h1>Empower Your Engineering Future</h1>' + enquiry + '<a href="/blog/page/2/">Older posts</a></main>' + foot,
  '/about-us/': head('About') + '<main><h1>About Trinkets</h1></main>' + foot,
  '/contact/': head('Contact') + '<main><form class="wpforms-form" data-formid="19413"><div id="wpforms-19413-field_1-container" class="wpforms-field wpforms-field-name"><label class="wpforms-field-label">Full Name</label></div></form></main>' + foot,
  '/courses/': head('Courses') + `<main><form class="edubin-archive-course-search-form" action="${SRC}/courses/"><input name="search_query"></form><div class="edubin-lms-courses-grid edubin-row edubin-course-archive">${card('staad-pro-course-in-hyderabad', 'STAAD Pro Course in Hyderabad')}${card('piping-engineering-course-in-mumbai', 'Piping Engineering Course in Mumbai')}</div><nav class="navigation pagination"><a class="page-numbers" href="${SRC}/courses/page/2/">2</a></nav></main>` + foot,
  '/courses/page/2/': head('Courses 2') + `<main><div class="edubin-lms-courses-grid edubin-row edubin-course-archive">${card('hvac-engineering-course-in-thane', 'HVAC Engineering Course in Thane')}</div></main>` + foot,
  '/courses/piping-engineering-course-in-mumbai/': head('#1 Piping Engineering Course in Mumbai') + '<main><h1>Piping Engineering Course in Mumbai</h1></main>' + foot,
  '/courses/staad-pro-course-in-hyderabad/': head('STAAD') + '<main>STAAD</main>' + foot,
  '/courses/hvac-engineering-course-in-thane/': head('HVAC') + '<main>HVAC</main>' + foot,
  '/blog/page/2/': head('Blog 2') + '<main>Older</main>' + foot,
  '/home-university-learnpress/': head('Theme demo') + '<main>Demo page</main>' + foot,
};
const FILES = {
  '/wp-content/cache/wpfc-minified/a.css': '@import "b.css"; @font-face{src:url(../../themes/edubin/fonts/f.woff2) format("woff2")} .hero{background:url("http://localhost:4100/wp-content/uploads/hero.jpg")}',
  '/wp-content/cache/wpfc-minified/b.css': '.x{background:url(/wp-content/uploads/bg.png)}',
  '/wp-content/plugins/wpforms/wpforms.min.js': 'var u="http://localhost:4100/wp-content/plugins/wpforms/chunk.js";',
  '/wp-content/plugins/wpforms/chunk.js': '/* chunk */',
  '/wp-content/plugins/elementor/lazy-chunk.js': '/* only loaded at runtime */',
  '/wp-content/themes/edubin/fonts/f.woff2': 'FONT',
};
['/wp-content/uploads/2024/02/logo.png', '/wp-content/uploads/2025/05/esc.jpg', '/wp-content/uploads/a.jpg', '/wp-content/uploads/a-300.jpg', '/wp-content/uploads/a-600.jpg', '/wp-content/uploads/hero.jpg', '/wp-content/uploads/bg.png', '/wp-content/uploads/staad-pro-course-in-hyderabad.jpg', '/wp-content/uploads/piping-engineering-course-in-mumbai.jpg', '/wp-content/uploads/hvac-engineering-course-in-thane.jpg'].forEach((f) => { FILES[f] = 'IMG'; });
const sitemapIndex = `<?xml version="1.0"?><?xml-stylesheet type="text/xsl" href="//localhost:${SRC_PORT}/main-sitemap.xsl"?><sitemapindex><sitemap><loc>${SRC}/page-sitemap.xml</loc></sitemap></sitemapindex>`;
const pageSitemap = `<?xml version="1.0"?><urlset>${['/', '/about-us/', '/contact/', '/courses/', '/courses/piping-engineering-course-in-mumbai/', '/home-university-learnpress/', '/cart/', '/my-account/', '/reset-password/'].map((u) => `<url><loc>${SRC}${u}</loc></url>`).join('')}</urlset>`;

const fake = http.createServer((req, res) => {
  const p = req.url.split('?')[0];
  if (process.env.BLOCK_SITEMAPS && (/\.xml$/.test(p) || p === '/robots.txt')) { res.writeHead(403); return res.end('Forbidden'); }
  if (p === '/sitemap.xml') { res.writeHead(301, { location: '/sitemap_index.xml' }); return res.end(); }
  if (p === '/sitemap_index.xml') { res.writeHead(200, { 'content-type': 'application/xml' }); return res.end(sitemapIndex); }
  if (p === '/page-sitemap.xml') { res.writeHead(200, { 'content-type': 'application/xml' }); return res.end(pageSitemap); }
  if (p === '/main-sitemap.xsl') { res.writeHead(200, { 'content-type': 'text/xsl' }); return res.end('<xsl/>'); }
  if (p === '/robots.txt') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end(`User-agent: *\nSitemap: ${SRC}/sitemap_index.xml\n`); }
  if (p.startsWith('/wp-json/wp/v2/')) {
    const type = p.split('/')[4];
    const rows = type === 'pages' ? ['/home-university-learnpress/', '/about-us/'].map((u) => ({ link: SRC + u })) : type === 'lp_course' ? [{ link: `${SRC}/courses/staad-pro-course-in-hyderabad/` }] : [];
    res.writeHead(200, { 'content-type': 'application/json', 'x-wp-totalpages': '1' }); return res.end(JSON.stringify(rows));
  }
  if (PAGES[p]) { res.writeHead(200, { 'content-type': 'text/html; charset=UTF-8' }); return res.end(PAGES[p]); }
  if (FILES[p]) { res.writeHead(200); return res.end(FILES[p]); }
  res.writeHead(404, { 'content-type': 'text/html' }); res.end(head('Page not found') + '<main><h1>Oops! Page not found</h1></main>' + foot);
});

(async () => {
  await new Promise((r) => fake.listen(SRC_PORT, r));

  console.log('\nMirror');
  const out = await new Promise((resolve, reject) => execFile(process.execPath, [path.join(__dirname, '..', 'scripts', 'mirror.js')], { env: { ...process.env, SOURCE_URL: SRC, MIRROR_DIR: MIRROR }, encoding: 'utf8' }, (e, so, se) => (e ? reject(new Error(se || e.message)) : resolve(so))));
  console.log(out.split('\n').filter((l) => /Done|failed|sitemap file|Could not|   - /.test(l)).map((l) => `    ${l}`).join('\n'));
  const exists = (f) => fs.existsSync(path.join(MIRROR, f));
  ok(exists('pages/index.html.gz') && exists('pages/about-us/index.html.gz') && exists('pages/courses/page/2/index.html.gz'), 'pages saved (incl. ones only found by following links)');
  ok(exists('pages/blog/page/2/index.html.gz'), 'link-only page /blog/page/2/ saved');
  ok(exists('pages/home-university-learnpress/index.html.gz'), 'theme demo page from sitemap saved as-is');
  ok(exists('pages/__404/index.html.gz'), 'WordPress 404 page saved');
  ok(exists('public/wp-content/cache/wpfc-minified/a.css') && exists('public/wp-content/cache/wpfc-minified/b.css'), 'CSS + @import saved');
  ok(exists('public/wp-content/themes/edubin/fonts/f.woff2'), 'font from relative CSS url() saved');
  ok(exists('public/wp-content/uploads/hero.jpg') && exists('public/wp-content/uploads/bg.png'), 'CSS background images saved');
  ok(exists('public/wp-content/uploads/2025/05/esc.jpg'), 'image from escaped JSON path saved');
  ok(exists('public/wp-content/uploads/a-300.jpg') && exists('public/wp-content/uploads/a-600.jpg'), 'srcset images saved');
  ok(exists('public/wp-content/plugins/wpforms/chunk.js'), 'file referenced inside JS saved');
  if (!process.env.BLOCK_SITEMAPS) ok(exists('public/main-sitemap.xsl') && exists('files/sitemap_index.xml.gz') && exists('files/robots.txt.gz'), 'sitemaps, XSL and robots.txt saved');
  const forms = JSON.parse(fs.readFileSync(path.join(MIRROR, 'forms.json'), 'utf8'));
  ok(forms['21992'] && forms['21992'].fields['6'].choices['1'] === 'Piping Engineering', 'forms.json has course dropdown choices');
  ok(forms['21992'].fields['3'].hidden === true, 'hidden anti-spam field detected');
  const cards = JSON.parse(fs.readFileSync(path.join(MIRROR, 'course-cards.json'), 'utf8'));
  ok(cards.length === 3, `course cards from all /courses/ pages (${cards.length})`);
  if (!process.env.BLOCK_SITEMAPS) ok(JSON.parse(fs.readFileSync(path.join(MIRROR, 'redirects.json'), 'utf8'))['/sitemap.xml'] === '/sitemap_index.xml', 'redirect /sitemap.xml → /sitemap_index.xml recorded');

  if (process.env.BLOCK_SITEMAPS) {
    process.env.MIRROR_DIR = MIRROR; process.env.STORAGE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tit-store-'));
    const app = require('../server'); const server = app.listen(0); const base = `http://localhost:${server.address().port}`;
    let r = await fetch(base + '/sitemap.xml', { redirect: 'manual' }); ok(r.status === 301 && r.headers.get('location') === '/sitemap_index.xml', '[blocked] /sitemap.xml → /sitemap_index.xml');
    r = await fetch(base + '/sitemap_index.xml'); let x = await r.text();
    ok(r.status === 200 && x.includes(`${base}/page-sitemap.xml`) && x.includes(`${base}/lp_course-sitemap.xml`), '[blocked] sitemap index built from copied pages');
    ok(!x.includes('Forbidden') && !x.includes(`localhost:${SRC_PORT}`), '[blocked] no raw/forbidden copy served');
    r = await fetch(base + '/lp_course-sitemap.xml'); x = await r.text();
    ok(x.includes(`${base}/courses/piping-engineering-course-in-mumbai/`) && x.includes(`${base}/courses/hvac-engineering-course-in-thane/`), '[blocked] course sitemap lists course pages');
    r = await fetch(base + '/page-sitemap.xml'); x = await r.text();
    ok(x.includes(`<loc>${base}/</loc>`) && x.includes(`${base}/about-us/`) && !x.includes('__404') && !x.includes('/courses/page/2/'), '[blocked] page sitemap lists pages (no 404 / pagination)');
    r = await fetch(base + '/robots.txt'); ok((await r.text()).includes(`Sitemap: ${base}/sitemap_index.xml`), '[blocked] robots.txt points to sitemap');
    server.close(); fake.close();
    process.exit(failures ? 1 : 0);
  }

  console.log('\nServing');
  process.env.MIRROR_DIR = MIRROR;
  process.env.STORAGE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tit-store-'));
  process.env.IMAGE_FALLBACK_ORIGIN = SRC;
  process.env.FORM_RATE_LIMIT = '1000';
  process.env.SMTP_HOST = '';
  const app = require('../server');
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  const get = (p, o = {}) => fetch(base + p, { redirect: 'manual', ...o });

  let r = await get('/'); let html = await r.text();
  ok(r.status === 200 && html.includes('Empower Your Engineering Future'), 'home page is the copied HTML');
  ok(!html.includes(`localhost:${SRC_PORT}`) && html.includes(`${base}/wp-content/cache/wpfc-minified/a.css`), 'old domain replaced by this server');
  ok(html.includes(`http:\\/\\/localhost:${server.address().port}\\/wp-admin\\/admin-ajax.php`), 'escaped JSON URLs rewritten (WPForms ajaxurl points here)');
  ok(html.includes(`rel="canonical" href="${base}/x/"`), 'canonical stays absolute');
  r = await get('/courses/piping-engineering-course-in-mumbai/'); ok(r.status === 200 && (await r.text()).includes('Piping Engineering Course in Mumbai'), 'course page served');
  r = await get('/about-us'); ok(r.status === 301 && r.headers.get('location') === '/about-us/', 'missing slash → 301');
  r = await get('/home-university-learnpress/'); ok(r.status === 301 && r.headers.get('location') === '/', 'theme demo page → 301 home, even when copied');
  r = await get('/lp-course-grid-01/page/3/'); ok(r.status === 301 && r.headers.get('location') === '/courses/', 'demo course grid (paginated) → 301 /courses/');
  r = await get('/wp-content/themes/edubin/fonts/f.woff2'); ok(r.status === 200 && (await r.text()) === 'FONT', 'assets served');
  r = await get('/wp-content/cache/wpfc-minified/a.css?ver=6.5'); ok(r.status === 200 && (await r.text()).includes('url("/wp-content/uploads/hero.jpg")'), 'CSS served, old domain removed inside CSS');
  r = await get('/wp-content/plugins/elementor/lazy-chunk.js'); ok(r.status === 200 && fs.existsSync(path.join(MIRROR, 'public/wp-content/plugins/elementor/lazy-chunk.js')), 'missing asset fetched from old site once and kept');
  r = await get('/sitemap.xml'); ok(r.status === 301 && r.headers.get('location') === '/sitemap_index.xml', '/sitemap.xml redirects like WordPress');
  r = await get('/wp-sitemap.xml'); ok(r.status === 301 && r.headers.get('location') === '/sitemap_index.xml', '/wp-sitemap.xml redirects like WordPress');
  r = await get('/main-sitemap.xsl'); ok(r.status === 200 && (r.headers.get('content-type') || '').startsWith('text/xsl'), 'sitemap stylesheet served (formatted view in browser)');
  r = await get('/page-sitemap.xml'); html = await r.text(); ok(r.status === 200 && html.includes(`${base}/courses/`), 'child sitemap served with this domain');
  ok(!html.includes('home-university-learnpress') && html.includes(`${base}/about-us/`), 'theme demo pages left out of the sitemap');
  ok(!html.includes('/cart/') && !html.includes('/my-account/') && !html.includes('/reset-password/'), 'shop and account pages left out of the sitemap');
  r = await get('/sitemap_index.xml'); html = await r.text(); ok(r.status === 200 && html.includes(`${base}/page-sitemap.xml`), 'sitemap index served with this domain');
  ok(!html.includes('category-sitemap.xml'), 'category sitemap left out of the index');
  r = await get('/category-sitemap.xml'); ok(r.status === 410, '/category-sitemap.xml → 410 Gone');
  r = await get('/robots.txt'); ok((await r.text()).includes(`Sitemap: ${base}/sitemap_index.xml`), 'robots.txt served');
  ok(!fs.existsSync(path.join(MIRROR, 'public', 'sitemap_index.xml')), 'sitemap not saved as a raw file');
  r = await get('/sitemap_index.xml'); html = await r.text(); ok(!html.includes(`localhost:${SRC_PORT}`) && html.includes('xml-stylesheet') && html.includes(`${base}/page-sitemap.xml`), 'sitemap index: original layout, links to this server');
  r = await get('/no-such-page/'); html = await r.text(); ok(r.status === 404 && html.includes('Oops! Page not found'), 'WordPress 404 page used');
  r = await get('/admin/'); ok(r.status === 302, 'app pages (admin) still handled by the app');
  r = await get('/courses/staad-pro-course-in-hyderabad/'); ok(r.status === 301 && r.headers.get('location') === '/courses/staad-pro-course-in-mumbai/', 'consolidated city page → 301 main course page');
  r = await get('/courses/page/2/'); ok(r.status === 301 && r.headers.get('location') === '/courses/', 'course list page past the new last page → 301 /courses/');
  r = await get('/courses/'); html = await r.text(); ok(html.includes('HVAC Engineering Course in Thane') && !html.includes('STAAD Pro Course in Hyderabad') && !html.includes('page-numbers'), 'course list rebuilt from the pages that stay');
  r = await get('/cart/'); ok(r.status === 301 && r.headers.get('location') === '/', 'old shop page /cart/ → 301 home');
  r = await get('/login/'); ok((r.headers.get('x-robots-tag') || '').includes('noindex'), 'sign-in page has noindex');
  r = await get('/llms.txt'); html = await r.text(); ok(r.status === 200 && html.startsWith('# Trinkets Institute of Technology') && html.includes('ISO 9001:2015') && !html.includes('Lorem ipsum'), '/llms.txt built from site data');

  console.log('\nCourse search');
  r = await get('/courses/?search_query=piping&tpc_lp_course_filter=all'); html = await r.text();
  ok(html.includes('Piping Engineering Course in Mumbai') && !html.includes('STAAD Pro Course in Hyderabad'), 'search filters course cards');
  ok(!html.includes('page-numbers') && html.includes('value="piping"'), 'pagination removed, search box keeps query');
  r = await get('/courses/?search_query=hvac'); ok((await r.text()).includes('HVAC Engineering Course in Thane'), 'search finds cards from page 2');
  r = await get('/courses/?search_query=zzz'); ok((await r.text()).includes('No courses found'), 'no-results message');

  console.log('\nWPForms (same request the real WPForms script sends)');
  const submit = (fields, extra = {}, origin = base) => {
    const fd = new FormData();
    fd.append('action', 'wpforms_submit');
    fd.append('wpforms[id]', extra.id || '21992');
    for (const [k, v] of Object.entries(fields)) fd.append(`wpforms[fields][${k}]`, v);
    fd.append('page_url', `${base}${extra.page || '/'}`);
    fd.append('page_title', extra.title || 'Home');
    return fetch(`${base}/wp-admin/admin-ajax.php`, { method: 'POST', body: fd, headers: { origin } });
  };
  r = await submit({ 1: 'Priya Sharma', 4: '+919876543210', 2: 'priya@example.com', 6: '1' }); let j = await r.json();
  ok(j.success === true && /wpforms-confirmation-container-full/.test(j.data.confirmation), 'valid enquiry → WPForms confirmation HTML');
  const store = require('../lib/store');
  const enq = store.all('enquiries').find((e) => e.email === 'priya@example.com');
  ok(enq && enq.course === 'Piping Engineering' && enq.phone === '+919876543210' && enq.name === 'Priya Sharma', 'saved with course name (not the dropdown number)');
  r = await submit({ 1: '', 4: '12', 2: 'bad', 6: '' }); j = await r.json();
  ok(j.success === false && j.data.errors.field['1'] && j.data.errors.field['2'] && j.data.errors.field['4'] && j.data.errors.field['6'], 'invalid → per-field errors in WPForms format');
  r = await submit({ 3: 'i am a bot', 1: 'Bot', 4: '9876543210', 2: 'bot@example.com', 6: '2' }); j = await r.json();
  ok(j.success && store.all('enquiries').find((e) => e.email === 'bot@example.com').spam === true, 'hidden anti-spam field filled → stored as spam, no email');
  r = await submit({ 1: 'Ravi', 3: 'ravi@example.com', 4: '9811122233', 7: 'Piping Engineering Course in Mumbai' }, { id: '24628', page: '/courses/piping-engineering-course-in-mumbai/' }); j = await r.json();
  ok(j.success && j.data.confirmation.includes('/courses/piping-engineering-course-in-mumbai/curriculum/'), 'Download Curriculum → confirmation with curriculum link');
  ok(store.all('curriculum_requests').some((c) => c.course === 'Piping Engineering Course in Mumbai'), 'curriculum request saved with course');
  const fd = new FormData(); fd.append('action', 'wpforms_submit'); fd.append('wpforms[id]', '19413');
  fd.append('wpforms[fields][1][first]', 'Asha'); fd.append('wpforms[fields][1][last]', 'Rao'); fd.append('wpforms[fields][3]', 'asha@example.com'); fd.append('wpforms[fields][4]', '+91 98200 12345'); fd.append('wpforms[fields][6]', 'Batch timings?');
  r = await fetch(`${base}/wp-admin/admin-ajax.php`, { method: 'POST', body: fd, headers: { origin: base } }); j = await r.json();
  ok(j.success && store.all('contacts').some((c) => c.first_name === 'Asha' && c.last_name === 'Rao' && c.message === 'Batch timings?'), 'Contact form (first/last name) saved');
  r = await submit({ 1: 'X', 4: '9876543210', 2: 'x@example.com', 6: '1' }, {}, 'https://evil.example'); ok(r.status === 403, 'cross-site post rejected');
  const t = new FormData(); t.append('action', 'wpforms_get_token'); r = await fetch(`${base}/wp-admin/admin-ajax.php`, { method: 'POST', body: t, headers: { origin: base } });
  ok((await r.json()).success === true, 'other admin-ajax actions answered');

  console.log('\nSign in / Sign up popups (/wp-login.php)');
  const form = (o) => ({ method: 'POST', redirect: 'manual', headers: { origin: base, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o) });
  r = await fetch(`${base}/wp-login.php`, form({ user_login: 'student9', user_email: 's9@example.com', user_pass: 'secret12' }));
  ok(r.status === 303 && r.headers.get('location') === '/my-account/', 'sign up from popup');
  r = await fetch(`${base}/wp-login.php`, form({ log: 's9@example.com', pwd: 'secret12', rememberme: 'forever', redirect_to: `${base}/courses/` }));
  const cookie = (r.headers.getSetCookie() || []).map((c) => c.split(';')[0]).join('; ');
  ok(r.status === 303 && r.headers.get('location') === '/courses/', 'sign in from popup, back to page');
  r = await get('/my-account/', { headers: { cookie } }); ok(r.status === 200, 'signed in session works');
  r = await fetch(`${base}/wp-login.php`, form({ log: 's9@example.com', pwd: 'nope' })); ok(r.headers.get('location') === '/login/', 'wrong password → sign-in page');
  r = await get('/wp-login.php?action=lostpassword'); ok(r.headers.get('location') === '/lost-password/', 'lost password link works');

  server.close(); fake.close();
  if (!process.env.BLOCK_SITEMAPS) {
    console.log('\n— Second run: WordPress host refuses sitemap downloads —');
    const child = await new Promise((resolve) => execFile(process.execPath, [__filename], { env: { ...process.env, BLOCK_SITEMAPS: '1', MIRROR_DIR: '' } }, (e, so) => resolve({ code: e ? e.code || 1 : 0, out: so })));
    console.log(child.out.split('\n').filter((l) => /✓|✗|could not|sitemap file/i.test(l)).join('\n'));
    if (child.code) failures++;
  }
  console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll mirror checks passed ✔');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
