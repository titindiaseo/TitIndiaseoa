/**
 * One view over every form submission ("lead"), whichever form it came from.
 * Submissions stay in their own collections (enquiries, curriculum_requests,
 * contacts, corporate); this module normalises them for the dashboard and
 * handles lead management (status, star, read, notes, history).
 */
const store = require('./store');

const COLLECTIONS = ['enquiries', 'curriculum_requests', 'contacts', 'corporate'];

const STATUSES = [
  { key: 'new', label: 'New', color: '#034ea2' },
  { key: 'contacted', label: 'Contacted', color: '#7c3aed' },
  { key: 'follow_up', label: 'Follow-up', color: '#d97706' },
  { key: 'enrolled', label: 'Enrolled', color: '#16a34a' },
  { key: 'not_interested', label: 'Not interested', color: '#6b7280' },
  { key: 'spam', label: 'Spam', color: '#dc2626' },
];
const STATUS_KEYS = new Set(STATUSES.map((s) => s.key));
const statusInfo = (k) => STATUSES.find((s) => s.key === k) || STATUSES[0];

// Known WPForms forms on titindia.com, plus this app's own forms
const KNOWN_FORMS = {
  'wp:21992': 'Course Enquiry',
  'wp:24628': 'Download Curriculum',
  'wp:19413': 'Contact Form',
  'app:enquiry': 'Course Enquiry (site)',
  'app:contact': 'Contact Form (site)',
  'app:curriculum': 'Download Curriculum (site)',
  'app:corporate': 'Corporate Training',
};

function formNames() {
  const custom = store.find('settings', (s) => s.key === 'formNames');
  return { ...KNOWN_FORMS, ...((custom && custom.value) || {}) };
}

function formKeyOf(collection, row) {
  if (row.formId) return `wp:${row.formId}`;
  return { enquiries: 'app:enquiry', contacts: 'app:contact', curriculum_requests: 'app:curriculum', corporate: 'app:corporate' }[collection];
}

function formNameOf(key, row) {
  const names = formNames();
  if (names[key]) return names[key];
  const t = String((row && row.pageTitle) || '').split('|')[0].trim();
  return `Form #${key.replace(/^wp:/, '')}${t ? ` – ${t}` : ''}`;
}

function normalise(collection, r) {
  const key = formKeyOf(collection, r);
  const status = r.status && STATUS_KEYS.has(r.status) ? r.status : (r.status === 'closed' ? 'not_interested' : r.spam ? 'spam' : 'new');
  return {
    id: r.id,
    collection,
    formKey: key,
    formName: formNameOf(key, r),
    name: r.name || r.full_name || [r.first_name, r.last_name].filter(Boolean).join(' ') || '',
    email: r.email || '',
    phone: r.phone || r.mobile || '',
    course: r.course || '',
    company: r.company || '',
    message: r.message || r.requirement || '',
    page: r.page || '',
    pageTitle: r.pageTitle || '',
    createdAt: r.createdAt,
    status,
    read: Boolean(r.read),
    starred: Boolean(r.starred),
    notes: r.notes || [],
    history: r.history || [],
    extra: r.fields || null,
    imported: r.imported || '',
    dateUnknown: Boolean(r.dateUnknown),
    teamSize: r.team_size || '',
    ip: r.ip || '',
    userAgent: r.userAgent || '',
  };
}

