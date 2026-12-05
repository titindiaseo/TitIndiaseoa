/**
 * Email notifications via SMTP (set SMTP_* in .env).
 * If SMTP is not configured, emails are written to the console and to
 * storage/outbox.json so nothing is lost and the forms still work.
 */
const nodemailer = require('nodemailer');
const store = require('./store');

let transport = null;
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
// Port 465 = encrypted from the start; 587 and 25 = STARTTLS (upgraded after connecting).
// The port decides, so a mismatched SMTP_SECURE can't break sending
// ('wrong version number' when SMTP_SECURE=true is used with port 587).
const SMTP_SECURE = SMTP_PORT === 465 ? true : [587, 25, 2525].includes(SMTP_PORT) ? false : String(process.env.SMTP_SECURE || '').toLowerCase() === 'true';
if (process.env.SMTP_HOST) {
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    requireTLS: !SMTP_SECURE && SMTP_PORT === 587,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

const FROM = process.env.MAIL_FROM || 'Trinkets Institute of Technology <no-reply@titindia.com>';
const adminTo = () => {
  const row = store.find('settings', (x) => x.key === 'notifyEmails'); // set in Admin → Settings
  return (row && row.value) || process.env.MAIL_TO || 'info@titindia.com';
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function table(fields) {
  return `<table cellpadding="8" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${
    Object.entries(fields).filter(([, v]) => v).map(([k, v]) => `<tr><td style="border:1px solid #ddd;background:#f6f7fb"><b>${esc(k)}</b></td><td style="border:1px solid #ddd">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')
  }</table>`;
}

// On Vercel the function is frozen once the response is sent, so callers must
// await send(); the time limit keeps a slow mail server from hanging the form.
const SEND_TIMEOUT = 15000;
const withTimeout = (p) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error(`no answer from the mail server after ${SEND_TIMEOUT / 1000} s`)), SEND_TIMEOUT);
  p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
});

async function send({ to, subject, html, replyTo }) {
  const msg = { from: FROM, to, subject, html, replyTo };
  if (!transport) {
    console.log(`\n[mail:not-sent – SMTP not configured] To: ${to} | ${subject}`);
    await store.insert('outbox', { to, subject, html });
    return { queued: true };
  }
  try {
    return await withTimeout(transport.sendMail(msg));
  } catch (err) {
    console.error('[mail] send failed:', err.message);
    try { await store.insert('outbox', { to, subject, html, error: err.message, failedAt: new Date().toISOString() }); } catch (_) { /* keep the form working */ }
    return { error: err.message };
  }
}

module.exports = {
  send,
  table,
  /** Notify the institute about a new form submission */
  notifyAdmin(subject, fields, replyTo) {
    return send({ to: adminTo(), subject, replyTo, html: `<h2 style="font-family:Arial">${esc(subject)}</h2>${table(fields)}` });
  },
  configured: () => Boolean(transport),
  adminTo,
};
