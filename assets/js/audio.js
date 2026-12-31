/* ==========================================================================
   audio.js — background music + gentle Web Audio chimes
   • The background song is "Best of Arijit Singh Mashup 2024" (AMEET Mashup,
     assets/audio/best-of-arijit-singh-mashup-2024.mp3), played through a
     plain looping <audio> element with a soft fade in/out. It is muted by
     default and never starts without a tap.
   • Moving between panns uses the soft page shift in app.js: the whole page
     is swapped inside this same document, so this <audio> element is never
     destroyed and the song keeps playing without a single pause — on mobile
     browsers too, where a fresh page load would need a new tap.
   • When a real page load does happen (first visit, reload, file://), the
     choice and the song's playback position are remembered for this visit
     (sessionStorage) and the song resumes from the same line right away;
     if the browser still asks for a gesture, the very first tap or key
     starts it immediately.
   • One-shot chimes/pops/sparks for the buttons stay on the Web Audio API.
   • If the MP3 cannot load, the old generative ambience (warm pads +
     music-box arpeggio) takes over automatically.
   ========================================================================== */
(function () {
  'use strict';

  const AC = window.AudioContext || window.webkitAudioContext;
  const supported = !!AC;
  const KEY = 'ny27.audio';
  const POS_KEY = 'ny27.songpos';
  const SONG_SRC = 'assets/audio/best-of-arijit-singh-mashup-2024.mp3';
  const SONG_VOL = 0.5;   // comfortable background level
  const BAR = 8;          // seconds per chord (fallback ambience)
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

  let song = null, songBroken = false, songFade = 0, songPos = 0, songPosTimer = 0;

  try {
    wanted = sessionStorage.getItem(KEY) === 'on';
    songPos = parseFloat(sessionStorage.getItem(POS_KEY)) || 0;
  } catch (e) { /* private mode */ }

  /* ---------- background song ---------- */
  function savePos() {
    if (!song || songBroken) return;
    try { sessionStorage.setItem(POS_KEY, String(song.currentTime || 0)); } catch (e) { /* ignore */ }
  }

  function ensureSong() {
    if (song || songBroken) return song;
    if (typeof Audio === 'undefined') { songBroken = true; return null; }
    try {
      song = new Audio(SONG_SRC);
      song.loop = true;
      song.preload = 'auto';
      song.volume = 0;
      song.addEventListener('error', function () {
        // The song could not be loaded — fall back to the generative ambience.
        songBroken = true;
        song = null;
        clearInterval(songFade);
        songFade = 0;
        if (wanted) startAudio();
      });
      song.addEventListener('loadedmetadata', function () {
        if (songPos > 1 && isFinite(song.duration) && songPos < song.duration - 1) {
          try { song.currentTime = songPos; } catch (e) { /* ignore */ }
        }
        songPos = 0;
      });
      // remember the line every second so the next pann picks up from here
      clearInterval(songPosTimer);
      songPosTimer = setInterval(function () {
        if (song && !song.paused) savePos();
      }, 1000);
      window.addEventListener('pagehide', savePos);
      document.addEventListener('visibilitychange', function () { if (document.hidden) savePos(); });
    } catch (e) {
      songBroken = true;
      song = null;
    }
    return song;
  }

  function fadeSong(target, ms, done) {
    clearInterval(songFade);
    songFade = 0;
    if (!song) { if (done) done(); return; }
    if (ms <= 0) {
      song.volume = Math.max(0, Math.min(1, target));
      if (done) done();
      return;
    }
    const from = song.volume;
    const t0 = Date.now();
    songFade = setInterval(function () {
      if (!song) { clearInterval(songFade); songFade = 0; return; }
      const p = Math.min(1, (Date.now() - t0) / ms);
      song.volume = Math.max(0, Math.min(1, from + (target - from) * p));
      if (p >= 1) {
        clearInterval(songFade);
        songFade = 0;
        if (done) done();
      }
    }, 40);
  }

  function startSong(quick) {
    const s = ensureSong();
    if (!s || songBroken) return false;
    if (s.paused || s.ended) {
      const pr = s.play();
      if (pr && pr.catch) {
        pr.catch(function () {
          // Browser wants a fresh gesture first — unlock() will try again.
          if (wanted && song) {
            clearInterval(songFade);
            songFade = 0;
            song.volume = 0;
          }
        });
      }
    }
    if (quick) {
      /* resuming on a freshly loaded page (or right after a blocked autoplay
         was unlocked): come in at full level at once — no volume dip */
      clearInterval(songFade);
      songFade = 0;
      s.volume = SONG_VOL;
    } else if (!(songFade === 0 && Math.abs(s.volume - SONG_VOL) < 0.01)) {
      fadeSong(SONG_VOL, 1100);
    }
    return true;
  }

  function stopSong() {
    if (!song) return;
    savePos();
    fadeSong(0, 380, function () {
      if (song && !wanted) {
        try { song.pause(); } catch (e) { /* ignore */ }
      }
    });
  }

  /* ---------- Web Audio graph (chimes + fallback ambience) ---------- */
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

  /* ---------- fallback instruments ---------- */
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

  /* ---------- scheduler (fallback ambience) ---------- */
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
  function startAudio(quick) {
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
    // Song first; the generative ambience only if the MP3 is unavailable.
    if (!startSong(quick) && !timer) {
      if (!(nextBarTime > now + 0.05)) nextBarTime = now + 0.16;
      startScheduler();
    }
  }

  function stopAudio() {
    stopSong();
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
    const songIdle = songBroken || !song || song.paused || song.ended;
    if (!ctx || ctx.state === 'suspended' || (timer ? false : songIdle)) startAudio(true);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (evt) {
    window.addEventListener(evt, unlock, { passive: true, capture: true });
  });
  if (wanted) {
    // This script is deferred, so the page is parsed: try right away. Once the
    // visitor has interacted with the site the browser lets the song carry on
    // at once; if not, the listeners above start it on the first tap/key.
    startAudio(true);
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
