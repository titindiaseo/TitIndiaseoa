#!/usr/bin/env node
/** Tests lib/canonical-host.js: other hosts → 301 to BASE_URL in production. */
const http = require('http');
const express = require('express');
const { canonicalHost } = require('../lib/canonical-host');

let failures = 0;
const ok = (c, l) => { console.log(`  ${c ? '✓' : '✗'} ${l}`); if (!c) failures++; };

function request(app, { host, path = '/', method = 'GET' }) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => {
      const req = http.request({ port: server.address().port, path, method, headers: { host } }, (res) => {
        res.resume(); res.on('end', () => { server.close(); resolve(res); });
      });
      req.on('error', (e) => { server.close(); reject(e); });
      req.end();
    });
  });
}

function appWith(opts) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(canonicalHost(opts));
  app.all('/{*any}', (req, res) => res.send('page'));
  return app;
}

(async () => {
  const prod = { baseUrl: 'https://titindia.com', env: { NODE_ENV: 'production' } };

  console.log('\nProduction');
  let r = await request(appWith(prod), { host: 'titindia.com', path: '/courses/' });
  ok(r.statusCode === 200, 'titindia.com served normally');
  r = await request(appWith(prod), { host: 'www.titindia.com', path: '/courses/caesar-ii-course-in-mumbai/?utm=x' });
  ok(r.statusCode === 301 && r.headers.location === 'https://titindia.com/courses/caesar-ii-course-in-mumbai/?utm=x', 'www → 301 to titindia.com, path and query kept');
  r = await request(appWith(prod), { host: 'tit-site.vercel.app', path: '/sitemap_index.xml' });
  ok(r.statusCode === 301 && r.headers.location === 'https://titindia.com/sitemap_index.xml', '*.vercel.app → 301 to titindia.com');
  r = await request(appWith(prod), { host: 'tit-site.vercel.app', path: '/wp-admin/admin-ajax.php', method: 'POST' });
  ok(r.statusCode === 308, 'POST on another host → 308 (keeps method)');

  console.log('\nTesting before the domain switch / previews');
  r = await request(appWith({ ...prod, env: { NODE_ENV: 'production', ALLOW_OTHER_HOSTS: '1' } }), { host: 'tit-site.vercel.app' });
  ok(r.statusCode === 200 && r.headers['x-robots-tag'] === 'noindex, nofollow', 'ALLOW_OTHER_HOSTS=1 → served, but noindex');
  r = await request(appWith({ ...prod, env: { NODE_ENV: 'production', VERCEL_ENV: 'preview' } }), { host: 'tit-git-branch.vercel.app' });
  ok(r.statusCode === 200 && r.headers['x-robots-tag'] === 'noindex, nofollow', 'Vercel preview → served, but noindex');
  r = await request(appWith({ ...prod, env: { NODE_ENV: 'production', ALLOW_OTHER_HOSTS: '1' } }), { host: 'titindia.com' });
  ok(r.statusCode === 200 && !r.headers['x-robots-tag'], 'titindia.com never marked noindex');

  console.log('\nLocal');
  r = await request(appWith({ baseUrl: 'http://localhost:3000', env: { NODE_ENV: 'production' } }), { host: '127.0.0.1:3000' });
  ok(r.statusCode === 200, 'BASE_URL on localhost → no redirect');
  r = await request(appWith({ baseUrl: 'https://titindia.com', env: {} }), { host: 'localhost:3000' });
  ok(r.statusCode === 200, 'not production → no redirect');

  console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll canonical-host checks passed ✔');
  process.exitCode = failures ? 1 : 0;
})();
