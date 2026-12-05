#!/usr/bin/env node
/**
 * Writes data/image-sizes.json: width and height of every image in
 * public/wp-content. On Vercel, public/ is served by the CDN and is not in
 * the server bundle, so lib/seo.js reads the sizes from this file instead.
 * Run it again after adding images:  node scripts/image-sizes.js
 */
const fs = require('fs');
const path = require('path');
const { imageSize } = require('../lib/image-size');

const PUBLIC = path.join(__dirname, '..', 'public');
const OUT = path.join(__dirname, '..', 'data', 'image-sizes.json');
const sizes = {};

(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f);
    else if (/\.(jpe?g|png|gif|webp|svg)$/i.test(e.name)) {
      const s = imageSize(f);
      if (s) sizes['/' + path.relative(PUBLIC, f).split(path.sep).join('/')] = [s.width, s.height];
    }
  }
})(path.join(PUBLIC, 'wp-content'));

const sorted = Object.fromEntries(Object.keys(sizes).sort().map((k) => [k, sizes[k]]));
fs.writeFileSync(OUT, `${JSON.stringify(sorted).replace(/\],"/g, '],\n"')}\n`);
console.log(`${Object.keys(sorted).length} image sizes written to data/image-sizes.json`);
