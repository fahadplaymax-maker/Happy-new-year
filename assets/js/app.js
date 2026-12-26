/* ==========================================================================
   app.js — shared controller for all seven pages
   Curtain page transitions · sound toggle · scroll reveals · page behaviours
   (invitation confetti, reveal fireworks, memory notes, final hearts)
   ========================================================================== */
(function () {
  'use strict';

  const html = document.documentElement;
  const body = document.body;
  const page = body.dataset.page || '';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad = (n) => String(n).padStart(2, '0');

  const FX = window.NY_FX;
  const AUDIO = window.NY_AUDIO;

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

  /* ---------- Curtain transitions ---------- */
  const curtain = $('#curtain');
  let leaving = false;
  let readyFired = false;

  function onReady() {
    if (readyFired) return;
    readyFired = true;
    startReveals();
    if (page === 'reveal') startRevealPage();
    if (page === 'waday') {
      setTimeout(() => body.classList.add('is-dawn'), reduced ? 0 : 550);
    }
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

  function leaveTo(url) {
    if (leaving) return;
    leaving = true;
    if (AUDIO) AUDIO.blip();
    if (!curtain || reduced) {
      if (curtain) curtain.classList.add('is-leaving');
      setTimeout(() => { window.location.href = url; }, reduced ? 60 : 200);
      return;
    }
    curtain.classList.add('is-leaving');
    setTimeout(() => { window.location.href = url; }, 660);
  }

  /* internal navigation goes through the curtain */
  document.addEventListener('click', (ev) => {
    const link = ev.target && ev.target.closest ? ev.target.closest('a[data-nav]') : null;
    if (!link) return;
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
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
  const soundBtn = $('#sound-toggle');
  const soundLabel = $('#sound-label');

  function syncSound() {
    if (!soundBtn) return;
    const on = !!(AUDIO && AUDIO.isOn());
    soundBtn.classList.toggle('is-on', on);
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', on ? 'Awaaz band karein' : 'Awaaz chaloo karein');
    if (soundLabel) soundLabel.textContent = on ? 'Awaaz chaloo' : 'Awaaz band';
  }

  function initSound() {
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
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    items.forEach((el) => io.observe(el));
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
        setTimeout(() => {
          const t = targets()[side];
          const fromX = side === 'a' ? W() * 0.26 : side === 'b' ? W() * 0.74 : W() * 0.5;
          FX.launchRocket(fromX, H() * 0.96, t.x, t.y, opts);
        }, delay);
      };

      launch('a', { palette: 'gold', radius: wide() ? 200 : 142, count: wide() ? 106 : 80 }, 220);
      launch('b', { palette: 'rose', radius: wide() ? 168 : 122, count: wide() ? 92 : 68 }, 660);
      launch('c', { palette: 'aurora', radius: wide() ? 214 : 150, count: wide() ? 112 : 84, willow: true }, 1100);

      setTimeout(() => { if (AUDIO && AUDIO.isOn()) AUDIO.chime(); }, 320);

      /* tap anywhere (except buttons/links) for an extra burst */
      document.addEventListener('pointerdown', (ev) => {
        if (leaving) return;
        if (ev.target && ev.target.closest && ev.target.closest('a, button')) return;
        const x = clamp(ev.clientX, W() * 0.1, W() * 0.9);
        const y = clamp(ev.clientY, 70, H() * 0.6);
        const pals = ['gold', 'rose', 'aurora', 'mixed'];
        const pal = pals[(Math.random() * pals.length) | 0];
        FX.launchRocket(x + (Math.random() * 180 - 90), H() * 0.97, x, y, {
          palette: pal, radius: wide() ? 190 : 138, count: wide() ? 96 : 74, willow: Math.random() < 0.3
        });
        if (AUDIO && AUDIO.isOn()) AUDIO.pop();
      }, { passive: true });
    }
  }

  /* ======================================================================
     Page: KAHANI (03 · memories) — open / close notes
     ====================================================================== */
  function initKahani() {
    document.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('.mcard__toggle') : null;
      if (!btn) return;
      const card = btn.closest('.mcard');
      if (!card) return;
      const open = !card.classList.contains('is-open');
      card.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      const label = $('.mcard__toggle-label', btn);
      if (label) label.textContent = open ? 'Band karo' : 'Ek chhoti si baat padho';
      if (open) {
        if (AUDIO && AUDIO.isOn()) AUDIO.pop();
        const r = btn.getBoundingClientRect();
        flyHearts(r.left + 16, r.top + r.height / 2, 3, false);
      }
    });
  }

  /* ======================================================================
     Page: DUA (07 · final wish) — floating hearts + send a little heart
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
  }

  /* ---------- Boot ---------- */
  function init() {
    initYears();
    initSound();
    if (page === 'home') initHome();
    if (page === 'kahani') initKahani();
    if (page === 'dua') initDua();
    requestAnimationFrame(() => revealPage());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
