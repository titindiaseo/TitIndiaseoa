const clean = (v, max = 500) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Indian mobile (with optional +91 / 0) or any international number of 8–15 digits
function validPhone(p) {
  const digits = p.replace(/[^\d]/g, '');
  if (/^(?:91|0)?[6-9]\d{9}$/.test(digits)) return true;
  return p.trim().startsWith('+') && digits.length >= 8 && digits.length <= 15;
}

function check(rules, body) {
  const data = {};
  const errors = {};
  for (const [field, r] of Object.entries(rules)) {
    const v = clean(body[field], r.max || 500);
    data[field] = v;
    if (r.required && !v) { errors[field] = `${r.label} is required.`; continue; }
    if (!v) continue;
    if (r.type === 'email' && !EMAIL_RE.test(v)) errors[field] = 'Please enter a valid email address.';
    if (r.type === 'phone' && !validPhone(v)) errors[field] = 'Please enter a valid mobile number.';
    if (r.min && v.length < r.min) errors[field] = `${r.label} must be at least ${r.min} characters.`;
    if (r.oneOf && !r.oneOf.has(v)) errors[field] = `Please select a valid ${r.label.toLowerCase()}.`;
  }
  return { data, errors, ok: Object.keys(errors).length === 0 };
}

module.exports = { check, clean, EMAIL_RE };
