/* ==========================================================================
   audio.js — gentle generative ambience (Web Audio API, no audio files)
   Warm pads (Fmaj9 · Dm9 · Bbmaj9 · Cadd9) + sparse music-box arpeggio +
   soft reverb. Muted by default; never starts without a tap. The choice is
   remembered for this visit only (sessionStorage), and if sound was already
   on, music resumes on the first tap/key on the next page.
   ========================================================================== */
(function () {
  'use strict';

  const AC = window.AudioContext || window.webkitAudioContext;
  const supported = !!AC;
  const KEY = 'ny27.audio';
  const BAR = 8;          // seconds per chord
  const LOOKAHEAD = 2.2;  // schedule this far ahead

  const CHORDS = [
    { pad: [53, 57, 60, 64, 67], arp: [77, 72, 69, 65, 69, 72, 76, 79] }, // Fmaj9
    { pad: [50, 57, 60, 64, 65], arp: [74, 69, 65, 62, 65, 69, 72, 76] }, // Dm9
    { pad: [46, 53, 57, 60, 62], arp: [74, 70, 65, 62, 65, 70, 74, 77] }, // Bbmaj9
    { pad: [48, 55, 60, 62, 64], arp: [76, 72, 67, 64, 67, 72, 74, 79] }  // Cadd9
  ];

  const hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  let ctx = null, master = null, dry = null, wet = null, padBus = null, arpBus = null, padFilter = null;
  let wanted = false;
  let timer = null;
  let nextBarTime = 0;
  let barIndex = 0;
  let suspendTimer = 0;

  try { wanted = sessionStorage.getItem(KEY) === 'on'; } catch (e) { /* private mode */ }

  function buildImpulse(seconds, decay) {
    const rate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * seconds));
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let smooth = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        const noise = Math.random() * 2 - 1;
        smooth += (noise - smooth) * 0.32;
        data[i] = smooth * env;
      }
    }
    return buf;
  }

  function ensure() {
    if (ctx || !supported) return;
    ctx = new AC();

    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 18;
    comp.ratio.value = 3;
    comp.attack.value = 0.02;
    comp.release.value = 0.3;
    master.connect(comp);
    comp.connect(ctx.destination);

    const conv = ctx.createConvolver();
    conv.buffer = buildImpulse(3.4, 2.7);
    dry = ctx.createGain();
    dry.gain.value = 0.85;
    wet = ctx.createGain();
    wet.gain.value = 0.5;
    dry.connect(master);
    wet.connect(conv);
    conv.connect(master);

    padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 1050;
    padFilter.Q.value = 0.4;
    padBus = ctx.createGain();
    padBus.gain.value = 0.55;
    padBus.connect(padFilter);
    padFilter.connect(dry);
    padFilter.connect(wet);

    arpBus = ctx.createGain();
    arpBus.gain.value = 0.8;
    arpBus.connect(dry);
    arpBus.connect(wet);

    // slow breathing of the pad filter
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start();
  }

  /* ---------- instruments ---------- */
  function schedulePad(t, notes) {
    notes.forEach(function (m, idx) {
      const f = hz(m);
      const peak = Math.max(0.028, 0.062 - idx * 0.005);
      const attack = 2.4;
      const release = 3.8;
      const end = t + BAR + release;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + attack);
      g.gain.setValueAtTime(peak, t + BAR - 1.2);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      g.connect(padBus);

      const o1 = ctx.createOscillator();
      o1.type = 'sine';
      o1.frequency.value = f;
      const o2 = ctx.createOscillator();
      o2.type = 'triangle';
      o2.frequency.value = f * 1.003;
      const g2 = ctx.createGain();
      g2.gain.value = 0.22;
      o2.connect(g2);
      g2.connect(g);
      o1.connect(g);
      o1.start(t);
      o2.start(t);
      o1.stop(end + 0.1);
      o2.stop(end + 0.1);
    });
  }

  function scheduleNote(t, m, velocity, dur) {
    const f = hz(m);
    const peak = 0.1 * velocity;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.02);
    g.gain.exponentialRampToValueAtTime(peak * 0.32, t + 0.38);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(arpBus);

    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.16;
    o2.connect(g2);
    g2.connect(g);
    o1.connect(g);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  function scheduleBar(t, index) {
    const chord = CHORDS[index % CHORDS.length];
    schedulePad(t, chord.pad);
    for (let i = 0; i < 8; i++) {
      if (i !== 0 && Math.random() < 0.15) continue;
      const m = chord.arp[i];
      const vel = 0.55 + Math.random() * 0.3;
      scheduleNote(t + i * 1.0 + (Math.random() - 0.5) * 0.01, m, vel, 2.9);
    }
  }

  /* ---------- scheduler ---------- */
  function tick() {
    if (!ctx || !wanted) return;
    const now = ctx.currentTime;
    if (!(nextBarTime > now + 0.02)) nextBarTime = now + 0.14;
    while (nextBarTime < now + LOOKAHEAD) {
      scheduleBar(nextBarTime, barIndex);
      barIndex++;
      nextBarTime += BAR;
    }
  }

  function startScheduler() {
    if (timer) return;
    tick();
    timer = setInterval(tick, 400);
  }

  function stopScheduler() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  /* ---------- start / stop ---------- */
  function startAudio() {
    if (!wanted || !supported) return;
    ensure();
    clearTimeout(suspendTimer);
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) { /* needs a gesture */ }
    }
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.setTargetAtTime(0.8, now, 0.5);
    if (!timer) {
      if (!(nextBarTime > now + 0.05)) nextBarTime = now + 0.16;
      startScheduler();
    }
  }

  function stopAudio() {
    if (!ctx) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.setTargetAtTime(0.0001, now, 0.16);
    stopScheduler();
    suspendTimer = setTimeout(function () {
      if (!wanted && ctx && ctx.state === 'running') ctx.suspend();
    }, 900);
  }

  function setEnabled(on) {
    wanted = !!on;
    try { sessionStorage.setItem(KEY, wanted ? 'on' : 'off'); } catch (e) { /* ignore */ }
    if (wanted) startAudio(); else stopAudio();
    return wanted;
  }

  /* Resume a remembered "on" choice on the first fresh gesture of a page */
  function unlock() {
    if (!wanted) return;
    if (!ctx || ctx.state === 'suspended' || !timer) startAudio();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (evt) {
    window.addEventListener(evt, unlock, { passive: true });
  });
  if (wanted) {
    // Try right away too (succeeds if the browser allows it), else the listeners above catch a tap.
    document.addEventListener('DOMContentLoaded', function () { startAudio(); });
  }

  /* ---------- one-shot sounds ---------- */
  function ready() { return wanted && ctx && ctx.state !== 'closed'; }

  function chime() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    [79, 84, 88, 91].forEach(function (m, i) {
      const f = hz(m);
      const st = t + i * 0.12;
      const peak = 0.085 * (1 - i * 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(peak, st + 0.016);
      g.gain.exponentialRampToValueAtTime(peak * 0.3, st + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 2.3);
      g.connect(arpBus);
      const o1 = ctx.createOscillator();
      o1.type = 'sine';
      o1.frequency.value = f;
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = f * 2;
      const g2 = ctx.createGain();
      g2.gain.value = 0.18;
      o2.connect(g2);
      g2.connect(g);
      o1.connect(g);
      o2.connect(g);
      o1.start(st);
      o2.start(st);
      o1.stop(st + 2.4);
      o2.stop(st + 2.4);
    });
  }

  function pop() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    scheduleNote(t, 83, 0.8, 0.7);
    scheduleNote(t + 0.085, 88, 0.7, 0.9);
  }

  function spark() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    [76, 79, 84, 88, 91, 96].forEach(function (m, i) {
      scheduleNote(t + i * 0.055, m, 0.5 + i * 0.05, 1.1);
    });
  }

  function blip() {
    if (!ready()) return;
    scheduleNote(ctx.currentTime + 0.02, 86, 0.45, 0.5);
  }

  window.NY_AUDIO = {
    supported: supported,
    isOn: function () { return wanted; },
    setEnabled: setEnabled,
    toggle: function () { return setEnabled(!wanted); },
    unlock: unlock,
    chime: chime,
    pop: pop,
    spark: spark,
    blip: blip
  };
})();
