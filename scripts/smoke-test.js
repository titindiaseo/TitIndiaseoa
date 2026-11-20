#!/usr/bin/env node
/**
 * End-to-end check: boots the app on a temporary port with a temporary
 * storage folder, crawls every URL in the sitemaps, follows every internal
 * link it finds, and submits every form (valid + invalid).
 *   npm test
 */
const os = require('os');
const fs = require('fs');
const path = require('path');

process.env.STORAGE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tit-test-'));
process.env.ADMIN_EMAIL = 'admin@test.local';
process.env.ADMIN_PASSWORD = 'admin-pass-123';
process.env.FORM_RATE_LIMIT = '1000';
process.env.SMTP_HOST = '';

const app = require('../server');
const { ensureAdmin } = require('../routes/auth');

let failures = 0;
const ok = (cond, label) => { if (cond) { console.log(`  ✓ ${label}`); } else { failures++; console.log(`  ✗ ${label}`); } };

class Client {
  constructor(base) { this.base = base; this.cookies = {}; }
  cookieHeader() { return Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join('; '); }
  store(res) {
    const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    set.forEach((c) => { const [kv] = c.split(';'); const i = kv.indexOf('='); const k = kv.slice(0, i); const v = kv.slice(i + 1); if (v) this.cookies[k] = v; else delete this.cookies[k]; });
  }
  async get(p, opts = {}) {
    const res = await fetch(this.base + p, { redirect: opts.redirect || 'manual', headers: { cookie: this.cookieHeader() } });
    this.store(res); return res;
  }
  async csrf() {
    const html = await (await this.get('/contact/')).text();
    return html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
  }
  async post(p, data, { json = true } = {}) {
    const token = await this.csrf();
    const body = new URLSearchParams({ _csrf: token, ...data });
    const res = await fetch(this.base + p, {
      method: 'POST', redirect: 'manual', body,
      headers: { cookie: this.cookieHeader(), 'content-type': 'application/x-www-form-urlencoded', ...(json ? { accept: 'application/json', 'x-requested-with': 'XMLHttpRequest' } : {}) },
    });
    this.store(res); return res;
  }
}

