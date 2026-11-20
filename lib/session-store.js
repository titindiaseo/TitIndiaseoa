/** Persistent session store on top of lib/store (survives restarts). */
const session = require('express-session');
const store = require('./store');

class JsonSessionStore extends session.Store {
  get(sid, cb) {
    const row = store.find('sessions', (s) => s.sid === sid);
    if (!row) return cb(null, null);
    if (row.expires && new Date(row.expires) < new Date()) { store.remove('sessions', row.id); return cb(null, null); }
    cb(null, row.data);
  }
  set(sid, data, cb) {
    const expires = data.cookie && data.cookie.expires ? new Date(data.cookie.expires).toISOString() : null;
    const row = store.find('sessions', (s) => s.sid === sid);
    const p = row ? store.update('sessions', row.id, { data, expires }) : store.insert('sessions', { sid, data, expires });
    p.then(() => cb && cb(null), cb);
  }
  destroy(sid, cb) {
    const row = store.find('sessions', (s) => s.sid === sid);
    (row ? store.remove('sessions', row.id) : Promise.resolve()).then(() => cb && cb(null), cb);
  }
  // Sign-ins don't slide (rolling is off), so only re-save when the expiry really
  // changed – otherwise every admin page would cost an extra database write.
  touch(sid, data, cb) {
    const row = store.find('sessions', (s) => s.sid === sid);
    const expires = data.cookie && data.cookie.expires ? new Date(data.cookie.expires).toISOString() : null;
    if (row && (row.expires || null) === expires) return cb && cb(null);
    this.set(sid, data, cb);
  }
}

module.exports = JsonSessionStore;
