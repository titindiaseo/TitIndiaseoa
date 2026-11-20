/* Leads dashboard helpers (no dependencies) */
(function () {
  'use strict';
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  // submit a form when its select changes (range, status, role)
  $$('.js-autosubmit').forEach((s) => s.addEventListener('change', () => s.form && s.form.submit()));

  // confirmations
  $$('.js-confirm').forEach((f) => f.addEventListener('submit', (e) => { if (!window.confirm(f.dataset.confirm || 'Are you sure?')) e.preventDefault(); }));
  $$('.js-confirm-bulk').forEach((b) => b.addEventListener('click', (e) => {
    const form = b.form; const action = form.elements.action.value;
    const n = $$('input[name="ids"]:checked', form).length;
    if (!n) { e.preventDefault(); window.alert('Select at least one lead first.'); return; }
    if (!action) { e.preventDefault(); window.alert('Choose a bulk action.'); return; }
    if (action === 'delete' && !window.confirm(`Delete ${n} lead(s) permanently? This cannot be undone.`)) e.preventDefault();
  }));

  // select all
  $$('.js-check-all').forEach((all) => all.addEventListener('change', () => {
    $$('input[name="ids"]', all.closest('form')).forEach((c) => { c.checked = all.checked; });
  }));

  // whole table row opens the lead (but not when clicking links/checkboxes)
  $$('.js-row-link').forEach((tr) => tr.addEventListener('click', (e) => {
    if (e.target.closest('a, input, button, label')) return;
    window.location.href = tr.dataset.href;
  }));

  // toggles
  $$('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
    const t = document.querySelector(b.dataset.toggle); if (t) { t.hidden = !t.hidden; if (!t.hidden) { const i = t.querySelector('input'); if (i) i.focus(); } }
  }));
  $$('[data-toggle-side]').forEach((b) => b.addEventListener('click', () => document.body.classList.toggle('side-open')));

  // copy to clipboard
  $$('.js-copy').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); const t = b.textContent; b.textContent = 'Copied ✓'; setTimeout(() => { b.textContent = t; }, 1500); } catch (_) { window.prompt('Copy:', b.dataset.copy); }
  }));

  // chart tooltips
  const tip = document.getElementById('adm-tip');
  $$('.chart .ch-hit').forEach((r) => {
    r.addEventListener('mousemove', (e) => { tip.textContent = r.dataset.tip; tip.hidden = false; tip.style.left = `${e.clientX}px`; tip.style.top = `${e.clientY}px`; });
    r.addEventListener('mouseleave', () => { tip.hidden = true; });
  });
}());
