/* Trinkets Institute of Technology – site scripts (no dependencies) */
(function () {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const csrf = () => ($('meta[name="csrf-token"]') || {}).content || '';

  // Hide images that fail to load (no broken-image icons or stray alt text)
  const markMissing = (img) => img.classList.add('img-missing');
  document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') markMissing(e.target); }, true);
  $$('img').forEach((img) => { if (img.complete && img.naturalWidth === 0 && img.src) markMissing(img); });

  // ── Modals / mobile menu ───────────────────────────────────
  let lastFocus = null;
  function open(id, opts = {}) {
    const el = document.getElementById(id);
    if (!el) return;
    lastFocus = document.activeElement;
    el.setAttribute('aria-hidden', 'false');
    el.classList.add('is-open');
    document.body.classList.add('no-scroll');
    if (opts.tab) switchTab(el, opts.tab);
    if (opts.course) {
      const sel = $('select[name="course"]', el);
      if (sel) sel.value = opts.course;
    }
    const f = $('input:not([type=hidden]):not([tabindex="-1"]), select, button.modal__close', el);
    if (f) setTimeout(() => f.focus(), 50);
    $$('[aria-controls="' + id + '"]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
  }
  function close(el) {
    el.setAttribute('aria-hidden', 'true');
    el.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    const v = $('video', el);
    if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    $$('[aria-controls="' + el.id + '"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (lastFocus) lastFocus.focus();
  }
  function switchTab(modal, tab) {
    $$('[data-tab-panel]', modal).forEach((p) => { p.hidden = p.dataset.tabPanel !== tab; });
  }

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open]');
    if (opener) { e.preventDefault(); open(opener.dataset.open, { tab: opener.dataset.tab, course: opener.dataset.course }); return; }
    const closer = e.target.closest('[data-close]');
    if (closer) { close(closer.closest('.modal, .mobile-menu, .lightbox')); return; }
    const sw = e.target.closest('[data-switch]');
    if (sw) { switchTab(sw.closest('.modal'), sw.dataset.switch); return; }
    // click on backdrop
    if (e.target.classList && (e.target.classList.contains('modal') || e.target.classList.contains('mobile-menu') || e.target.classList.contains('lightbox'))) close(e.target);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $$('.modal.is-open, .mobile-menu.is-open, .lightbox.is-open').forEach(close);
  });

  // Course enquiry popup opens once per visit after 25 s (like the original site)
  try {
    if (!sessionStorage.getItem('tit_popup') && !$('.alert')) {
      setTimeout(() => {
        if (!document.querySelector('.is-open')) { open('enquiry-modal'); sessionStorage.setItem('tit_popup', '1'); }
      }, 25000);
    }
  } catch (_) { /* storage blocked */ }

  // ── AJAX forms ─────────────────────────────────────────────
  function setErrors(form, errors) {
    $$('.field__error', form).forEach((el) => { el.textContent = ''; });
    $$('.is-invalid', form).forEach((el) => el.classList.remove('is-invalid'));
    Object.entries(errors || {}).forEach(([k, msg]) => {
      const holder = $('.field__error[data-for="' + k + '"]', form);
      if (holder) holder.textContent = msg;
      const input = form.elements[k];
      if (input && input.classList) input.classList.add('is-invalid');
    });
  }

  function clientValidate(form) {
    const errors = {};
    $$('input, select, textarea', form).forEach((el) => {
      if (!el.name || el.type === 'hidden' || el.closest('.hp')) return;
      const v = el.value.trim();
      const label = (el.closest('label') && el.closest('label').querySelector('span')) ? el.closest('label').querySelector('span').textContent.replace('*', '').trim() : (el.getAttribute('aria-label') || el.name);
      if (el.required && !v) errors[el.name] = label + ' is required.';
      else if (v && el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) errors[el.name] = 'Please enter a valid email address.';
      else if (v && el.type === 'tel') {
        const d = v.replace(/\D/g, '');
        if (!(/^(?:91|0)?[6-9]\d{9}$/.test(d) || (v.startsWith('+') && d.length >= 8 && d.length <= 15))) errors[el.name] = 'Please enter a valid mobile number.';
      } else if (v && el.minLength > 0 && v.length < el.minLength) errors[el.name] = label + ' must be at least ' + el.minLength + ' characters.';
    });
    const pw = form.elements.password; const pw2 = form.elements.confirm_password;
    if (pw && pw2 && pw.value && pw2.value && pw.value !== pw2.value) errors.confirm_password = 'Passwords do not match.';
    return errors;
  }

  $$('.js-ajax-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = $('.form__msg', form);
      const btn = $('button[type=submit]', form);
      msg.className = 'form__msg'; msg.textContent = '';
      const errs = clientValidate(form);
      setErrors(form, errs);
      if (Object.keys(errs).length) {
        msg.classList.add('is-error'); msg.textContent = 'Please correct the highlighted fields.';
        const first = form.elements[Object.keys(errs)[0]]; if (first && first.focus) first.focus();
        return;
      }
      btn.disabled = true; btn.classList.add('is-loading');
      try {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-CSRF-Token': csrf() },
          body: new URLSearchParams(new FormData(form)),
          credentials: 'same-origin',
        });
        let data = {};
        try { data = await res.json(); } catch (_) { data = { ok: false, message: 'Unexpected server response. Please try again.' }; }
        setErrors(form, data.errors);
        msg.classList.add(data.ok ? 'is-success' : 'is-error');
        msg.textContent = data.message || (data.ok ? 'Done.' : 'Something went wrong.');
        if (data.ok) {
          if (data.download) { window.location.href = data.download; return; }
          if (data.redirect && form.hasAttribute('data-redirect')) { window.location.href = data.redirect; return; }
          form.reset();
          if (window.gtag) window.gtag('event', 'generate_lead', { form: form.action });
        }
      } catch (err) {
        msg.classList.add('is-error');
        msg.textContent = 'Network error. Please check your connection and try again.';
      } finally {
        btn.disabled = false; btn.classList.remove('is-loading');
      }
    });
    // clear field error while typing
    form.addEventListener('input', (e) => {
      if (!e.target.name) return;
      e.target.classList.remove('is-invalid');
      const h = $('.field__error[data-for="' + e.target.name + '"]', form); if (h) h.textContent = '';
    });
  });

  // Admin helpers
  $$('.js-autosubmit').forEach((s) => s.addEventListener('change', () => s.form.submit()));
  $$('.js-confirm').forEach((f) => f.addEventListener('submit', (e) => { if (!window.confirm(f.dataset.confirm || 'Are you sure?')) e.preventDefault(); }));
  $$('.js-print').forEach((b) => b.addEventListener('click', () => window.print()));

  // ── Hero slider ────────────────────────────────────────────
  const slides = $$('.hero__slide');
  if (slides.length > 1) {
    const dots = $$('.hero__dots button');
    let i = 0; let timer;
    const go = (n) => {
      slides[i].classList.remove('is-active'); slides[i].setAttribute('aria-hidden', 'true'); dots[i].classList.remove('is-active');
      i = (n + slides.length) % slides.length;
      slides[i].classList.add('is-active'); slides[i].setAttribute('aria-hidden', 'false'); dots[i].classList.add('is-active');
    };
    const play = () => { clearInterval(timer); timer = setInterval(() => go(i + 1), 6000); };
    dots.forEach((d) => d.addEventListener('click', () => { go(Number(d.dataset.slide)); play(); }));
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) play();
  }

  // ── Counters ───────────────────────────────────────────────
  const counters = $$('.js-count');
  if (counters.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target; const to = Number(el.dataset.to); const t0 = performance.now();
        const step = (t) => { const p = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
        el.textContent = '0'; requestAnimationFrame(step); io.unobserve(el);
      });
    }, { threshold: 0.5 });
    counters.forEach((c) => io.observe(c));
  }

  // ── Sticky header + back to top ────────────────────────────
  const header = $('#site-header'); const toTop = $('.back-to-top');
  const onScroll = () => {
    const y = window.scrollY;
    
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ── Gallery lightbox ───────────────────────────────────────
  const lb = $('#lightbox');
  if (lb) {
    const items = $$('[data-lightbox]'); const img = $('img', lb); let cur = 0;
    const show = (n) => { cur = (n + items.length) % items.length; img.src = $('img', items[cur]).src; img.alt = $('img', items[cur]).alt; };
    items.forEach((it, n) => it.addEventListener('click', () => { show(n); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); document.body.classList.add('no-scroll'); }));
    $('.lightbox__prev', lb).addEventListener('click', () => show(cur - 1));
    $('.lightbox__next', lb).addEventListener('click', () => show(cur + 1));
    document.addEventListener('keydown', (e) => { if (!lb.classList.contains('is-open')) return; if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  }

  // ── Video testimonials ─────────────────────────────────────
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.video-card__btn');
    if (!b) return;
    if (b.dataset.video) {
      const m = $('#video-modal'); const v = $('video', m);
      v.src = b.dataset.video; open('video-modal'); v.play().catch(() => {});
    } else if (b.dataset.youtube) {
      window.open(b.dataset.youtube, '_blank', 'noopener');
    }
  });

  // ── Course page: highlight active tab while scrolling ─────
  const tabLinks = $$('.tabs--sticky a');
  if (tabLinks.length && 'IntersectionObserver' in window) {
    const map = new Map(tabLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const io2 = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { tabLinks.forEach((a) => a.classList.remove('is-active')); const a = map.get(en.target.id); if (a) a.classList.add('is-active'); } });
    }, { rootMargin: '-40% 0px -55% 0px' });
    map.forEach((a, id) => { const s = document.getElementById(id); if (s) io2.observe(s); });
  }
})();
