/**
 * Width and height of an image file (JPEG, PNG, GIF, WebP, SVG), read from
 * the file header. Used to add width/height to <img> tags that have none,
 * so the browser can reserve space and the page doesn't jump (CLS).
 */
const fs = require('fs');

function fromBuffer(b) {
  if (b.length < 24) return null;
  // PNG
  if (b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  // GIF
  if (b.toString('ascii', 0, 3) === 'GIF') return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
  // WebP
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
    }
    return null;
  }
  // JPEG: walk the segments to the first SOFn marker
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
      }
      i += 2 + len;
    }
    return null;
  }
  // SVG: width/height attributes, else the viewBox
  const text = b.toString('utf8', 0, Math.min(b.length, 4000));
  const svg = text.match(/<svg\b[^>]*>/i);
  if (svg) {
    const num = (name) => { const m = svg[0].match(new RegExp(`\\b${name}=["']\\s*([\\d.]+)(px)?\\s*["']`, 'i')); return m ? Number(m[1]) : null; };
    const w = num('width'); const h = num('height');
    if (w && h) return { width: Math.round(w), height: Math.round(h) };
    const vb = svg[0].match(/viewBox=["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    if (vb) return { width: Math.round(Number(vb[1])), height: Math.round(Number(vb[2])) };
  }
  return null;
}

const cache = new Map();
function imageSize(file) {
  if (cache.has(file)) return cache.get(file);
  let size = null;
  try {
    const fd = fs.openSync(file, 'r');
    // JPEG headers can sit after large EXIF blocks: read up to 256 KB
    const buf = Buffer.alloc(Math.min(fs.fstatSync(fd).size, 256 * 1024));
    fs.readSync(fd, buf, 0, buf.length, 0);
    fs.closeSync(fd);
    size = fromBuffer(buf);
  } catch (_) { size = null; }
  if (size && !(size.width > 0 && size.height > 0)) size = null;
  cache.set(file, size);
  return size;
}

module.exports = { imageSize, fromBuffer };
