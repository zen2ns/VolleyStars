// =====================================================================
//  VolleyStars sound.
//  Music: real tracks from assets/music/, looping, crossfading between them.
//    Sound.music("menu" | "story" | "battle" | "clash" | "assets/music/any.ogg", { restart })
//  Effects: made live with the Web Audio API (soft synths, filtered noise, a little reverb).
//    Sound.play("spike"), Sound.blip(pitch), Sound.setSfx(on), Sound.setMusic(on), Sound.setVolumes(sfx, music)
// =====================================================================

const Sound = (() => {
  // which file each music name plays (add more here, or pass a file path straight to Sound.music)
  const TRACKS = {
    menu: "assets/music/menu.ogg",          // every menu: main menu, story map, team setup, customize, settings
    story: "assets/music/orangetown.ogg",   // (same as heartfelt; kept so older calls still work)
    heartfelt: "assets/music/orangetown.ogg", // emotional story moments (@music heartfelt)
    cheerful: "assets/music/scene_cheerful.ogg", // story scenes (the default)
    mystery: "assets/music/scene_mystery.ogg",   // Team Eclipse, night, spooky (@music mystery)
    spooky: "assets/music/scene_spooky.ogg",     // Gloom Marsh scenes: a silly Halloween waltz (@music spooky)
    battle: "assets/music/battle.ogg",      // normal matches
    clash: "assets/music/clash.ogg",        // important story battles (champions, rivals)
    eclipse: "assets/music/eclipse.ogg",    // Team Eclipse battles (any battle with Shadow Stars)
  };
  const MUSIC_LEVEL = 0.4;                  // music loudness at 100% (tracks are mastered loud; kept under the effects)

  let ctx = null, sfxGain = null, sfxBus = null;
  let sfxOn = true, musicOn = true;
  let sfxVol = 0.8, musicVol = 0.4; // 0-1, from Settings
  const SFX_MAX = 0.6;
  try {
    sfxOn = localStorage.getItem("vs-sfx") !== "off";
    musicOn = localStorage.getItem("vs-music") !== "off";
  } catch (e) { /* storage not available */ }

  // Browsers only allow audio after the player clicks or presses a key
  function init() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        sfxGain = ctx.createGain(); sfxGain.connect(ctx.destination);
        // every effect goes through a bus: mostly dry, plus a short room reverb
        sfxBus = ctx.createGain(); sfxBus.connect(sfxGain);
        const verb = ctx.createConvolver(), send = ctx.createGain();
        verb.buffer = impulse(1.1, 2.6); send.gain.value = 0.22;
        sfxBus.connect(send); send.connect(verb); verb.connect(sfxGain);
        applyGains();
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    if (!unlocked) { unlocked = true; if (wanted) music(wanted.name, wanted.opts); }
  }
  // listen at the very top (capture), so a click or key that something else swallows still unlocks audio
  ["pointerdown", "keydown", "touchstart"].forEach((ev) => window.addEventListener(ev, init, { capture: true, passive: true }));

  function impulse(secs, decay) {
    const n = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
    }
    return b;
  }

  // ---------- building blocks ----------
  const dest = (rev) => (rev === false ? sfxGain : sfxBus);
  function envelope(g, t, vol, attack, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  // a plain voice: sine/triangle, optional pitch slide, vibrato and low-pass
  function tone(freq, dur, { type = "sine", vol = 0.2, slideTo = null, delay = 0, attack = 0.005, lp = null, vib = null, rev } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    if (vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = vib[0]; lg.gain.value = vib[1];
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    envelope(g, t, vol, attack, dur);
    let node = o;
    if (lp) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; o.connect(f); node = f; }
    node.connect(g); g.connect(dest(rev));
    o.start(t); o.stop(t + dur + 0.05);
  }
  // FM bell / marimba / wood: a sine whose tone is shaped by a second sine
  function bell(freq, dur, { vol = 0.12, ratio = 3.5, index = 1.2, delay = 0, rev } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    c.frequency.value = freq; m.frequency.value = freq * ratio;
    mg.gain.setValueAtTime(freq * index, t);
    mg.gain.exponentialRampToValueAtTime(freq * 0.05 + 1, t + dur * 0.6);
    m.connect(mg); mg.connect(c.frequency);
    envelope(g, t, vol, 0.003, dur);
    c.connect(g); g.connect(dest(rev));
    c.start(t); m.start(t); c.stop(t + dur + 0.05); m.stop(t + dur + 0.05);
  }
  let noiseBuf = null;
  function noise(dur, { vol = 0.3, type = "bandpass", freq = 1200, slideTo = null, q = 1, delay = 0, attack = 0.004, rev } = {}) {
    if (!ctx) return;
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    const g = ctx.createGain();
    envelope(g, t, vol, attack, dur);
    s.connect(f); f.connect(g); g.connect(dest(rev));
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  // the low "body" of a hit: a sine that drops in pitch
  const thump = (freq, dur, vol, delay = 0) => tone(freq, dur, { vol, slideTo: freq * 0.4, delay, attack: 0.002 });
  // the "smack" of a hand on the ball
  const smack = (freq, dur, vol, delay = 0) => noise(dur, { freq, q: 1.1, vol, delay, attack: 0.001 });
  const bells = (notes, step, opts = {}) => notes.forEach((n, i) => bell(n, opts.dur || 0.5, { ...opts, delay: (opts.delay || 0) + i * step }));

  // ---------- sound effects ----------
  const SFX = {
    click: () => bell(1250, 0.07, { vol: 0.09, ratio: 2.76, index: 1.6, rev: false }),
    tick: () => bell(1320, 0.14, { vol: 0.13, ratio: 4, index: 1.8 }),
    serve: () => { smack(1800, 0.05, 0.4); thump(170, 0.12, 0.35); noise(0.22, { freq: 600, slideTo: 1900, q: 1.6, vol: 0.1, delay: 0.03 }); },
    bump: () => { noise(0.05, { type: "lowpass", freq: 900, vol: 0.4, attack: 0.001 }); thump(150, 0.15, 0.45); },
    set: () => { smack(2600, 0.035, 0.22); thump(280, 0.08, 0.2); tone(587, 0.14, { type: "triangle", vol: 0.05, slideTo: 740, lp: 2000 }); },
    dig: () => { noise(0.05, { type: "lowpass", freq: 1200, vol: 0.38, attack: 0.001 }); thump(115, 0.17, 0.5); },
    spike: () => {
      smack(2300, 0.07, 0.65); noise(0.28, { type: "lowpass", freq: 1600, slideTo: 200, vol: 0.3 });
      thump(170, 0.26, 0.8); noise(0.18, { freq: 800, slideTo: 2600, q: 1.4, vol: 0.12, delay: 0.02 });
    },
    whoosh: () => noise(0.25, { freq: 500, slideTo: 2600, vol: 0.25, q: 2 }),
    block: () => { thump(135, 0.13, 0.6); smack(1500, 0.06, 0.45); thump(110, 0.15, 0.4, 0.05); noise(0.03, { type: "highpass", freq: 3200, vol: 0.2, delay: 0.05 }); },
    shank: () => { noise(0.06, { type: "lowpass", freq: 700, vol: 0.3 }); tone(240, 0.24, { type: "triangle", slideTo: 120, vol: 0.18, lp: 900 }); },
    out: () => { thump(120, 0.16, 0.35); tone(330, 0.28, { type: "triangle", slideTo: 210, vol: 0.13, lp: 1200, delay: 0.04 }); },
    spark: () => bell(2093, 0.14, { vol: 0.05, ratio: 3.5, index: 1 }),
    boom: () => { noise(0.6, { type: "lowpass", freq: 1400, slideTo: 90, vol: 0.6 }); tone(95, 0.5, { slideTo: 35, vol: 0.7 }); },
    bigboom: () => {
      noise(0.95, { type: "lowpass", freq: 2000, slideTo: 60, vol: 0.75 }); tone(80, 0.85, { slideTo: 28, vol: 0.85 });
      noise(0.4, { freq: 4000, type: "highpass", vol: 0.15, delay: 0.05 });
    },
    nuke: () => {
      noise(0.5, { freq: 300, slideTo: 3200, q: 1.2, vol: 0.22, attack: 0.2 }); tone(160, 0.5, { type: "triangle", slideTo: 900, vol: 0.12, lp: 1800 });
      noise(1.4, { type: "lowpass", freq: 2400, slideTo: 40, vol: 0.9, delay: 0.45 });
      tone(70, 1.2, { slideTo: 22, vol: 0.95, delay: 0.45 });
    },
    ability: () => { bells([784, 988, 1175, 1568], 0.055, { vol: 0.08, dur: 0.45 }); noise(0.4, { type: "highpass", freq: 5000, vol: 0.06, attack: 0.1 }); },
    ult: () => {
      noise(0.6, { freq: 300, slideTo: 4000, q: 0.8, vol: 0.18, attack: 0.3 });
      [523, 659, 784, 1047].forEach((f) => bell(f, 1.1, { vol: 0.08, delay: 0.5, index: 0.8 }));
      thump(95, 0.8, 0.6, 0.5);
    },
    perfect: () => { bell(1047, 0.35, { vol: 0.13 }); bell(1568, 0.5, { vol: 0.12, delay: 0.07 }); },
    good: () => bell(1175, 0.35, { vol: 0.11 }),
    miss: () => { noise(0.05, { type: "lowpass", freq: 600, vol: 0.2 }); tone(330, 0.3, { type: "triangle", slideTo: 196, vol: 0.15, lp: 900 }); },
    swing: () => noise(0.12, { freq: 900, slideTo: 2200, vol: 0.12, q: 1.5, attack: 0.02 }),
    whistle: () => { tone(2750, 0.36, { vol: 0.14, attack: 0.01, vib: [28, 110] }); noise(0.36, { freq: 2750, q: 8, vol: 0.12, attack: 0.01 }); },
    cheer: () => {
      [[600, 0.25], [1400, 0.16], [2800, 0.08]].forEach(([f, v]) => noise(1.25, { freq: f, q: 0.7, vol: v, attack: 0.12 }));
      for (let i = 0; i < 12; i++) noise(0.03, { freq: 1500 + Math.random() * 1200, q: 1.5, vol: 0.18, delay: 0.05 + Math.random() * 1 });
    },
    lose: () => bells([659, 523, 440], 0.17, { vol: 0.1, dur: 0.6, index: 0.7 }),
    poison: () => [0, 1, 2, 3, 4].forEach((i) => tone(400 + Math.random() * 500, 0.06, { type: "sine", vol: 0.12, delay: i * 0.05 })),
    water: () => noise(0.35, { freq: 3200, slideTo: 500, vol: 0.3, q: 1.5 }),
    fire: () => noise(0.35, { freq: 2500, type: "highpass", vol: 0.25 }),
    spook: () => { tone(300, 0.4, { type: "triangle", slideTo: 180, vol: 0.15 }); tone(310, 0.4, { type: "triangle", slideTo: 190, vol: 0.1 }); },
    shield: () => { bell(880, 0.5, { vol: 0.1, ratio: 2, index: 0.8 }); bell(1320, 0.6, { vol: 0.08, ratio: 2, index: 0.8, delay: 0.05 }); noise(0.3, { type: "highpass", freq: 5000, vol: 0.05, attack: 0.05 }); },
    win: () => {
      bells([523, 659, 784, 1047], 0.1, { vol: 0.12, dur: 0.5 });
      [784, 1047, 1319].forEach((f) => bell(f, 1.2, { vol: 0.09, delay: 0.45, index: 0.9 }));
      thump(130, 0.4, 0.4, 0.45);
    },
    alert: () => { bell(880, 0.25, { vol: 0.12 }); bell(1175, 0.35, { vol: 0.12, delay: 0.1 }); },
  };
  function play(name) {
    if (!ctx || !sfxOn || !SFX[name]) return;
    try { SFX[name](); } catch (e) { /* ignore */ }
  }

  // ---------- music: looping tracks with crossfades ----------
  const players = {};
  let current = null, currentName = null, wanted = null, unlocked = false, fader = null;
  const level = () => (musicOn ? MUSIC_LEVEL * musicVol : 0);
  function player(name) {
    const src = TRACKS[name] || name; // one player per file, so two names for the same song just keep playing
    if (!players[src]) {
      const a = new Audio(src);
      a.loop = true; a.preload = "auto"; a.volume = 0; a._lvl = 0;
      players[src] = a;
    }
    return players[src];
  }
  // fade every track toward its target: the current one up, the rest down (then pause)
  function fade() {
    const lv = level(), step = Math.max(0.02, lv / 14);
    Object.values(players).forEach((a) => {
      const target = a === current ? lv : 0;
      a._lvl = a._lvl < target ? Math.min(target, a._lvl + step) : Math.max(target, a._lvl - step);
      a.volume = Math.min(1, Math.max(0, a._lvl));
      if (a !== current && a._lvl <= 0 && !a.paused) a.pause();
    });
  }
  function music(name, opts = {}) {
    if (!name) return;
    wanted = { name, opts };
    if (!unlocked) return; // starts on the first click
    if (!fader) fader = setInterval(fade, 50);
    const next = player(name);
    if (opts.restart && next !== current) next.currentTime = 0;
    if (next === current && !next.paused) return;
    current = next; currentName = name;
    const p = next.play();
    if (p && p.catch) p.catch(() => {});
  }

  function applyGains() {
    if (sfxGain) sfxGain.gain.value = sfxOn ? SFX_MAX * sfxVol : 0;
    // music volume follows level() on the next fade tick
  }
  function setVolumes(sfx, mus) { sfxVol = sfx; musicVol = mus; applyGains(); }
  function setSfx(on) {
    sfxOn = on;
    try { localStorage.setItem("vs-sfx", on ? "on" : "off"); } catch (e) {}
    applyGains();
  }
  function setMusic(on) {
    musicOn = on;
    try { localStorage.setItem("vs-music", on ? "on" : "off"); } catch (e) {}
  }
  // a tiny "talking" blip for dialogue, pitched per character (Animal Crossing style)
  function blip(freq = 300) {
    if (!ctx || !sfxOn) return;
    const f = freq * (0.92 + Math.random() * 0.16);
    tone(f, 0.045, { type: "square", vol: 0.05, slideTo: f * 1.08, attack: 0.008, rev: false });
  }
  return {
    play, blip, music, setSfx, setMusic, setVolumes,
    get sfxOn() { return sfxOn; }, get musicOn() { return musicOn; }, get track() { return currentName; },
    // for testing: what each loaded track is doing
    get _debug() { return Object.fromEntries(Object.entries(players).map(([k, a]) => [k, { paused: a.paused, vol: +a.volume.toFixed(2), t: +a.currentTime.toFixed(1), loop: a.loop }])); },
  };
})();
