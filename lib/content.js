/**
 * Loads content imported from the original WordPress site by
 * `npm run import` (scripts/import-from-wordpress.js).
 * Imported HTML overrides the built-in text, so pages match the original exactly.
 */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'content', 'imported');

function readDir(sub) {
  const out = new Map();
  const dir = path.join(DIR, sub);
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    try {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      out.set(j.slug, j);
    } catch (e) { console.warn(`[content] skipped ${sub}/${f}: ${e.message}`); }
  }
  return out;
}

const imported = {
  posts: readDir('posts'),
  pages: readDir('pages'),
  courses: readDir('courses'),
};

/** Remove scripts/inline handlers and rewrite absolute origin links to relative ones */
function tidy(html) {
  if (!html) return html;
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/https?:\/\/(www\.)?titindia\.com/gi, '');
}

module.exports = {
  post: (slug) => { const p = imported.posts.get(slug); return p ? { ...p, html: tidy(p.html) } : null; },
  page: (slug) => { const p = imported.pages.get(slug); return p ? { ...p, html: tidy(p.html) } : null; },
  course: (slug) => { const p = imported.courses.get(slug); return p ? { ...p, html: tidy(p.html) } : null; },
  importedPosts: () => [...imported.posts.values()],
  counts: () => ({ posts: imported.posts.size, pages: imported.pages.size, courses: imported.courses.size }),
};