(async () => {
  await ensureAdmin();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const c = new Client(base);

  console.log('\nSitemaps');
  const index = await (await c.get('/sitemap.xml')).text();
  const maps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  ok(maps.length === 6, `sitemap index lists ${maps.length} sitemaps`);
  const urls = new Set();
  for (const m of maps) {
    const r = await c.get(m);
    ok(r.status === 200 && (r.headers.get('content-type') || '').includes('xml'), `${m} → ${r.status}`);
    [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].forEach((x) => urls.add(new URL(x[1]).pathname));
  }
  console.log(`  ${urls.size} URLs in sitemaps`);

  console.log('\nCrawl (sitemap URLs + every internal link found)');
  const seen = new Set(); const queue = [...urls, '/robots.txt', '/sitemap/', '/login/', '/register/', '/lost-password/', '/blog/page/2/', '/blog/page/3/', '/category/uncategorized/', '/author/seomanager/', '/course-category/software-courses/', '/courses/?s=sp3d', '/courses/?category=software'];
  const bad = [];
  while (queue.length) {
    const u = queue.shift();
    if (seen.has(u)) continue; seen.add(u);
    const r = await c.get(u);
    if (r.status !== 200) { bad.push(`${u} → ${r.status} ${r.headers.get('location') || ''}`); continue; }
    if (!(r.headers.get('content-type') || '').includes('html')) continue;
    const html = await r.text();
    if (/<%|undefined<\/|NaN/.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) bad.push(`${u} → suspicious template output`);
    for (const m of html.matchAll(/href="(\/[^"#]*)"/g)) {
      const link = m[1];
      if (link.startsWith('/wp-content/') || link.startsWith('/logout') || link.startsWith('/admin') || link.startsWith('/my-account') || link.includes('/curriculum/')) continue;
      if (/\.(css|js|png|jpe?g|svg|webp|gif)$/.test(link)) continue;
      if (!seen.has(link)) queue.push(link);
    }
  }
  ok(bad.length === 0, `${seen.size} pages crawled, ${bad.length} problems`);
  bad.slice(0, 20).forEach((b) => console.log(`     ${b}`));

  console.log('\nRedirects & 404');
  ok((await c.get('/about-us')).status === 301, '/about-us → 301 to trailing slash');
  ok((await c.get('/contact-us/')).headers.get('location') === '/contact/', '/contact-us/ → /contact/');
  ok((await c.get('/wp-login.php?action=lostpassword')).headers.get('location') === '/lost-password/', '/wp-login.php?action=lostpassword → /lost-password/');
  ok((await c.get('/home-university-learnpress/')).status === 301, 'theme demo page → home');
  ok((await c.get('/this-does-not-exist/')).status === 404, 'unknown page → 404');
  ok((await c.get('/courses/not-a-course/')).status === 404, 'unknown course → 404');

  console.log('\nCourse enquiry form');
  let r = await c.post('/api/enquiry', { name: 'Test Student', phone: '9876543210', email: 'student@example.com', course: 'Piping Engineering', _back: '/' });
  let j = await r.json(); ok(r.status === 200 && j.ok, `valid enquiry accepted (“${j.message}”)`);
  r = await c.post('/api/enquiry', { name: '', phone: '123', email: 'bad', course: 'Hacking' });
  j = await r.json(); ok(r.status === 422 && j.errors.name && j.errors.phone && j.errors.email && j.errors.course, 'invalid enquiry rejected with field errors');
  r = await c.post('/api/enquiry', { name: 'Bot', phone: '9876543210', email: 'b@b.co', course: 'AutoCAD', website: 'spam.com' });
  ok(r.status === 200, 'honeypot silently accepted');
  r = await fetch(`${base}/api/enquiry`, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: 'name=x' });
  ok(r.status === 403, 'missing CSRF token → 403');
  r = await c.post('/api/enquiry', { name: 'No JS User', phone: '+91 98765 43210', email: 'nojs@example.com', course: 'HVAC Engineering', _back: '/our-courses/' }, { json: false });
  ok(r.status === 303 && r.headers.get('location') === '/our-courses/', 'works without JavaScript (303 back to page)');
  const flashPage = await (await c.get('/our-courses/')).text();
  ok(flashPage.includes('Your enquiry has been submitted'), 'success message shown after non-JS submit');

  console.log('\nContact form');
  r = await c.post('/api/contact', { first_name: 'Asha', last_name: 'Rao', email: 'asha@example.com', mobile: '9820012345', message: 'Batch timings for MEP?' });
  j = await r.json(); ok(j.ok, 'valid contact message accepted');
  r = await c.post('/api/contact', { first_name: 'Asha', last_name: '', email: 'x', mobile: '' });
  j = await r.json(); ok(!j.ok && j.errors.last_name && j.errors.email && j.errors.mobile, 'invalid contact rejected');

  console.log('\nCurriculum download');
  r = await c.post('/api/curriculum', { course_slug: 'piping-engineering-course-in-mumbai', full_name: 'Ravi K', email: 'ravi@example.com', mobile: '9811122233' });
  j = await r.json(); ok(j.ok && j.download, 'curriculum form returns download link');
  r = await c.get(j.download); const cur = await r.text();
  ok(r.status === 200 && cur.includes('Piping Isometrics'), 'curriculum page shows modules');
  ok((await c.get('/courses/piping-engineering-course-in-mumbai/curriculum/')).status === 302, 'curriculum without form → redirect to form');

  console.log('\nCorporate form');
  r = await c.post('/api/corporate', { name: 'HR Head', company: 'Acme EPC', email: 'hr@acme.com', phone: '9822233344', team_size: '11–25', requirement: 'SP3D for 15 engineers' });
  j = await r.json(); ok(j.ok, 'corporate enquiry accepted');

  console.log('\nAccounts');
  const s = new Client(base);
  r = await s.post('/register/', { username: 'student1', email: 'student1@example.com', password: 'secret12', confirm_password: 'secret12' });
  j = await r.json(); ok(j.ok && j.redirect === '/my-account/', 'sign up works');
  ok((await s.get('/my-account/')).status === 200, 'my account accessible after sign up');
  r = await s.post('/register/', { username: 'student1', email: 'other@example.com', password: 'secret12', confirm_password: 'secret12' });
  j = await r.json(); ok(!j.ok && j.errors.username, 'duplicate username rejected');
  await s.get('/logout/');
  ok((await s.get('/my-account/')).status === 302, 'signed out → my account redirects to login');
  r = await s.post('/login/', { login: 'student1@example.com', password: 'wrong' });
  ok(r.status === 401, 'wrong password rejected');
  r = await s.post('/login/', { login: 'student1', password: 'secret12', remember: 'on' });
  j = await r.json(); ok(j.ok, 'sign in with username works');
  ok((await s.get('/admin/')).status === 403, 'student cannot open admin');

  r = await s.post('/lost-password/', { login: 'student1@example.com' });
  j = await r.json(); ok(j.ok, 'lost password request accepted');
  const store = require('../lib/store');
  const mail = store.all('outbox').reverse().find((m) => m.subject.startsWith('Password reset'));
  const link = mail && mail.html.match(/href="([^"]+)"/)[1];
  ok(Boolean(link), 'reset email generated (saved to outbox)');
  const resetPath = new URL(link).pathname + new URL(link).search;
  ok((await (await s.get(resetPath)).text()).includes('Save Password'), 'reset link opens form');
  const u = new URL(link);
  r = await s.post('/reset-password/', { key: u.searchParams.get('key'), login: u.searchParams.get('login'), password: 'newpass99', confirm_password: 'newpass99' }, { json: false });
  ok(r.status === 303 && r.headers.get('location') === '/login/', 'password reset completes');
  r = await new Client(base).post('/login/', { login: 'student1', password: 'newpass99' });
  ok((await r.json()).ok, 'sign in with new password works');

  console.log('\nLeads dashboard – Super Admin');
  const a = new Client(base);
  r = await a.post('/login/', { login: 'admin@test.local', password: 'admin-pass-123' });
  j = await r.json(); ok(j.ok && j.redirect === '/admin/', 'super admin signs in → dashboard');
  ok(store.find('users', (u) => u.email === 'admin@test.local').role === 'superadmin', 'account from .env is Super Admin');
  for (const range of ['today', '7', '30', '90', '365', 'all']) {
    r = await a.get(`/admin/?range=${range}`); const t = await r.text();
    ok(r.status === 200 && t.includes('Total Entries') && t.includes('<svg class="chart"'), `dashboard (${range}) with KPIs + chart`);
  }
  const dash = await (await a.get('/admin/')).text();
  ok(dash.includes('Test Student') && dash.includes('Course Enquiry (site)') && dash.includes('Corporate Training'), 'dashboard lists latest leads and forms');
  r = await a.get('/admin/leads/'); let t = await r.text();
  ok(r.status === 200 && t.includes('Test Student') && t.includes('Asha Rao') && t.includes('Acme EPC') === false, 'leads list shows all forms');
  ok((await (await a.get('/admin/leads/?q=acme')).text()).includes('HR Head'), 'search finds corporate lead by company');
  ok(!(await (await a.get('/admin/leads/?form=app%3Acontact')).text()).includes('Test Student'), 'filter by form');
  ok((await (await a.get('/admin/leads/?unread=1')).text()).includes('Test Student'), 'unread filter');
  for (const p of ['?status=spam', '?starred=1', '?range=7', '?from=2020-01-01&to=2099-12-31', '?page=2']) ok((await a.get(`/admin/leads/${p}`)).status === 200, `leads list ${p}`);
  r = await a.get('/admin/leads/export.csv'); const bytes = Buffer.from(await r.arrayBuffer()); const csv = bytes.toString('utf8');
  ok(r.status === 200 && csv.includes('Test Student') && bytes[0] === 0xEF && csv.slice(1).startsWith('"Date"'), 'CSV export (Excel-friendly UTF-8)');
  const enq = store.all('enquiries').find((e) => e.name === 'Test Student');
  r = await a.get(`/admin/leads/${enq.id}/`); t = await r.text();
  ok(r.status === 200 && t.includes('Test Student') && t.includes('wa.me/919876543210') && t.includes('tel:9876543210'), 'lead page with call / WhatsApp buttons');
  ok(store.find('enquiries', (e) => e.id === enq.id).read === true, 'opening a lead marks it read');
  await a.post(`/admin/leads/${enq.id}/`, { status: 'contacted' }, { json: false });
  await a.post(`/admin/leads/${enq.id}/`, { note: 'Called, wants weekend batch' }, { json: false });
  await a.post(`/admin/leads/${enq.id}/`, { starred: '1' }, { json: false });
  let row = store.find('enquiries', (e) => e.id === enq.id);
  ok(row.status === 'contacted' && row.starred && row.notes[0].text === 'Called, wants weekend batch' && row.history.length === 2, 'status, star, note + history saved');
  ok((await (await a.get(`/admin/leads/${enq.id}/`)).text()).includes('Status changed to Contacted'), 'activity shown');
  const ids = store.all('contacts').map((c) => c.id);
  r = await a.post('/admin/leads/bulk', { ids: ids[0], action: 'status:follow_up' }, { json: false });
  ok(store.find('contacts', (c) => c.id === ids[0]).status === 'follow_up', 'bulk status change');
  ok((await a.get('/admin/enquiries/')).headers.get('location') === '/admin/leads/?form=app%3Aenquiry', 'old admin URLs redirect');

  console.log('\nUsers & roles');
  r = await a.post('/admin/users/', { name: 'Counsellor One', username: 'counsellor', email: 'c1@example.com', password: 'counsel-123', role: 'admin' }, { json: false });
  ok(r.status === 303 && store.find('users', (u) => u.username === 'counsellor').role === 'admin', 'super admin creates an Admin');
  r = await a.post('/admin/users/', { name: 'X', username: 'counsellor', email: 'c1@example.com', password: 'short', role: 'admin' }, { json: false });
  ok(r.status === 422, 'duplicate / weak user rejected');
  const me = store.find('users', (u) => u.email === 'admin@test.local');
  await a.post(`/admin/users/${me.id}/role`, { role: 'admin' }, { json: false });
  ok(store.find('users', (u) => u.id === me.id).role === 'superadmin', 'cannot demote yourself');
  r = await a.post('/admin/settings/', { notifyEmails: 'leads@example.com, boss@example.com', formSuccessMessage: 'Thank you! We will call you soon.', 'formName__app__enquiry': 'Website Enquiry' }, { json: false });
  ok(store.find('settings', (s) => s.key === 'notifyEmails').value === 'leads@example.com, boss@example.com', 'settings: notification emails saved');
  ok((await (await a.get('/admin/')).text()).includes('Website Enquiry'), 'settings: form renamed in dashboard');
  await new Client(base).post('/api/enquiry', { name: 'Notify Check', phone: '9876500000', email: 'n@example.com', course: 'AutoCAD' });
  ok(store.all('outbox').some((m) => m.to === 'leads@example.com, boss@example.com' && m.subject.includes('AutoCAD')), 'new-lead email goes to the configured addresses');

  const co = new Client(base);
  r = await co.post('/login/', { login: 'counsellor', password: 'counsel-123' });
  j = await r.json(); ok(j.ok && j.redirect === '/admin/', 'Admin signs in → dashboard');
  ok((await co.get('/admin/')).status === 200 && (await co.get('/admin/leads/')).status === 200, 'Admin sees dashboard and leads');
  ok((await co.get('/admin/users/')).status === 403 && (await co.get('/admin/settings/')).status === 403, 'Admin cannot open Users / Settings');
  await co.post(`/admin/leads/${enq.id}/delete`, {}, { json: false });
  ok(Boolean(store.find('enquiries', (e) => e.id === enq.id)), 'Admin cannot delete leads');
  await co.post('/admin/leads/bulk', { ids: enq.id, action: 'delete' }, { json: false });
  ok(Boolean(store.find('enquiries', (e) => e.id === enq.id)), 'Admin cannot bulk-delete');
  ok((await new Client(base).get('/admin/')).status === 302, 'signed-out visitor is sent to sign in');

  r = await a.post(`/admin/leads/${enq.id}/delete`, {}, { json: false });
  ok(!store.find('enquiries', (e) => e.id === enq.id), 'Super Admin deletes a lead');
  const cid = store.find('users', (u) => u.username === 'counsellor').id;
  await a.post(`/admin/users/${cid}/delete`, {}, { json: false });
  ok(!store.find('users', (u) => u.id === cid), 'Super Admin deletes a user');
  ok((await co.get('/admin/')).status === 302, "deleted user's session stops working");

  server.close();
  console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed ✔');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
