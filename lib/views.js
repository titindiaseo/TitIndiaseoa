/**
 * Counts how many times each form is shown to visitors ("Views" in the
 * dashboard, like WPForms). Counts are kept in memory and saved once a minute
 * as one row per day per form, so page loads stay fast.
 */
const store = require('./store');

const pending = new Map(); // "YYYY-MM-DD|formKey" -> count
const BOT = /bot|crawl|spider|slurp|preview|fetch|monitor|lighthouse|headless|curl|wget|python|axios|node-fetch/i;

function dayKey() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); // IST
}

/** Record that these forms were shown on a page view */
function record(formKeys, userAgent = '') {
  if (!formKeys.length || BOT.test(userAgent)) return;
  const d = dayKey();
  for (const k of new Set(formKeys)) pending.set(`${d}|${k}`, (pending.get(`${d}|${k}`) || 0) + 1);
  // On Vercel there is no long-running process for the timer below: save soon,
  // and keep the function alive until it is saved.
  if (SERVERLESS) scheduleFlush();
}

const SERVERLESS = Boolean(process.env.VERCEL);
let soon = null;
function scheduleFlush() {
  if (soon) return;
  soon = new Promise((r) => setTimeout(r, 2000)).then(flush).catch((e) => console.error('[views]', e.message)).finally(() => { soon = null; });
  try { require('@vercel/functions').waitUntil(soon); } catch (_) { /* not on Vercel */ }
}

/** Form IDs present in a page's HTML */
function formsInHtml(html) {
  return [...html.matchAll(/data-formid="(\d+)"/g)].map((m) => `wp:${m[1]}`);
}

let flushing = false;
async function flush() {
  if (flushing || !pending.size) return;
  flushing = true;
  const batch = [...pending.entries()];
  pending.clear();
  try {
    for (const [key, n] of batch) {
      const [day, form] = key.split('|');
      const row = store.find('form_views', (r) => r.day === day && r.form === form);
      if (row) await store.increment('form_views', row.id, 'count', n);
      else await store.insert('form_views', { day, form, count: n });
    }
  } finally { flushing = false; }
}
const timer = setInterval(() => flush().catch((e) => console.error('[views]', e.message)), 60000);
timer.unref();
process.once('beforeExit', flush);

/** { formKey: views } since a day (inclusive), including unsaved counts */
function totals(sinceDay) {
  const out = {};
  for (const r of store.all('form_views')) if (!sinceDay || r.day >= sinceDay) out[r.form] = (out[r.form] || 0) + r.count;
  for (const [key, n] of pending) {
    const [day, form] = key.split('|');
    if (!sinceDay || day >= sinceDay) out[form] = (out[form] || 0) + n;
  }
  return out;
}

module.exports = { record, formsInHtml, totals, flush };
