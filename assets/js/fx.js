/* ==========================================================================
   fx.js — lightweight canvas engine (window.NY_FX)
   • Fireworks: rising rockets with ember trails → soft blooming bursts
   • Gold dust: champagne particles drifting upward from an emitter
   • Confetti: paper bursts for the invitation button
   Small particle budget, DPR capped at 2, rAF stops itself when the sky is calm.
   ========================================================================== */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const canvas = document.getElementById('fx');
  const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;

  const PALETTES = {
    gold: ['#fff0d2', '#ffd08a', '#ffb35c', '#fff7e6'],
    rose: ['#ffd3de', '#ff8fb0', '#ffe9ef', '#ff5f93'],
    aurora: ['#ffd08a', '#ff8a7a', '#ff5fa2', '#c79bff', '#fff2dc', '#ffb86b'],
    mixed: ['#ffd08a', '#ff8fb0', '#fff2dc', '#ff7a6a', '#c79bff', '#ffb86b']
  };
  const CONFETTI_COLORS = ['#ffd08a', '#ff6a55', '#ff3e8f', '#8c5bff', '#fff2dc', '#ffb86b'];

  let W = 0, H = 0, dpr = 1;
  let running = false, rafId = 0, lastT = 0;
  let particles = [], rockets = [], emitters = [], flashes = [];
  let reduced = false;

  function isMobile() { return W < 640; }
  function maxParticles() { return isMobile() ? 470 : 880; }
  function rand(min, max) {
    if (min === undefined) return Math.random();
    if (max === undefined) return Math.random() * min;
    return min + Math.random() * (max - min);
  }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  function resize() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---------- Emitters: rising gold dust ---------- */
  function goldDust(opts) {
    if (reduced) return;
    const o = opts || {};
    const e = {
      x: o.x != null ? o.x : W / 2,
      y: o.y != null ? o.y : H * 0.8,
      width: o.width != null ? o.width : W * 0.6,
      height: o.height != null ? o.height : 40,
      rate: (o.rate || 18) * (isMobile() ? 0.72 : 1),
      duration: o.duration != null ? o.duration : 4,
      age: 0,
      acc: 0,
      speed: o.speed || 1,
      palette: PALETTES[o.palette] || PALETTES.gold,
      sizeMin: o.sizeMin || 1,
      sizeMax: o.sizeMax || 2.4,
      lifeMin: o.lifeMin || 2.4,
      lifeMax: o.lifeMax || 4.2
    };
    emitters.push(e);
    for (let i = 0; i < (o.spawnBurst || 0); i++) spawnDust(e, rand(-0.25, 0.35) * e.duration);
    start();
  }

  function spawnDust(e, preAge) {
    if (particles.length >= maxParticles()) return;
    const life = rand(e.lifeMin, e.lifeMax);
    const baseX = e.x + rand(-0.5, 0.5) * e.width;
    const y = e.y + rand(-0.5, 0.5) * e.height;
    const speed = rand(16, 52) * e.speed;
    const p = {
      type: 'dust',
      baseX: baseX, x: baseX, y: y,
      vy: -speed,
      sway: rand(8, 26),
      freq: rand(1.1, 2.4),
      phase: rand(0, TAU),
      age: 0, life: life, maxLife: life,
      size: rand(e.sizeMin, e.sizeMax),
      color: pick(e.palette)
    };
    if (preAge > 0) {
      p.age = Math.min(preAge, life * 0.7);
      p.life = life - p.age;
      p.y = y - speed * p.age * 0.8;
    }
    particles.push(p);
  }

  /* ---------- Rockets + fireworks ---------- */
  function launchRocket(fromX, fromY, toX, toY, opts) {
    if (reduced) return;
    const o = Object.assign({}, opts || {});
    const dist = Math.hypot(toX - fromX, toY - fromY);
    const dur = o.duration || Math.max(0.62, Math.min(1.05, dist / 800 + 0.34));
    rockets.push({
      p0: { x: fromX, y: fromY },
      p1: { x: toX, y: toY },
      ctrl: { x: (fromX + toX) / 2 + rand(-46, 46), y: (fromY + toY) / 2 - rand(0, 40) },
      t: 0, dur: dur, opts: o, trailAcc: 0,
      color: o.rocketColor || '#ffe6b8'
    });
    start();
  }

  function rocketPoint(r, t) {
    const u = 1 - t;
    return {
      x: u * u * r.p0.x + 2 * u * t * r.ctrl.x + t * t * r.p1.x,
      y: u * u * r.p0.y + 2 * u * t * r.ctrl.y + t * t * r.p1.y
    };
  }

  function explode(x, y, opts) {
    if (reduced) return;
    const o = opts || {};
    const mobile = isMobile();
    const baseCount = o.count || (mobile ? 54 : 84);
    const count = Math.round(baseCount * (mobile ? 0.84 : 1));
    const radius = (o.radius || (mobile ? 112 : 150)) * (mobile ? 0.94 : 1);
    const palette = PALETTES[o.palette] || PALETTES.aurora;

    flashes.push({ x: x, y: y, r0: 8, r1: radius * 1.55, life: 0.6, maxLife: 0.6 });

    for (let i = 0; i < count; i++) {
      if (particles.length >= maxParticles()) break;
      const ring = (i / count) * TAU + rand(0, 0.26);
      const inner = i % 5 === 0;
      const speed = radius * (0.3 + Math.pow(rand(), 0.55) * 0.74) * (inner ? 0.42 : 1);
      const glitter = !inner && rand() < 0.32;
      const life = (glitter ? 1.15 : 1.3) + rand() * (o.willow ? 1.4 : 0.9);
      particles.push({
        type: glitter ? 'glitter' : 'spark',
        x: x, y: y,
        vx: Math.cos(ring) * speed,
        vy: Math.sin(ring) * speed * 0.96 - 12,
        age: 0, life: life, maxLife: life,
        size: inner ? 2.2 + rand(0, 1.2) : (glitter ? 1.1 + rand(0, 1.1) : 1.5 + rand(0, 1.4)),
        color: inner ? '#fff8ea' : pick(palette),
        drag: glitter ? 0.958 : 0.972,
        gravity: (o.willow ? 82 : 46) + rand(0, 20),
        twinkle: glitter || rand() < 0.42,
        phase: rand(0, TAU),
        freq: 9 + rand(0, 15),
        glitter: glitter
      });
    }
    start();
  }

  /* ---------- Confetti (invitation button) ---------- */
  function confetti(x, y, opts) {
    if (reduced) return;
    const o = opts || {};
    const count = o.count || (isMobile() ? 46 : 74);
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.5;
      const speed = (o.speed || 430) * (0.35 + Math.random() * 0.85);
      const life = 1.5 + Math.random() * 1.1;
      particles.push({
        type: 'confetti',
        x: x + rand(-14, 14), y: y + rand(-8, 8),
        vx: Math.cos(angle) * speed + rand(-90, 90),
        vy: Math.sin(angle) * speed - rand(40, 180),
        age: 0, life: life, maxLife: life,
        w: rand(5, 10), h: rand(8, 16),
        rot: rand(0, TAU), vr: rand(-9, 9),
        drag: 0.982, gravity: 620 + rand(0, 160),
        color: pick(CONFETTI_COLORS)
      });
    }
    start();
  }

  /* ---------- Simulation ---------- */
  function step(dt) {
    for (let i = emitters.length - 1; i >= 0; i--) {
      const e = emitters[i];
      e.age += dt;
      if (e.age <= e.duration) {
        e.acc += dt * e.rate;
        while (e.acc >= 1) {
          e.acc -= 1;
          if (e.age <= e.duration) spawnDust(e, 0);
        }
      }
      if (e.age > e.duration && e.acc < 1) emitters.splice(i, 1);
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      const prev = rocketPoint(r, r.t);
      r.t += dt / r.dur;
      const cur = rocketPoint(r, Math.min(r.t, 1));
      r.trailAcc += dt * 70;
      while (r.trailAcc >= 1) {
        r.trailAcc -= 1;
        if (particles.length < maxParticles()) {
          particles.push({
            type: 'trail',
            x: cur.x + rand(-1.5, 1.5),
            y: cur.y + rand(0, 4),
            vx: -(cur.x - prev.x) * rand(2, 6) + rand(-16, 16),
            vy: rand(8, 34),
            age: 0, life: rand(0.35, 0.75), maxLife: 0.75,
            size: rand(0.8, 1.8),
            color: r.t > 0.6 ? '#ffcf95' : '#ffe9c6',
            drag: 0.96, gravity: 30,
            twinkle: false, phase: 0, freq: 0, glitter: false
          });
        }
      }
      if (r.t >= 1) {
        explode(r.p1.x, r.p1.y, r.opts);
        rockets.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      if (p.type === 'dust') {
        p.age += dt;
        p.y += p.vy * dt;
        p.x = p.baseX + Math.sin(p.age * p.freq + p.phase) * p.sway;
      } else {
        const d = Math.pow(p.drag, dt * 60);
        p.vx *= d;
        p.vy = p.vy * d + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.age += dt;
        if (p.type === 'confetti') p.rot += p.vr * dt;
      }
    }

    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].life -= dt;
      if (flashes[i].life <= 0) flashes.splice(i, 1);
    }
  }

  /* ---------- Rendering ---------- */
  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < flashes.length; i++) {
      const f = flashes[i];
      const prog = 1 - f.life / f.maxLife;
      const ease = 1 - Math.pow(1 - prog, 3);
      const rad = f.r0 + (f.r1 - f.r0) * ease;
      const a = Math.pow(1 - prog, 1.6) * 0.55;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
      g.addColorStop(0, 'rgba(255,246,228,' + a.toFixed(3) + ')');
      g.addColorStop(0.35, 'rgba(255,190,160,' + (a * 0.45).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,190,160,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, rad, 0, TAU);
      ctx.fill();
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.type === 'confetti') continue;
      const remain = p.life / p.maxLife;

      if (p.type === 'dust') {
        const fadeIn = Math.min(1, p.age / 0.5);
        const fadeOut = Math.min(1, p.life / 1.25);
        const twinkle = 0.72 + 0.28 * Math.sin(p.age * 5.2 + p.phase);
        const a = fadeIn * fadeOut * twinkle * 0.92;
        if (a <= 0.01) continue;
        ctx.globalAlpha = a * 0.2;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 3.1, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = Math.min(1, a);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
        continue;
      }

      if (p.type === 'trail') {
        ctx.globalAlpha = Math.pow(remain, 1.5) * 0.85;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.6 + remain * 0.5), 0, TAU);
        ctx.fill();
        continue;
      }

      const fadeIn = Math.min(1, p.age / 0.06);
      let a = fadeIn * Math.pow(remain, p.glitter ? 1.1 : 1.35);
      if (p.twinkle) a *= 0.62 + 0.38 * Math.sin(p.age * p.freq + p.phase);
      a = Math.max(0, Math.min(1, a));
      if (a <= 0.012) continue;

      if (p.glitter) {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.7 + 0.4 * remain), 0, TAU);
        ctx.fill();
        if (a > 0.55) {
          ctx.globalAlpha = a * 0.6;
          ctx.fillRect(p.x - p.size * 2.6, p.y - 0.4, p.size * 5.2, 0.8);
          ctx.fillRect(p.x - 0.4, p.y - p.size * 2.6, 0.8, p.size * 5.2);
        }
      } else {
        ctx.globalAlpha = a * 0.55;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(0.8, p.size * 0.9);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.55 + 0.45 * remain), 0, TAU);
        ctx.fill();
      }
    }

    for (let i = 0; i < rockets.length; i++) {
      const r = rockets[i];
      const pt = rocketPoint(r, Math.min(r.t, 1));
      const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 14);
      g.addColorStop(0, 'rgba(255,248,232,0.95)');
      g.addColorStop(0.3, 'rgba(255,196,130,0.55)');
      g.addColorStop(1, 'rgba(255,196,130,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 14, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#fff8e8';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.2, 0, TAU);
      ctx.fill();
    }

    /* paper confetti in normal blend so the colours stay punchy */
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.type !== 'confetti') continue;
      const remain = p.life / p.maxLife;
      const a = Math.min(1, remain * 2.4) * Math.min(1, p.age / 0.04);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function frame(now) {
    rafId = 0;
    if (!running) return;
    if (!lastT) lastT = now;
    const dt = Math.min((now - lastT) / 1000, 0.05);
    lastT = now;
    step(dt);
    draw();
    const busy = particles.length || rockets.length || emitters.length || flashes.length;
    if (busy && !document.hidden) {
      rafId = requestAnimationFrame(frame);
    } else {
      running = false;
      lastT = 0;
      if (!busy) {
        canvas.classList.remove('is-active');
        if (ctx) ctx.clearRect(0, 0, W, H);
      }
    }
  }

  function start() {
    if (reduced || !ctx || !canvas) return;
    if (running) return;
    running = true;
    lastT = 0;
    canvas.classList.add('is-active');
    rafId = requestAnimationFrame(frame);
  }

  function clear() {
    particles = [];
    rockets = [];
    emitters = [];
    flashes = [];
    running = false;
    lastT = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    if (ctx) {
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
    }
    if (canvas) canvas.classList.remove('is-active');
  }

  window.NY_FX = {
    init: function () {
      if (!ctx) return;
      resize();
      window.addEventListener('resize', resize, { passive: true });
      window.addEventListener('orientationchange', resize, { passive: true });
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          if (rafId) cancelAnimationFrame(rafId);
          rafId = 0;
          lastT = 0;
        } else if (running && !rafId) {
          lastT = 0;
          rafId = requestAnimationFrame(frame);
        }
      });
    },
    setReduced: function (value) {
      reduced = !!value;
      if (reduced) clear();
    },
    goldDust: goldDust,
    launchRocket: launchRocket,
    burst: explode,
    confetti: confetti,
    clear: clear,
    resize: resize,
    palettes: PALETTES
  };
})();
