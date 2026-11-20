#!/usr/bin/env node
/**
 * One-time copy of the JSON files in ./storage (users, leads, settings, form
 * views, outbox) into the Postgres database in DATABASE_URL.
 *
 *   DATABASE_URL="postgres://…" npm run db:import
 *   DATABASE_URL="postgres://…" npm run db:import -- --dry     # just show counts
 *
 * Rows keep their ids, so running it twice does not create duplicates.
 * Sign-in sessions are not copied (everyone simply signs in again).
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const DRY = process.argv.includes('--dry');
const SRC = path.resolve(process.env.STORAGE_DIR || path.join(__dirname, '..', 'storage'));

(async () => {
  if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) {
    console.error('Set DATABASE_URL to your Postgres connection string first.');
    process.exit(1);
  }
  const files = fs.existsSync(SRC) ? fs.readdirSync(SRC).filter((f) => f.endsWith('.json') && f !== 'sessions.json') : [];
  if (!files.length) { console.log(`No JSON files in ${SRC} – nothing to copy.`); return; }
  // keep the store from reading ./storage itself
  delete process.env.STORAGE_DIR;
  const store = require('../lib/store');
  for (const f of files) {
    const name = f.replace(/\.json$/, '');
    let rows;
    try { rows = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8')); } catch (e) { console.warn(`skip ${f}: ${e.message}`); continue; }
    if (!Array.isArray(rows)) { console.warn(`skip ${f}: not a list`); continue; }
    console.log(`${DRY ? '[dry] ' : ''}${name}: ${rows.length} row(s)`);
    if (!DRY) await store.importRows(name, rows);
  }
  await store.end();
  console.log(DRY ? 'Dry run – nothing written.' : 'Done.');
})().catch((e) => { console.error(e); process.exit(1); });
