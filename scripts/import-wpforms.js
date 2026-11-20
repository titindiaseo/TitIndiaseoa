#!/usr/bin/env node
/**
 * Imports old WordPress leads from WPForms CSV exports into the admin
 * (WPForms → Entries → Export, one CSV per form).
 *
 *   npm run import:wpforms -- "C:\path\to\wp-form" --dry   # preview, writes nothing
 *   npm run import:wpforms -- "C:\path\to\wp-form"
 *
 * Uses DATABASE_URL from .env (Neon) when set, otherwise ./storage (JSON files).
 *
 * - File names must be as WPForms makes them: wpforms-<formId>-<Form-Name>-<date>.csv
 * - The same form exported twice, or running the import again, adds nothing twice.
 * - Leads go where the live site puts new entries from the same form, so old and
 *   new leads appear together: Contact form → contacts, Download Curriculum
 *   (24628) → curriculum_requests, Course Enquiry (21992) and the per-course
 *   forms → enquiries.
 * - If the CSV has a date column ("Date", "Entry Date"…), that date is used.
 *   Without one the lead is marked "Old lead (WordPress)": it is listed under
 *   All time but kept out of Today / 7 / 30-day counts and charts.
 *   Re-export with "Entry Date" ticked and run again to add the real dates.
 * - Imported leads are marked as read. Obvious test entries go to Spam.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const DIR = args.find((a) => !a.startsWith('--'));
if (!DIR || !fs.existsSync(DIR) || !fs.statSync(DIR).isDirectory()) {
  console.error('Give the folder with the WPForms CSV files, e.g.\n  npm run import:wpforms -- "C:\\Users\\me\\Downloads\\wp-form"');
  process.exit(1);
}

// Undated leads get a placeholder date in the year 2000 (kept in CSV order) –
// the admin shows them as "Old lead (WordPress)".
const UNDATED_BASE = Date.UTC(2000, 0, 1);

// ── CSV parsing (quotes, commas and line breaks inside quotes) ──
function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const rows = []; let row = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((v) => v !== '')) rows.push(row);
  return rows;
}

const clean = (v) => String(v ?? '').replace(/^'(?=[+=\-@\d])/, '').trim(); // WPForms adds ' before numbers
const titleFromFile = (t) => t.replace(/-amp-/g, ' & ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();

/** Dates as WPForms writes them, read as India time. Returns ISO or null. */
function parseDate(v) {
  const s = clean(v);
  if (!s) return null;
  let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[ T,]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?m\.?)?)?$/i); // 20/11/2026 1:07 pm
  if (m) {
    let [, d, mo, y, h = '0', mi = '0', se = '0', ap] = m;
    h = Number(h);
    if (ap) { const pm = /p/i.test(ap); if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; }
    const iso = `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}T${String(h).padStart(2, '0')}:${mi}:${se.padStart(2, '0')}+05:30`;
    const t = Date.parse(iso); return Number.isNaN(t) ? null : new Date(t).toISOString();
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/); // 2026-11-20 13:07:29
  if (m) { const t = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || '00'}+05:30`); return Number.isNaN(t) ? null : new Date(t).toISOString(); }
  const t = Date.parse(`${s.replace(/\s+at\s+/i, ' ')} GMT+0530`); // November 20, 2026 1:07 pm
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

const isTest = (name, email) => /^(test|testing|ddd+|asdf|xyz|abc)$/i.test(name.trim()) || /^test\d*@/i.test(email);

function read() {
  const files = fs.readdirSync(DIR).filter((f) => /^wpforms-\d+-.+\.csv$/i.test(f)).sort();
  const forms = new Map(); // formId -> { title, rows: Map(key -> lead) }
  for (const f of files) {
    const [, formId, rest] = f.match(/^wpforms-(\d+)-(.+)\.csv$/i);
    const title = titleFromFile(rest.replace(/-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}$/, ''));
    const table = parseCsv(fs.readFileSync(path.join(DIR, f), 'utf8'));
    if (!table.length) continue;
    const head = table[0].map((h) => h.trim().toLowerCase());
    const col = (...names) => head.findIndex((h) => names.some((n) => (n instanceof RegExp ? n.test(h) : h === n)));
    const c = {
      course: col('hidden field', 'course', /^course/, 'dropdown items', /select/),
      name: col('full name', 'name'),
      first: col('full name: first', 'name: first', /: first$/),
      last: col('full name: last', 'name: last', /: last$/),
      email: col('email', /e-?mail/),
      phone: col('mobile', 'phone', /mobile|phone/),
      message: col('message', /message|comment|requirement/),
      date: col('entry date', 'date', 'date submitted', /date/),
      entryId: col('entry id', /entry.?id/),
    };
    if (!forms.has(formId)) forms.set(formId, { title, rows: new Map(), files: [] });
    const form = forms.get(formId);
    form.files.push(f);
    const seen = new Map(); // occurrence counter per content key within this file
    table.slice(1).forEach((r) => {
      const get = (i) => (i >= 0 ? clean(r[i]) : '');
      const first = get(c.first); const last = get(c.last);
      const name = get(c.name) || [first, last].filter(Boolean).join(' ');
      const lead = {
        formId, title, first, last, name,
        email: get(c.email).toLowerCase(), phone: get(c.phone), message: get(c.message),
        course: get(c.course) || title,
        date: c.date >= 0 ? parseDate(r[c.date]) : null,
        entryId: get(c.entryId),
      };
      if (!lead.name && !lead.email && !lead.phone) return;
      const content = [formId, lead.name.toLowerCase(), lead.email, lead.phone, lead.course.toLowerCase(), lead.message].join('|');
      const n = (seen.get(content) || 0) + 1; seen.set(content, n);
      const key = lead.entryId ? `${formId}|entry|${lead.entryId}` : `${content}|${n}`;
      const prev = form.rows.get(key);
      if (!prev || (!prev.date && lead.date)) form.rows.set(key, lead); // same row from another export: keep one
    });
  }
  return forms;
}

function toDoc(lead, order, total) {
  const id = `wp-${crypto.createHash('sha1').update(lead.key).digest('hex').slice(0, 16)}`;
  const test = isTest(lead.name, lead.email);
  const base = {
    id,
    createdAt: lead.date || new Date(UNDATED_BASE + (total - order) * 1000).toISOString(),
    formId: lead.formId,
    page: '',
    pageTitle: lead.title,
    status: test ? 'spam' : 'new',
    ...(test ? { spam: true, notes: [{ text: 'Looks like a test entry – put in Spam during the WordPress import.', by: 'Import', at: new Date().toISOString() }] } : {}),
    read: true,
    imported: 'wordpress',
    ...(lead.date ? {} : { dateUnknown: true }),
  };
  if (lead.formId === '19413') {
    const [first, ...rest] = lead.name.split(' ');
    return ['contacts', { ...base, first_name: lead.first || first || '', last_name: lead.last || rest.join(' '), email: lead.email, mobile: lead.phone, message: lead.message }];
  }
  if (lead.formId === '24628') return ['curriculum_requests', { ...base, full_name: lead.name, email: lead.email, mobile: lead.phone, course: lead.course }];
  return ['enquiries', { ...base, name: lead.name, phone: lead.phone, email: lead.email, course: lead.course, ...(lead.message ? { message: lead.message } : {}) }];
}

(async () => {
  const forms = read();
  if (!forms.size) { console.error(`No WPForms CSV files (wpforms-<id>-<name>-<date>.csv) in ${DIR}`); process.exit(1); }
  const store = require('../lib/store');
  await store.sync();

  const byCollection = { enquiries: [], contacts: [], curriculum_requests: [] };
  const names = {};
  let total = 0; let tests = 0; let undated = 0;
  console.log(`${DRY ? '[preview] ' : ''}Reading ${DIR}\n`);
  for (const [formId, form] of [...forms.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const leads = [...form.rows.entries()].map(([key, l]) => ({ ...l, key }));
    leads.forEach((l, i) => {
      const [coll, doc] = toDoc(l, i, leads.length);
      byCollection[coll].push(doc);
      if (doc.spam) tests++;
      if (doc.dateUnknown) undated++;
    });
    total += leads.length;
    if (!['19413', '24628', '21992'].includes(formId)) names[`wp:${formId}`] = `${form.title} (course page form)`;
    console.log(`  #${formId.padEnd(6)} ${form.title.padEnd(38)} ${String(leads.length).padStart(4)} lead(s)${form.files.length > 1 ? `  (${form.files.length} files, duplicates merged)` : ''}`);
  }

  // what is new vs. already imported
  let add = 0; let dated = 0;
  const plan = {};
  for (const [coll, docs] of Object.entries(byCollection)) {
    const existing = new Map(store.all(coll).map((r) => [r.id, r]));
    plan[coll] = { add: docs.filter((d) => !existing.has(d.id)), date: docs.filter((d) => existing.has(d.id) && existing.get(d.id).dateUnknown && !d.dateUnknown) };
    add += plan[coll].add.length; dated += plan[coll].date.length;
  }
  console.log(`\n  ${total} unique leads in the files · ${tests} test entries → Spam · ${undated} without a date → "Old lead (WordPress)"`);
  console.log(`  ${add} new to add${dated ? ` · ${dated} existing get their real date` : ''} · ${total - add - dated} already imported\n`);
  if (DRY) { console.log('Preview only – nothing written. Run again without --dry to import.'); await store.end(); return; }

  for (const [coll, p] of Object.entries(plan)) {
    if (p.add.length) console.log(`  ${coll}: +${await store.insertMany(coll, p.add)}`);
    for (const d of p.date) await store.update(coll, d.id, { createdAt: d.createdAt, dateUnknown: false });
  }
  // friendly form names in the admin (only for forms without a name yet)
  const row = store.find('settings', (s) => s.key === 'formNames');
  const current = (row && row.value) || {};
  const merged = { ...names, ...current };
  if (Object.keys(merged).length !== Object.keys(current).length) {
    if (row) await store.update('settings', row.id, { value: merged });
    else await store.insert('settings', { key: 'formNames', value: merged });
  }
  console.log('\nDone. Open /admin/leads/ and choose "All time" to see the old leads.');
  await store.end();
})().catch((e) => { console.error(e); process.exit(1); });
