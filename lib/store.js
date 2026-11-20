/**
 * Tiny document database with one collection per kind of record
 * (enquiries, users, sessions, settings…).
 *
 * Two back-ends, same functions:
 *
 *  • Postgres  – used when DATABASE_URL (or POSTGRES_URL) is set. Required on
 *                Vercel, where the disk is read-only and every server instance
 *                is separate. Works with Neon, Supabase, Vercel Postgres, RDS…
 *                One table (tit_store) is created automatically.
 *
 *  • JSON files – used otherwise (local development). One file per collection
 *                in STORAGE_DIR (default ./storage).
 *
 * Reads (all/find/filter) are synchronous and come from an in-memory copy.
 * With Postgres, that copy is refreshed from the database at the start of each
 * request (see sync()), so every server instance sees new leads, users,
 * sign-ins and settings saved by the others. Writes go straight to the database.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const ON_VERCEL = Boolean(process.env.VERCEL);
const MODE = DB_URL ? 'postgres' : 'files';

if (ON_VERCEL && MODE === 'files') {
  throw new Error('DATABASE_URL is not set. On Vercel the site must use a Postgres database (e.g. Neon from the Vercel Marketplace) – otherwise every lead and account would be lost. Add DATABASE_URL in Project → Settings → Environment Variables and redeploy.');
}

const DIR = path.resolve(process.env.STORAGE_DIR || path.join(__dirname, '..', 'storage'));
if (MODE === 'files') fs.mkdirSync(DIR, { recursive: true });

const cache = new Map(); // collection -> array of rows (insertion order)
const id = () => crypto.randomBytes(8).toString('hex');

/** Keep a promise alive after the response is sent (Vercel), and return it. */
let waitUntil = (p) => p;
if (ON_VERCEL) {
  try { waitUntil = require('@vercel/functions').waitUntil; } catch (_) { /* not installed */ }
}
const keep = (p) => { try { waitUntil(p.catch(() => {})); } catch (_) { /* outside a request */ } return p; };

// ═════════════════════════════════════════════════════════════
//  JSON files
// ═════════════════════════════════════════════════════════════
const queues = new Map();
function file(name) { return path.join(DIR, `${name}.json`); }

