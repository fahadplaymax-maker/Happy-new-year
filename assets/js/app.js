/* ==========================================================================
   app.js — shared controller for all six pages
   Curtain page transitions · soft page shifts (the page is swapped inside the
   same document, so the background song keeps playing without a pause) ·
   sound toggle · scroll reveals · reading bar · page behaviours (confetti,
   fireworks, the Special Sorry letter's rising dawn, final hearts)
   ========================================================================== */
(function () {
  'use strict';

  const html = document.documentElement;
  const body = document.body;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const FX = window.NY_FX;
  const AUDIO = window.NY_AUDIO;

  let page = body.dataset.page || '';

  /* Soft page shifts need fetch(), which works over http(s). On file:// the
     browser blocks reading other local pages, so those visits fall back to
     normal page loads (the song still resumes from the same line there). */
  const softOK = location.protocol === 'http:' || location.protocol === 'https:';
  const NEWYEAR_CSS = 'assets/css/newyear.css';

  /* ---------- Per-page cleanup: listeners, timers and observers registered
     through these helpers are removed before the next soft page replaces
     this one, so nothing piles up while she wanders through the panns. ---------- */
  let cleanups = [];
  let pageTimers = [];
  let staleStyles = [];

  const onCleanup = (fn) => { cleanups.push(fn); };
  const listenWin = (target, evt, fn, opts) => {
    target.addEventListener(evt, fn, opts);
    cleanups.push(() => target.removeEventListener(evt, fn, opts));
  };
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      pageTimers = pageTimers.filter((t) => t !== id);
      fn();
    }, ms);
    pageTimers.push(id);
    return id;
  };
  function runCleanups() {
    cleanups.forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } });
    cleanups = [];
    pageTimers.forEach((id) => clearTimeout(id));
    pageTimers = [];
  }

  /* ---------- Reduced motion ---------- */
  const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduced = !!(motionQuery && motionQuery.matches);
  if (FX) { FX.init(); FX.setReduced(reduced); }
  if (motionQuery) {
    const onMotion = (e) => {
      reduced = e.matches;
      if (FX) FX.setReduced(reduced);
    };
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotion);
    else if (motionQuery.addListener) motionQuery.addListener(onMotion);
  }

  /* ---------- Dynamic year (December → next year, otherwise this year) ---------- */
  function initYears() {
    const now = new Date();
    const y = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
    $$('[data-year]').forEach((el) => { el.textContent = String(y); });
    document.title = document.title.replace(/\b20\d{2}\b/g, String(y));
  }

  /* ---------- Curtain transitions + soft page shifts ---------- */
  const curtain = $('#curtain');
  const fxCanvas = $('#fx');
  let readbar = null;
  let updateReadbar = null;
  let revealIO = null;
  let leaving = false;
  let readyFired = false;
  let navToken = 0;

  function onReady() {
    if (readyFired) return;
    readyFired = true;
    startReveals();
    if (page === 'reveal') startRevealPage();
  }

  function revealPage() {
    if (!curtain) { body.classList.add('is-ready'); onReady(); return; }
    curtain.classList.add('is-loading');
    const hold = reduced ? 40 : 460;
    setTimeout(() => {
      curtain.classList.remove('is-loading');
      curtain.classList.add('is-revealed');
      body.classList.add('is-ready');
      onReady();
    }, hold);
  }

  /* ---- fetching the next static pann ---- */
  const pageCache = new Map();

  function absUrl(href) {
    try { return new URL(href, location.href); } catch (e) { return null; }
  }
  function sameSite(u) {
    return !!u && u.origin === location.origin && (u.protocol === 'http:' || u.protocol === 'https:');
  }
  function pageKey(u) { return u.origin + u.pathname + u.search; }

  function fetchPage(u) {
    const key = pageKey(u);
    if (pageCache.has(key)) return Promise.resolve(pageCache.get(key));
    return fetch(key, { credentials: 'same-origin' }).then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    }).then((text) => {
      pageCache.set(key, text);
      if (pageCache.size > 8) pageCache.delete(pageCache.keys().next().value);
      return text;
    });
  }

  /* warm the next page on hover / touch so the swap is instant */
  function prefetchLink(target) {
    if (!softOK || !target || !target.closest) return;
    const link = target.closest('a[data-nav]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    const u = absUrl(href);
    if (u && sameSite(u)) fetchPage(u).catch(() => { /* a real click will retry */ });
  }
  document.addEventListener('pointerover', (ev) => prefetchLink(ev.target), { passive: true });
  document.addEventListener('touchstart', (ev) => prefetchLink(ev.target), { passive: true });

  /* ---- keeping the right stylesheets for the pann being entered ---- */
  function syncStyles(nextDoc) {
    const wanted = $$('link[rel="stylesheet"]', nextDoc.head).map((l) => l.getAttribute('href'));
    const live = $$('link[rel="stylesheet"]', document.head);
    const liveHrefs = live.map((l) => l.getAttribute('href'));
    const anchor = live.find((l) => l.getAttribute('href') === NEWYEAR_CSS) || null;
    const loads = [];
    wanted.forEach((href) => {
      if (liveHrefs.indexOf(href) !== -1) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      loads.push(new Promise((resolve) => {
        link.addEventListener('load', resolve, { once: true });
        link.addEventListener('error', resolve, { once: true });
        setTimeout(resolve, 2500);
      }));
      /* newyear.css always stays last in the cascade */
      document.head.insertBefore(link, anchor && anchor.parentNode === document.head ? anchor : null);
    });
    staleStyles = live.filter((l) => wanted.indexOf(l.getAttribute('href')) === -1);
    return Promise.all(loads);
  }

  /* ---- head + body swap ---- */
  function syncMeta(nextDoc) {
    const t = nextDoc.querySelector('title');
    if (t) document.title = t.textContent;
    ['description', 'theme-color', 'color-scheme'].forEach((name) => {
      const src = nextDoc.querySelector('meta[name="' + name + '"]');
      const dst = document.querySelector('head meta[name="' + name + '"]');
      if (src && dst) dst.setAttribute('content', src.getAttribute('content') || '');
    });
  }

  function swapBody(nextDoc) {
    /* keep the live curtain, particle canvas and reading bar (the curtain is
       never detached, so its transition does not restart) */
    const keep = [];
    if (curtain) keep.push(curtain);
    if (fxCanvas) keep.push(fxCanvas);
    if (readbar) keep.push(readbar);
    Array.from(body.children).forEach((el) => { if (keep.indexOf(el) === -1) el.remove(); });

    /* data-page, data-mood, ... come from the pann being entered */
    Array.from(body.attributes).forEach((a) => { if (a.name.indexOf('data-') === 0) body.removeAttribute(a.name); });
    Array.from(nextDoc.body.attributes).forEach((a) => { if (a.name.indexOf('data-') === 0) body.setAttribute(a.name, a.value); });
    body.removeAttribute('style');
    body.className = '';

    /* everything fresh sits before the curtain: sprite, sky, topbar, main */
    Array.from(nextDoc.body.children).forEach((child) => {
      const tag = child.tagName;
      if (tag === 'SCRIPT' || tag === 'NOSCRIPT') return;
      if (child.id === 'curtain' || child.id === 'fx' || child.classList.contains('readbar')) return;
      body.insertBefore(document.importNode(child, true), curtain || null);
    });

    /* the curtain's little note follows the page being entered */
    const noteSrc = nextDoc.querySelector('.curtain__note');
    const noteDst = curtain ? $('.curtain__note', curtain) : null;
    if (noteSrc && noteDst && noteSrc.textContent.trim()) noteDst.textContent = noteSrc.textContent.trim();
  }

  function focusMain() {
    const main = $('main');
    if (!main) return;
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    try { main.focus({ preventScroll: true }); } catch (e) { /* older browsers */ }
  }

  async function softArrive(text, u, push, token) {
    const nextDoc = new DOMParser().parseFromString(text, 'text/html');
    if (!nextDoc || !nextDoc.body || !nextDoc.body.dataset.page) throw new Error('bad page');

    await syncStyles(nextDoc);
    if (token !== navToken) return;

    /* let go of the old pann */
    runCleanups();
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
    if (FX) FX.clear();

    /* bring in the new one */
    syncMeta(nextDoc);
    swapBody(nextDoc);
    staleStyles.forEach((l) => l.remove());
    staleStyles = [];

    /* address bar + fresh start at the top (instant, even with smooth scroll) */
    if (push) { try { history.pushState({ ny: true }, '', u.href); } catch (e) { /* ignore */ } }
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    html.style.scrollBehavior = '';

    page = body.dataset.page || '';
    bootPage(true);

    /* one frame later the new pann is painted under the curtain — lift it */
    requestAnimationFrame(() => {
      if (token !== navToken) return;
      leaving = false;
      body.classList.add('is-ready');
      onReady();
      if (curtain) {
        curtain.classList.remove('is-leaving');
        curtain.classList.add('is-revealed');
      }
      focusMain();
    });
  }

  async function softLeave(u) {
    leaving = true;
    const token = ++navToken;
    const t0 = performance.now();
    if (AUDIO) AUDIO.blip();
    if (curtain) curtain.classList.add('is-leaving');
    const wait = reduced ? 40 : 660;
    const same = u.pathname === location.pathname && u.search === location.search;
    try {
      const text = await fetchPage(u);
      const left = wait - (performance.now() - t0);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
      if (token !== navToken) return;
      await softArrive(text, u, !same, token);
    } catch (e) {
      if (token !== navToken) return;
      /* anything unexpected (offline, an ancient browser) → a normal page load */
      window.location.href = u.href;
    }
  }

  /* Back / Forward inside the journey: same soft swap, no new history entry */
  async function softHistory() {
    if (!softOK) return;
    const token = ++navToken;
    const href = location.href;
    let u;
    try { u = new URL(href); } catch (e) { return; }
    leaving = true;
    if (AUDIO) AUDIO.blip();
    if (curtain) curtain.classList.add('is-leaving');
    const wait = reduced ? 40 : 420;
    const t0 = performance.now();
    try {
      const text = await fetchPage(u);
      const left = wait - (performance.now() - t0);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
      if (token !== navToken) return;
      await softArrive(text, u, false, token);
    } catch (e) {
      if (token !== navToken) return;
      location.reload();
    }
  }

  window.addEventListener('popstate', () => { if (softOK) softHistory(); });

  /* Normal page load (used on file:// and as a fallback) */
  function fullLeave(href) {
    leaving = true;
    if (AUDIO) AUDIO.blip();
    if (!curtain || reduced) {
      if (curtain) curtain.classList.add('is-leaving');
      setTimeout(() => { window.location.href = href; }, reduced ? 60 : 200);
      return;
    }
    curtain.classList.add('is-leaving');
    setTimeout(() => { window.location.href = href; }, 660);
  }

  function leaveTo(href) {
    if (leaving) return;
    const u = absUrl(href);
    if (softOK && sameSite(u)) { softLeave(u); return; }
    fullLeave(href);
  }

  /* internal navigation goes through the curtain */
  document.addEventListener('click', (ev) => {
    const link = ev.target && ev.target.closest ? ev.target.closest('a[data-nav]') : null;
    if (!link) return;
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
    if (link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href || href.charAt(0) === '#' || link.target === '_blank') return;
    ev.preventDefault();
    leaveTo(href);
  });

  window.addEventListener('pageshow', (ev) => {
    if (!ev.persisted) return;
    leaving = false;
    if (curtain) {
      curtain.classList.remove('is-leaving', 'is-loading');
      curtain.classList.add('is-revealed');
    }
    body.classList.add('is-ready');
  });

  /* ---------- Sound toggle ---------- */
  let soundBtn = null;
  let soundLabel = null;

  function syncSound() {
    if (!soundBtn) return;
    const on = !!(AUDIO && AUDIO.isOn());
    soundBtn.classList.toggle('is-on', on);
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', on ? 'Awaaz band karein' : 'Awaaz chaloo karein');
    if (soundLabel) soundLabel.textContent = on ? 'Awaaz chaloo' : 'Awaaz band';
  }

  function initSound() {
    soundBtn = $('#sound-toggle');
    soundLabel = $('#sound-label');
    if (!soundBtn) return;
    if (!AUDIO || !AUDIO.supported) {
      soundBtn.hidden = true;
      return;
    }
    syncSound();
    soundBtn.addEventListener('click', () => {
      const nowOn = AUDIO.toggle();
      syncSound();
      if (nowOn) AUDIO.chime();
    });
  }

  /* ---------- Scroll reveals ---------- */
  function startReveals() {
    const items = $$('.rv');
    if (!items.length) return;
    const settle = (el) => {
      el.classList.add('rv-done');
    };
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => { el.classList.add('in'); settle(el); });
      return;
    }
    if (revealIO) revealIO.disconnect();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('in');
        io.unobserve(el);
        /* once the entrance is over, let hover effects respond instantly */
        setTimeout(() => settle(el), 1300);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    revealIO = io;
    items.forEach((el) => io.observe(el));
  }

  /* ---------- Reading progress: a thin line at the very top of the screen ---------- */
  function initReadbar() {
    if (readbar) { if (updateReadbar) updateReadbar(); return; }
    readbar = document.createElement('i');
    readbar.className = 'readbar';
    readbar.setAttribute('aria-hidden', 'true');
    body.appendChild(readbar);
    let ticking = false;
    const update = () => {
      ticking = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const p = max > 40 ? clamp(window.scrollY / max, 0, 1) : 0;
      readbar.style.transform = 'scaleX(' + (Math.round(p * 1000) / 1000) + ')';
    };
    updateReadbar = update;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', onScroll);
    update();
  }

  /* ---------- Festive sky: twinkling fairy lights ---------- */
  function initLights() {
    if (reduced) return;
    const bg = $('.bg');
    if (!bg) return;
    const wrap = document.createElement('span');
    wrap.className = 'bg__lights';
    wrap.setAttribute('aria-hidden', 'true');
    const cols = ['#ffe07a', '#ff9a5a', '#ff7aa2', '#8fe6d8', '#ffffff', '#ffd36b'];
    /* R2 low-discrepancy sequence: evenly scattered stars, never a cluster */
    const R2X = 0.7548776662;
    const R2Y = 0.5698402909;
    const n = window.innerWidth < 640 ? 10 : 16;
    let out = '';
    for (let i = 0; i < n; i++) {
      const x = (3 + ((0.5 + i * R2X) % 1) * 94).toFixed(1);
      const y = (4 + ((0.5 + i * R2Y) % 1) * 88).toFixed(1);
      const size = (0.55 + (((i * 5) % 7) / 7) * 1.0).toFixed(2);
      const dur = (3.4 + (((i * 3) % 5) / 5) * 3.6).toFixed(1);
      const delay = (-(((i * 2) % 3) / 3) * 6).toFixed(1);
      const c = cols[i % cols.length];
      out += '<i class="bg__light" style="--x:' + x + '%;--y:' + y + '%;--s:' + size + 'rem;--dur:' + dur + 's;--delay:' + delay + 's;--lc:' + c + '">✦</i>';
    }
    wrap.innerHTML = out;
    bg.appendChild(wrap);
  }

  /* ---------- Live typography: split display lines into bouncing letters ---------- */
  function initKinetic() {
    const els = $$('[data-kinetic]');
    if (!els.length) return;
    els.forEach((el) => {
      const text = el.textContent.replace(/\s+/g, ' ').trim();
      if (!text) return;
      const words = text.split(' ');
      const frag = document.createDocumentFragment();
      let idx = 0;
      words.forEach((word, w) => {
        const wEl = document.createElement('span');
        wEl.className = 'k-word';
        wEl.setAttribute('aria-hidden', 'true');
        Array.from(word).forEach((ch) => {
          const c = document.createElement('span');
          c.className = 'k-letter';
          c.style.setProperty('--ki', String(idx++));
          c.textContent = ch;
          wEl.appendChild(c);
        });
        frag.appendChild(wEl);
        if (w < words.length - 1) frag.appendChild(document.createTextNode(' '));
      });
      const i = parseFloat(getComputedStyle(el).getPropertyValue('--i')) || 0;
      el.style.setProperty('--kd', (0.2 + i * 0.11).toFixed(2) + 's');
      el.setAttribute('aria-label', text);
      el.classList.add('kin-ready');
      el.textContent = '';
      el.appendChild(frag);
    });
  }

  /* ---------- Flying hearts ---------- */
  const HEART_COLORS = ['#ff8fa6', '#ffd0a8', '#ff6a9a', '#ffe0b0', '#ff9b7a', '#c79bff'];
  const HEART_PATH = 'M16 29S0 19.4 0 9.4C0 4.2 4.1 0 9.2 0 12 0 14.6 1.3 16 3.4 17.4 1.3 20 0 22.8 0 27.9 0 32 4.2 32 9.4 32 19.4 16 29 16 29Z';

  function flyHearts(x, y, count, power) {
    if (reduced || typeof document.body.animate !== 'function') return;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'fly-heart';
      const size = 14 + Math.random() * (power ? 22 : 12);
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.style.setProperty('--c', HEART_COLORS[(Math.random() * HEART_COLORS.length) | 0]);
      el.innerHTML = '<svg viewBox="0 0 32 29" aria-hidden="true"><path d="' + HEART_PATH + '"/></svg>';
      document.body.appendChild(el);

      const angle = -Math.PI / 2 + (Math.random() - 0.5) * (power ? 2.3 : 1.3);
      const dist = (power ? 120 : 48) + Math.random() * (power ? 210 : 56);
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - (power ? 34 : 12);
      const rot = (Math.random() * 60 - 30).toFixed(0);

      const anim = el.animate([
        { transform: 'translate(-50%, -50%) scale(.3) rotate(0deg)', opacity: 0 },
        {
          transform: 'translate(calc(-50% + ' + (dx * 0.35).toFixed(1) + 'px), calc(-50% + ' + (dy * 0.5).toFixed(1) + 'px)) scale(1.15) rotate(' + (rot * 0.4).toFixed(0) + 'deg)',
          opacity: 1, offset: 0.28
        },
        {
          transform: 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + (dy - 54).toFixed(1) + 'px)) scale(.65) rotate(' + rot + 'deg)',
          opacity: 0
        }
      ], { duration: 1000 + Math.random() * 750, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });

      const remove = () => { if (el.parentNode) el.parentNode.removeChild(el); };
      anim.onfinish = remove;
      anim.oncancel = remove;
    }
  }

  /* ======================================================================
     Page: HOME (01 · invitation)
     ====================================================================== */
  function initHome() {
    const btn = $('#open-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      if (leaving) return;
      const r = btn.getBoundingClientRect();
      if (FX && !reduced) {
        FX.confetti(r.left + r.width / 2, r.top + r.height * 0.42, { count: window.innerWidth < 640 ? 44 : 72 });
      }
      if (AUDIO && AUDIO.isOn()) AUDIO.chime();
      const wait = reduced ? 0 : 430;
      setTimeout(() => leaveTo('naya-saal.html'), wait);
    });
  }

  /* ======================================================================
     Page: REVEAL (02 · Naya Saal) — fireworks + tap for more
     ====================================================================== */
  function startRevealPage() {
    if (!FX) return;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const wide = () => W() >= 768;
    const title = $('.reveal__title');

    if (!reduced) {
      /* gold dust rising from the bottom edge */
      FX.goldDust({
        x: W() / 2, y: H() * 0.92, width: Math.min(W() * 0.94, 1040), height: H() * 0.08,
        duration: 5.6, rate: 14, spawnBurst: 8, speed: 1.05, lifeMin: 2.6, lifeMax: 4.8
      });

      const targets = () => {
        const r = title ? title.getBoundingClientRect() : { top: H() * 0.3, height: H() * 0.2 };
        const top = clamp(r.top + r.height * 0.1, 90, H() * 0.5);
        return {
          a: { x: clamp(W() * 0.2, 78, W() - 78), y: clamp(top + r.height * 0.02, 84, H() * 0.5) },
          b: { x: clamp(W() * 0.8, 78, W() - 78), y: clamp(top - r.height * 0.1, 80, H() * 0.46) },
          c: { x: W() * 0.5, y: clamp(r.top - 28, 70, H() * 0.4) }
        };
      };

      const launch = (side, opts, delay) => {
        later(() => {
          const t = targets()[side];
          const fromX = side === 'a' ? W() * 0.26 : side === 'b' ? W() * 0.74 : W() * 0.5;
          FX.launchRocket(fromX, H() * 0.96, t.x, t.y, opts);
        }, delay);
      };

      launch('a', { palette: 'gold', radius: wide() ? 200 : 142, count: wide() ? 106 : 80 }, 220);
      launch('b', { palette: 'rose', radius: wide() ? 168 : 122, count: wide() ? 92 : 68 }, 660);
      launch('c', { palette: 'aurora', radius: wide() ? 214 : 150, count: wide() ? 112 : 84, willow: true }, 1100);

      later(() => { if (AUDIO && AUDIO.isOn()) AUDIO.chime(); }, 320);

      /* tap anywhere (except buttons/links) for an extra burst */
      const onTap = (ev) => {
        if (leaving || page !== 'reveal') return;
        if (ev.target && ev.target.closest && ev.target.closest('a, button')) return;
        const x = clamp(ev.clientX, W() * 0.1, W() * 0.9);
        const y = clamp(ev.clientY, 70, H() * 0.6);
        const pals = ['gold', 'rose', 'aurora', 'mixed'];
        const pal = pals[(Math.random() * pals.length) | 0];
        FX.launchRocket(x + (Math.random() * 180 - 90), H() * 0.97, x, y, {
          palette: pal, radius: wide() ? 190 : 138, count: wide() ? 96 : 74, willow: Math.random() < 0.3
        });
        if (AUDIO && AUDIO.isOn()) AUDIO.pop();
      };
      document.addEventListener('pointerdown', onTap, { passive: true });
      onCleanup(() => document.removeEventListener('pointerdown', onTap));
    }
  }

  /* ======================================================================
     Page: SHAK (03 · ek sachi baat) — one Special Sorry, "Suno Meri Jaan...".
     The cold night warms into dawn as she reads; a golden thread fills down
     the letter; the cute sorry notes pop hearts when tapped; reaching the
     final shout sets a little flock of hearts free.
     ====================================================================== */
  function initShak() {
    const sps = $('.sps');
    const dawn = $('.bg__dawn');
    const warmZone = $('.sps__h--maan');
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = window.innerHeight || 1;
      if (dawn && warmZone) {
        /* Rising dawn: 0 while the cold night head is on screen, 1 by the
           time the first "Maan Jao Na Meri Jaan..." reaches mid-viewport. */
        const top = warmZone.getBoundingClientRect().top;
        const p = clamp((vh * 0.9 - top) / (vh * 0.5), 0, 1);
        body.style.setProperty('--warm', p.toFixed(3));
        body.classList.toggle('is-warm', p > 0.5);
      }
      if (sps) {
        /* Golden reading thread: 0 when the letter enters the lower screen,
           1 by the time its last line leaves the upper screen. */
        const r = $('.sps__in', sps).getBoundingClientRect();
        const span = r.height - vh * 0.4;
        const p = span > 0 ? clamp((vh * 0.7 - r.top) / span, 0, 1) : 0;
        sps.style.setProperty('--sp', p.toFixed(3));
      }
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    listenWin(window, 'scroll', onScroll, { passive: true });
    listenWin(window, 'resize', onScroll);
    listenWin(window, 'load', onScroll);
    update();

    if (!sps) return;

    /* Cute sorry notes: every tap is a tiny jelly pop + a puff of hearts */
    $$('.sps-note', sps).forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.classList.remove('is-pop');
        void btn.offsetWidth;
        btn.classList.add('is-pop');
        setTimeout(() => btn.classList.remove('is-pop'), 720);
        const r = btn.getBoundingClientRect();
        flyHearts(r.left + r.width / 2, r.top + r.height / 2, 7, false);
        if (AUDIO && AUDIO.isOn()) AUDIO.pop();
      });
    });

    /* Finale: when "I'M REALLY SORRY, MERI JAAN!" arrives, set hearts free */
    const finale = $('.sps__finale', sps);
    if (finale && !reduced && typeof document.body.animate === 'function' && 'IntersectionObserver' in window) {
      const release = () => {
        const r = finale.getBoundingClientRect();
        const W = window.innerWidth || 1;
        const vh = window.innerHeight || 1;
        const cx = clamp(r.left + r.width / 2, 70, W - 70);
        const cy = clamp(r.top + Math.min(r.height * 0.3, vh * 0.36), 90, vh - 90);
        const side = Math.min(170, r.width * 0.32);
        flyHearts(cx, cy, 14, true);
        later(() => flyHearts(cx - side, cy + 34, 8, false), 260);
        later(() => flyHearts(cx + side, cy + 34, 8, false), 500);
        if (AUDIO && AUDIO.isOn()) later(() => AUDIO.chime(), 160);
      };
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          release();
        });
      }, { threshold: 0.32, rootMargin: '0px 0px -8% 0px' });
      io.observe(finale);
      onCleanup(() => io.disconnect());
    }
  }

  /* ======================================================================
     Page: DUA (06 · final wish) — floating hearts + send a little heart
     ====================================================================== */
  function initDua() {
    const floaters = $('.floaters');
    if (floaters && !reduced) {
      const n = window.innerWidth < 640 ? 8 : 12;
      const rnd = (() => {
        let s = 2027;
        return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      })();
      let htmlStr = '';
      for (let i = 0; i < n; i++) {
        const x = (i / n) * 96 + 2 + rnd() * 4;
        const size = 10 + rnd() * 20;
        const dur = 16 + rnd() * 12;
        const delay = -(rnd() * dur);
        const o = (0.16 + rnd() * 0.24).toFixed(2);
        htmlStr += '<span class="float-heart" style="--x:' + x.toFixed(1) + '%;--s:' + size.toFixed(1) + 'px;--dur:' + dur.toFixed(1) + 's;--delay:' + delay.toFixed(1) + 's;--o:' + o + '"><svg viewBox="0 0 32 29" aria-hidden="true"><path d="' + HEART_PATH + '"/></svg></span>';
      }
      floaters.innerHTML = htmlStr;
    }

    const btn = $('#heart-btn');
    const note = $('#heart-note');
    if (!btn) return;

    const notes = [
      'Ek chhota sa dil, poori mohabbat ke saath.',
      'Aur ek… kyunke tumhari koi hadd nahi.',
      'Jitne chaho, utne. Ye sab tumhare hain. ♥',
      'Har dafa, phir se — sirf tumhare liye.'
    ];
    let clicks = 0;
    let noteTimer = 0;

    btn.addEventListener('click', () => {
      const r = btn.getBoundingClientRect();
      flyHearts(r.left + r.width / 2, r.top + r.height / 2, 14, true);
      btn.classList.remove('is-beating');
      void btn.offsetWidth;
      btn.classList.add('is-beating');
      setTimeout(() => btn.classList.remove('is-beating'), 850);

      if (note) {
        note.textContent = notes[clicks % notes.length];
        clicks++;
        note.classList.add('is-on');
        clearTimeout(noteTimer);
        noteTimer = setTimeout(() => note.classList.remove('is-on'), 3800);
      }
      if (AUDIO && AUDIO.isOn()) AUDIO.spark();
    });
    onCleanup(() => clearTimeout(noteTimer));
  }

  /* ---------- Boot (runs on the first load, and again after every soft page shift) ---------- */
  function bootPage(soft) {
    readyFired = false;
    initYears();
    initSound();
    initLights();
    initKinetic();
    initReadbar();
    if (page === 'home') initHome();
    if (page === 'shak') initShak();
    if (page === 'dua') initDua();
    if (!soft) requestAnimationFrame(() => revealPage());
  }

  function init() {
    if (softOK) {
      try {
        history.replaceState({ ny: true }, '', location.href);
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      } catch (e) { /* ignore */ }
    }
    bootPage(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
