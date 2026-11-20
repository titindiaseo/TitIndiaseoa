#!/usr/bin/env node
/**
 * Edit the copied WordPress pages (stored compressed in mirror/pages).
 *
 *   npm run pages -- list                               # all pages
 *   npm run pages -- export /about-us/ about.html       # page → editable HTML file
 *   npm run pages -- import /about-us/ about.html       # edited file → site
 *   npm run pages -- replace "9820 924 788" "9820 000 000"          # on every page (shows count)
 *   npm run pages -- replace "9820 924 788" "9820 000 000" --dry    # preview only
 *
 * Restart is not needed – pages are read from disk on each request.
 * In exported files the site address appears as {{ORIGIN}}; leave it as is.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const DIR = path.resolve(process.env.MIRROR_DIR || path.join(__dirname, '..', 'mirror'), 'pages');
const [cmd, a, b, flag] = process.argv.slice(2);

function fileFor(p) {
  const clean = String(p || '').replace(/^\/+|\/+$/g, '');
  if (clean.includes('..')) throw new Error('Invalid path');
  return path.join(DIR, clean, 'index.html.gz');
}
function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, out); else if (e.name === 'index.html.gz') out.push(f);
  }
  return out;
}
const urlOf = (f) => `/${path.relative(DIR, path.dirname(f)).split(path.sep).join('/')}${path.dirname(f) === DIR ? '' : '/'}`;
const read = (f) => zlib.gunzipSync(fs.readFileSync(f)).toString('utf8');
const write = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, zlib.gzipSync(Buffer.from(t), { level: 9 })); };

if (!fs.existsSync(DIR)) { console.error('No copied pages yet. Run "npm run mirror" first.'); process.exit(1); }

if (cmd === 'list') {
  walk(DIR).map(urlOf).sort().forEach((u) => console.log(u));
} else if (cmd === 'export' && a && b) {
  const f = fileFor(a);
  if (!fs.existsSync(f)) { console.error(`No page ${a}`); process.exit(1); }
  fs.writeFileSync(b, read(f));
  console.log(`Saved ${a} to ${b}. Edit it, then: npm run pages -- import ${a} ${b}`);
} else if (cmd === 'import' && a && b) {
  write(fileFor(a), fs.readFileSync(b, 'utf8'));
  console.log(`Updated ${a}`);
} else if (cmd === 'replace' && a !== undefined && b !== undefined) {
  const dry = flag === '--dry';
  let pages = 0; let hits = 0;
  for (const f of walk(DIR)) {
    const t = read(f);
    const n = t.split(a).length - 1;
    if (!n) continue;
    pages++; hits += n;
    if (!dry) write(f, t.split(a).join(b));
  }
  console.log(`${dry ? 'Would replace' : 'Replaced'} ${hits} occurrence(s) on ${pages} page(s).`);
} else {
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(2, 12).map((l) => l.replace(/^ \* ?/, '')).join('\n'));
}