function loadFile(name) {
  if (cache.has(name)) return cache.get(name);
  let rows = [];
  try { rows = JSON.parse(fs.readFileSync(file(name), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  cache.set(name, rows);
  return rows;
}

function persistFile(name) {
  const prev = queues.get(name) || Promise.resolve();
  const next = prev.then(() => new Promise((resolve, reject) => {
    const tmp = `${file(name)}.${process.pid}.tmp`;
    fs.writeFile(tmp, JSON.stringify(loadFile(name), null, 2), (err) => {
      if (err) return reject(err);
      fs.rename(tmp, file(name), (err2) => (err2 ? reject(err2) : resolve()));
    });
  }));
  queues.set(name, next.catch(() => {}));
  return next;
}

// ═════════════════════════════════════════════════════════════
//  Postgres
// ═════════════════════════════════════════════════════════════
let pool = null;
const pos = new WeakMap(); // row object -> insertion number (for ordering)
let loaded = false;
let since = null;          // newest updated_at seen (database clock)
let lastSync = 0;
let syncing = null;
let initing = null;

function getPool() {
  if (pool) return pool;
  const { Pool } = require('pg');
  const url = new URL(DB_URL);
  const local = ['localhost', '127.0.0.1', '::1'].includes(url.hostname) || url.hostname.startsWith('/');
  const wantsSsl = !local && url.searchParams.get('sslmode') !== 'disable';
  url.searchParams.delete('sslmode'); // pg treats sslmode=require as verify-full; we set ssl below
  pool = new Pool({
    connectionString: url.toString(),
    ssl: wantsSsl ? { rejectUnauthorized: false } : false,
    max: Number(process.env.DB_POOL_MAX || 5),
    idleTimeoutMillis: 60000, // keep connections warm (a new one to a far-away database takes ~1 s)
    connectionTimeoutMillis: 10000,
  });
  pool.on('error', (err) => console.error('[db] idle client error:', err.message));
  if (ON_VERCEL) {
    try { require('@vercel/functions').attachDatabasePool(pool); } catch (_) { /* older package */ }
  }
  return pool;
}

const raw = (text, params) => getPool().query(text, params);
// every query waits for the table to exist (init() itself uses raw)
const q = (text, params) => init().then(() => raw(text, params));

function init() {
  if (!initing) {
    initing = (async () => {
      await raw(`CREATE TABLE IF NOT EXISTS tit_store (
        collection text NOT NULL,
        id         text NOT NULL,
        pos        bigserial,
        data       jsonb NOT NULL,
        deleted    boolean NOT NULL DEFAULT false,
        updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        PRIMARY KEY (collection, id)
      )`);
      await raw('CREATE INDEX IF NOT EXISTS tit_store_updated_at ON tit_store (updated_at)');
      // housekeeping: old tombstones and expired sign-in sessions
      await raw("DELETE FROM tit_store WHERE deleted AND updated_at < now() - interval '2 days'");
      await raw("UPDATE tit_store SET deleted = true, updated_at = clock_timestamp() WHERE collection = 'sessions' AND NOT deleted AND (data->>'expires') IS NOT NULL AND (data->>'expires') < to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS')");
    })().catch((e) => { initing = null; throw e; });
  }
  return initing;
}

function apply(rows) {
  let touched = false;
  for (const r of rows) {
    if (!cache.has(r.collection)) cache.set(r.collection, []);
    const list = cache.get(r.collection);
    const i = list.findIndex((x) => x.id === r.id);
    if (r.deleted) { if (i !== -1) list.splice(i, 1); continue; }
    if (i !== -1) {
      const row = list[i];
      for (const k of Object.keys(row)) if (!(k in r.data)) delete row[k];
      Object.assign(row, r.data);
      pos.set(row, Number(r.pos));
    } else {
      const row = { ...r.data };
      pos.set(row, Number(r.pos));
      const last = list[list.length - 1];
      list.push(row);
      if (last && pos.get(last) > Number(r.pos)) touched = true;
    }
    if (!since || r.updated_at > since) since = r.updated_at;
  }
  if (touched) for (const list of cache.values()) list.sort((a, b) => (pos.get(a) || 0) - (pos.get(b) || 0));
}

async function doSync() {
  await init();
  if (!loaded) {
    const { rows } = await q('SELECT collection, id, pos, data, deleted, updated_at FROM tit_store WHERE NOT deleted ORDER BY pos');
    cache.clear();
    apply(rows);
    loaded = true;
  } else if (since) {
    // 10 s overlap so rows committed slightly out of order are never missed
    const { rows } = await q("SELECT collection, id, pos, data, deleted, updated_at FROM tit_store WHERE updated_at > $1::timestamptz - interval '10 seconds' ORDER BY pos", [since]);
    apply(rows);
  } else {
    const { rows } = await q('SELECT collection, id, pos, data, deleted, updated_at FROM tit_store ORDER BY pos');
    apply(rows);
  }
  lastSync = Date.now();
}

/**
 * Refresh the in-memory copy from the database (Postgres mode only).
 * maxAgeMs: skip if refreshed less than this long ago.
 */
function sync(maxAgeMs = 0) {
  if (MODE !== 'postgres') return Promise.resolve();
  if (loaded && Date.now() - lastSync < maxAgeMs) return Promise.resolve();
  if (!syncing) syncing = doSync().finally(() => { syncing = null; });
  return syncing;
}

function list(name) {
  if (MODE === 'files') return loadFile(name);
  if (!cache.has(name)) cache.set(name, []);
  return cache.get(name);
}

async function dbUpsert(name, row) {
  const { rows } = await q(
    `INSERT INTO tit_store (collection, id, data) VALUES ($1, $2, $3::jsonb)
     ON CONFLICT (collection, id) DO UPDATE SET data = EXCLUDED.data, deleted = false, updated_at = clock_timestamp()
     RETURNING pos, updated_at`,
    [name, row.id, JSON.stringify(row)],
  );
  if (rows[0]) pos.set(row, Number(rows[0].pos));
}

// ═════════════════════════════════════════════════════════════
//  Public API (same for both back-ends)
// ═════════════════════════════════════════════════════════════
module.exports = {
  all(name) { return list(name).slice(); },
  find(name, pred) { return list(name).find(pred) || null; },
  filter(name, pred) { return list(name).filter(pred); },

  async insert(name, doc) {
    const row = { id: id(), createdAt: new Date().toISOString(), ...doc };
    list(name).push(row);
    if (MODE === 'files') { await persistFile(name); return row; }
    try { await keep(dbUpsert(name, row)); } catch (e) {
      const l = list(name); const i = l.indexOf(row); if (i !== -1) l.splice(i, 1);
      throw e;
    }
    return row;
  },

  async update(name, rowId, patch) {
    const row = list(name).find((r) => r.id === rowId);
    if (!row) return null;
    Object.assign(row, patch, { updatedAt: new Date().toISOString() });
    if (MODE === 'files') await persistFile(name);
    else await keep(dbUpsert(name, { ...row }).then(() => {}));
    return row;
  },

  async remove(name, rowId) {
    const rows = list(name);
    const i = rows.findIndex((r) => r.id === rowId);
    if (i === -1) return false;
    rows.splice(i, 1);
    if (MODE === 'files') await persistFile(name);
    else await keep(q('UPDATE tit_store SET deleted = true, updated_at = clock_timestamp() WHERE collection = $1 AND id = $2', [name, rowId]));
    return true;
  },

  /** Add n to a number field, safely even when several servers do it at once. */
  async increment(name, rowId, field, n) {
    const row = list(name).find((r) => r.id === rowId);
    if (!row) return null;
    row[field] = (Number(row[field]) || 0) + n;
    if (MODE === 'files') { await persistFile(name); return row; }
    const { rows } = await keep(q(
      `UPDATE tit_store SET data = jsonb_set(data, $3::text[], to_jsonb(COALESCE((data->>$4)::numeric, 0) + $5)), updated_at = clock_timestamp()
       WHERE collection = $1 AND id = $2 RETURNING data`,
      [name, rowId, [field], field, n],
    ));
    if (rows[0]) row[field] = rows[0].data[field];
    return row;
  },

  /**
   * Insert many new rows in one go (ids kept; rows whose id already exists are
   * skipped). Returns how many were added. Used by the import scripts.
   */
  async insertMany(name, docs) {
    const l = list(name);
    const have = new Set(l.map((r) => r.id));
    const rows = [];
    for (const d of docs) {
      const row = { id: d.id || id(), createdAt: d.createdAt || new Date().toISOString(), ...d };
      if (have.has(row.id)) continue;
      have.add(row.id);
      rows.push(row);
    }
    if (!rows.length) return 0;
    if (MODE === 'files') { l.push(...rows); await persistFile(name); return rows.length; }
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      const params = [];
      const values = chunk.map((r, j) => { params.push(name, r.id, JSON.stringify(r)); return `($${j * 3 + 1}, $${j * 3 + 2}, $${j * 3 + 3}::jsonb)`; });
      const { rows: out } = await q(`INSERT INTO tit_store (collection, id, data) VALUES ${values.join(', ')} ON CONFLICT (collection, id) DO NOTHING RETURNING id, pos`, params);
      const posById = new Map(out.map((o) => [o.id, Number(o.pos)]));
      for (const r of chunk) if (posById.has(r.id)) { pos.set(r, posById.get(r.id)); l.push(r); }
    }
    return rows.length;
  },

  /** Insert many rows keeping their ids (used by scripts/migrate-to-db.js). */
  async importRows(name, rows) {
    if (MODE !== 'postgres') throw new Error('importRows needs DATABASE_URL');
    await init();
    for (const r of rows) await dbUpsert(name, { ...r, id: r.id || id() });
  },

  sync,
  init: () => (MODE === 'postgres' ? init() : Promise.resolve()),
  end: () => (pool ? pool.end() : Promise.resolve()),
  MODE,
  DIR,
};
