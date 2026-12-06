(() => {
  'use strict';

  /* ---------- Exact tag templates (copied verbatim from the spec; do not modify any character) ---------- */
  const MESKI_DECO = '✵ٌٍٍٍٍٍٍٜٜٜٜٜٜٜٜٜٜۘۘۘۘ͜͡🦅𝓜𝓔𝓢𝓚𝓘 ⍣⃝⃟𓀛 ';
  const MESKI_SUFFIX = '𓀛';
  const GHA_DECO = '❃ٌٍٍٍٍٍٍٜٜٜٜٜٜٜٜٜۘۘۘۘ͜͡ 🫧𝓰𝓱𝓪𝓼𝓮𝓭𝓪𝓴⍣⃝⃟𝄞 ';
  const GHA_SUFFIX = '༄🫧';

  const buildMeski = (name) => MESKI_DECO + name + MESKI_SUFFIX;
  const buildGha = (name) => GHA_DECO + name + GHA_SUFFIX;

  /* ---------- Validation (Farsi + spaces only) ---------- */
  const FARSI_RE = /^[آاأإبپتثجچحخدذرزژسشصضطظعغفقکگلمنوهیئءؤ ]+$/u;
  const numberFormatter = new Intl.NumberFormat('fa-IR');
  const faNumber = (v) => numberFormatter.format(v);

  function validateName(raw) {
    const value = raw.replace(/^[\s]+|[\s]+$/g, '');
    if (value.length === 0) return { error: 'لطفاً نام مخاطب را وارد کن.' };
    if (Array.from(value).length > 30) return { error: 'طول نام نباید بیشتر از ۳۰ کاراکتر باشد.' };
    if (!FARSI_RE.test(value)) return { error: 'فقط حروف فارسی و فاصله مجاز است؛ انگلیسی، عدد و نشانه‌ها را حذف کن.' };
    return { name: value };
  }

  /* ---------- DOM ---------- */
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toastMessage');
  const pageEls = [...document.querySelectorAll('[data-page]')];
  const navEls = [...document.querySelectorAll('.nav-item[data-navigate]')];
  const profileImg = document.getElementById('profileImg');
  const profileFallback = document.getElementById('profileFallback');

  const BUILDERS = {
    meski: {
      form: 'meskiForm', input: 'meskiName', wrap: 'meskiWrap', error: 'meskiError', count: 'meskiCount',
      button: 'meskiButton', result: 'meskiResult', tag: 'meskiTag', copy: 'meskiCopy',
      build: buildMeski, doneLabel: 'ساخت تگ مسکی'
    },
    ghasedak: {
      form: 'ghaForm', input: 'ghaName', wrap: 'ghaWrap', error: 'ghaError', count: 'ghaCount',
      button: 'ghaButton', result: 'ghaResult', tag: 'ghaTag', copy: 'ghaCopy',
      build: buildGha, doneLabel: 'ساخت تگ قاصدک'
    }
  };

  let activeView = 'meski';
  let toastTimer = 0;
  let toastHideTimer = 0;
  const prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function showToast(message, kind = 'success') {
    window.clearTimeout(toastTimer);
    window.clearTimeout(toastHideTimer);
    toast.classList.remove('is-visible', 'is-hiding', 'is-error');
    toast.classList.toggle('is-error', kind === 'error');
    toastMessage.textContent = message;
    toast.hidden = false;
    void toast.offsetWidth;
    toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      toast.classList.add('is-hiding');
      toastHideTimer = window.setTimeout(() => {
        toast.hidden = true;
        toast.classList.remove('is-hiding', 'is-error');
      }, 240);
    }, 2500);
  }

  function fallbackCopy(text) {
    if (typeof document.execCommand !== 'function') return false;
    const active = document.activeElement;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.setAttribute('aria-hidden', 'true');
    ta.dir = 'ltr';
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.width = '1px';
    ta.style.height = '1px';
    ta.style.padding = '0';
    ta.style.opacity = '0';
    let ok = false;
    try {
      document.body.appendChild(ta);
      try { ta.focus({ preventScroll: true }); } catch (_) { ta.focus(); }
      ta.select();
      if (typeof ta.setSelectionRange === 'function') ta.setSelectionRange(0, ta.value.length);
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    } finally {
      ta.remove();
      if (active && typeof active.focus === 'function') {
        try { active.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
      }
    }
    return ok;
  }

  async function copyText(text) {
    if (typeof text !== 'string' || text.length === 0) return;
    let ok = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try { await navigator.clipboard.writeText(text); ok = true; }
      catch (_) { ok = fallbackCopy(text); }
    } else {
      ok = fallbackCopy(text);
    }
    if (ok) showToast('تگ با موفقیت کپی شد');
    else showToast('کپی انجام نشد؛ متن تگ را انتخاب و دستی کپی کن.', 'error');
  }

  /* ---------- Builders ---------- */
  Object.keys(BUILDERS).forEach((key) => {
    const cfg = BUILDERS[key];
    const form = document.getElementById(cfg.form);
    const input = document.getElementById(cfg.input);
    const wrap = document.getElementById(cfg.wrap);
    const errorEl = document.getElementById(cfg.error);
    const countEl = document.getElementById(cfg.count);
    const button = document.getElementById(cfg.button);
    const label = button.querySelector('.button-label');
    const result = document.getElementById(cfg.result);
    const tagEl = document.getElementById(cfg.tag);
    const copyBtn = document.getElementById(cfg.copy);
    let currentTag = '';

    const setError = (msg) => {
      errorEl.textContent = msg;
      errorEl.hidden = false;
      wrap.classList.add('has-error');
      input.setAttribute('aria-invalid', 'true');
    };
    const clearError = () => {
      errorEl.textContent = '';
      errorEl.hidden = true;
      wrap.classList.remove('has-error');
      input.setAttribute('aria-invalid', 'false');
    };

    input.addEventListener('input', () => {
      countEl.textContent = `${faNumber(Array.from(input.value.trim()).length)} / ۳۰`;
      if (!errorEl.hidden) clearError();
      result.hidden = true;
      currentTag = '';
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      clearError();
      const validation = validateName(input.value);
      if (validation.error) {
        setError(validation.error);
        input.focus();
        return;
      }
      const name = validation.name;
      const tag = cfg.build(name);
      button.disabled = true;
      input.disabled = true;
      button.classList.add('is-loading');
      label.textContent = 'در حال ساخت...';
      window.setTimeout(() => {
        currentTag = tag;
        tagEl.textContent = tag; // safe: textContent, no HTML injection
        result.hidden = false;
        result.classList.remove('play');
        void result.offsetWidth;
        result.classList.add('play');
        button.disabled = false;
        input.disabled = false;
        button.classList.remove('is-loading');
        label.textContent = cfg.doneLabel;
        const r = result.getBoundingClientRect();
        if (r.bottom > window.innerHeight - 95) {
          result.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'nearest' });
        }
      }, 320);
    });

    copyBtn.addEventListener('click', () => { if (currentTag) copyText(currentTag); });
  });

  /* ---------- Navigation (SPA) ---------- */
  const VALID = ['meski', 'ghasedak', 'channel'];
  const TITLE = { meski: 'ساخت تگ مسکی', ghasedak: 'ساخت تگ قاصدک', channel: 'کانال ما' };

  function setView(view, opts = {}) {
    if (!VALID.includes(view)) view = 'meski';
    const changed = activeView !== view;
    activeView = view;
    pageEls.forEach((page) => {
      const isCur = page.dataset.page === view;
      page.hidden = !isCur;
      page.classList.remove('is-entering');
      if (isCur && changed && opts.animate !== false) {
        void page.offsetWidth;
        page.classList.add('is-entering');
      }
    });
    navEls.forEach((item) => {
      const isCur = item.dataset.navigate === view;
      item.classList.toggle('is-active', isCur);
      if (isCur) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    document.title = `MESKI | GHASEDAK — ${TITLE[view]}`;
    if (changed && opts.scroll !== false) {
      try { window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' }); }
      catch (_) { window.scrollTo(0, 0); }
    }
  }

  function readHash() {
    const req = (window.location.hash || '').replace(/^#/, '');
    return VALID.includes(req) ? req : 'meski';
  }

  function navigate(view) {
    if (!VALID.includes(view) || view === activeView) return;
    window.history.pushState({ view, from: activeView }, '', `#${view}`);
    setView(view, {});
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-navigate]');
    if (link) {
      const view = link.dataset.navigate;
      if (VALID.includes(view)) {
        event.preventDefault();
        navigate(view);
      }
    }
  });

  window.addEventListener('popstate', () => setView(readHash(), {}));
  window.addEventListener('hashchange', () => {
    const req = readHash();
    if (req !== activeView) setView(req, {});
  });

  /* ---------- Profile image fallback ---------- */
  if (profileImg) {
    const showFallback = () => {
      profileImg.hidden = true;
      if (profileFallback) profileFallback.hidden = false;
    };
    profileImg.addEventListener('error', showFallback);
    if (profileImg.complete && profileImg.naturalWidth === 0) showFallback();
  }

  /* ---------- Animated backgrounds ---------- */
  const BG_ITEMS = {
    // Each letter is an independent floating element, not a single moving word.
    bgMeski: [
      ...Array.from('MESKI', value => ({ type: 'text', value, size: 72 })),
      { type: 'text', value: '𓀛', size: 54 },
      { type: 'text', value: '✵', size: 42 }
    ],
    bgGha: [
      ...Array.from('GHASEDAK', value => ({ type: 'text', value, size: 68 })),
      { type: 'svg', sym: 'i-bubble', size: 48 },
      { type: 'svg', sym: 'i-dandelion', size: 56 }
    ]
  };

  function fillBackground(id, items, count) {
    const container = document.getElementById(id);
    if (!container) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const spec = items[i % items.length];
      const el = document.createElement('span');
      if (spec.type === 'svg') {
        el.className = 'bg-sym';
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('class', 'bg-svg');
        const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', `#${spec.sym}`);
        svg.appendChild(use);
        el.appendChild(svg);
      } else {
        el.className = 'bg-word';
        el.textContent = spec.value;
      }
      const x = Math.random() * 100;
      const size = spec.size || (40 + Math.random() * 60);
      // Distinct speed, starting phase, and sideways route for every element.
      const dur = 18 + i * 0.73;
      const delay = (i * 3.17) % dur;
      const sway = ((i % 2 ? -1 : 1) * (14 + (i * 11) % 32)) + 'px';
      const driftX = ((i % 3 - 1) * (20 + (i * 7) % 38)) + 'px';
      const op = 0.14 + Math.random() * 0.10;
      const rot = (Math.random() * 40 - 20).toFixed(1) + 'deg';
      el.style.setProperty('--x', x.toFixed(2) + '%');
      el.style.setProperty('--size', size.toFixed(1) + 'px');
      el.style.setProperty('--dur', dur.toFixed(2) + 's');
      el.style.setProperty('--delay', '-' + delay.toFixed(2) + 's');
      el.style.setProperty('--op', op.toFixed(3));
      el.style.setProperty('--rot', rot);
      el.style.setProperty('--sway', sway);
      el.style.setProperty('--drift-x', driftX);
      frag.appendChild(el);
    }
    container.appendChild(frag);
  }

  /* ---------- Init ---------- */
  const initial = readHash();
  try { window.history.replaceState({ view: initial, from: null }, '', window.location.href); } catch (_) { /* ignore */ }
  setView(initial, { scroll: false });
  fillBackground('bgMeski', BG_ITEMS.bgMeski, 21);
  fillBackground('bgGha', BG_ITEMS.bgGha, 20);
})();