function all() {
  const out = [];
  for (const c of COLLECTIONS) for (const r of store.all(c)) out.push(normalise(c, r));
  return out.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

function find(id) {
  for (const c of COLLECTIONS) {
    const r = store.find(c, (x) => x.id === id);
    if (r) return { lead: normalise(c, r), raw: r, collection: c };
  }
  return null;
}

// ── date helpers (India time, so "today" matches the office) ──
const TZ_OFFSET = 330; // minutes, IST
const dayKey = (iso) => new Date(new Date(iso).getTime() + TZ_OFFSET * 60000).toISOString().slice(0, 10);
const todayKey = () => dayKey(new Date().toISOString());
function rangeStart(range) {
  if (range === 'all') return null;
  const days = { today: 1, '7': 7, '30': 30, '90': 90, '365': 365 }[range] || 30;
  const d = new Date(`${todayKey()}T00:00:00+05:30`);
  d.setDate(d.getDate() - (days - 1));
  return d.toISOString();
}

/**
 * @param {object} f  { q, form, status, starred, unread, from, to, range }
 */
function query(f = {}) {
  let rows = all();
  const start = f.from ? new Date(`${f.from}T00:00:00+05:30`).toISOString() : rangeStart(f.range || 'all');
  const end = f.to ? new Date(`${f.to}T23:59:59.999+05:30`).toISOString() : null;
  if (start) rows = rows.filter((r) => r.createdAt >= start);
  if (end) rows = rows.filter((r) => r.createdAt <= end);
  if (f.form) rows = rows.filter((r) => r.formKey === f.form);
  if (f.status === 'all') { /* everything incl. spam */ } else if (f.status) rows = rows.filter((r) => r.status === f.status);
  else rows = rows.filter((r) => r.status !== 'spam');
  if (f.starred) rows = rows.filter((r) => r.starred);
  if (f.unread) rows = rows.filter((r) => !r.read);
  if (f.q) {
    const q = String(f.q).toLowerCase().trim();
    rows = rows.filter((r) => [r.name, r.email, r.phone, r.course, r.message, r.company, r.formName, r.page].join(' ').toLowerCase().includes(q));
  }
  return rows;
}

function stats(range = '30') {
  const start = rangeStart(range);
  const views = require('./views');
  const everything = all();
  const inRange = everything.filter((r) => !start || r.createdAt >= start);
  const real = inRange.filter((r) => r.status !== 'spam');

  // per-day series
  const days = [];
  const dated = everything.filter((r) => r.createdAt >= '2001'); // skip undated WordPress imports
  const first = start ? new Date(start) : new Date(dated.length ? dated[dated.length - 1].createdAt : Date.now());
  const n = Math.min(400, Math.max(1, Math.round((Date.now() - first.getTime()) / 86400000) + 1));
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    days.push(dayKey(d.toISOString()));
  }
  const perDay = Object.fromEntries(days.map((d) => [d, 0]));
  for (const r of real) { const k = dayKey(r.createdAt); if (k in perDay) perDay[k]++; }

  // per form
  const byForm = new Map();
  for (const r of everything) {
    if (!byForm.has(r.formKey)) byForm.set(r.formKey, { key: r.formKey, name: r.formName, total: 0, inRange: 0, spam: 0, lastEntry: null, unread: 0 });
    const g = byForm.get(r.formKey);
    if (r.status !== 'spam') {
      g.total++;
      if (!start || r.createdAt >= start) g.inRange++;
      if (!r.read) g.unread++;
      if (!g.lastEntry || r.createdAt > g.lastEntry) g.lastEntry = r.createdAt;
    } else if (!start || r.createdAt >= start) g.spam++;
  }
  const viewCounts = views.totals(start ? dayKey(start) : null);
  for (const [key, v] of Object.entries(viewCounts)) {
    if (!byForm.has(key)) byForm.set(key, { key, name: formNameOf(key, null), total: 0, inRange: 0, spam: 0, lastEntry: null, unread: 0 });
    byForm.get(key).views = v;
  }
  const forms = [...byForm.values()].map((g) => ({ ...g, views: g.views || 0, conversion: g.views ? (g.inRange / g.views) * 100 : null }))
    .sort((a, b) => b.inRange - a.inRange || b.total - a.total);

  // top courses
  const courseCount = {};
  for (const r of real) if (r.course) courseCount[r.course] = (courseCount[r.course] || 0) + 1;
  const topCourses = Object.entries(courseCount).sort((a, b) => b[1] - a[1]).slice(0, 8);

  const statusCount = Object.fromEntries(STATUSES.map((s) => [s.key, 0]));
  for (const r of inRange) statusCount[r.status]++;

  return {
    range,
    totalEntries: real.length,
    spamEntries: inRange.length - real.length,
    totalViews: Object.values(viewCounts).reduce((a, b) => a + b, 0),
    forms,
    formCount: forms.length,
    unread: everything.filter((r) => !r.read && r.status !== 'spam').length,
    today: everything.filter((r) => r.status !== 'spam' && dayKey(r.createdAt) === todayKey()).length,
    enrolled: statusCount.enrolled,
    statusCount,
    series: days.map((d) => ({ day: d, count: perDay[d] })),
    topCourses,
    recent: everything.filter((r) => r.status !== 'spam').slice(0, 8),
  };
}

async function update(id, patch, by) {
  const hit = find(id);
  if (!hit) return null;
  const { raw, collection } = hit;
  const changes = {};
  const history = (raw.history || []).slice();
  const at = new Date().toISOString();
  if (patch.status && STATUS_KEYS.has(patch.status) && patch.status !== hit.lead.status) {
    changes.status = patch.status;
    history.push({ at, by, action: `Status changed to ${statusInfo(patch.status).label}` });
  }
  if (patch.starred !== undefined && Boolean(patch.starred) !== Boolean(raw.starred)) {
    changes.starred = Boolean(patch.starred);
    history.push({ at, by, action: patch.starred ? 'Starred' : 'Unstarred' });
  }
  if (patch.read !== undefined) changes.read = Boolean(patch.read);
  if (patch.note) {
    changes.notes = [...(raw.notes || []), { at, by, text: String(patch.note).slice(0, 2000) }];
  }
  if (history.length !== (raw.history || []).length) changes.history = history;
  if (!Object.keys(changes).length) return hit.lead;
  await store.update(collection, id, changes);
  return find(id).lead;
}

async function remove(id) {
  const hit = find(id);
  if (!hit) return false;
  return store.remove(hit.collection, id);
}

module.exports = { all, find, query, stats, update, remove, STATUSES, statusInfo, formNames, KNOWN_FORMS, dayKey, todayKey, COLLECTIONS };
