window.SoltiaAudio = (() => {
  let ctx = null;
  let enabled = true;
  let bgmTimer = null;
  let step = 0;
  let currentZone = 0;

  function init() {
    if (!enabled) return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    } catch (_) { return null; }
  }

  function tone(freq, dur, type = "triangle", vol = 0.04, delay = 0, slideTo = null) {
    const a = init();
    if (!a || !freq) return;
    const t0 = a.currentTime + delay;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g);
    g.connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, filterFreq = 1200, vol = 0.05, filterType = "bandpass") {
    const a = init();
    if (!a) return;
    const bufSize = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, bufSize, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buf;
    const filt = a.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.value = filterFreq;
    const g = a.createGain();
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(a.destination);
    src.start();
  }

  // Patrones musicales 16-bit (frecuencias en Hz)
  const SONGS = [
    // 0: Aldea Soltia (Pastoral cálido)
    { tempo: 210, lead: [523, 0, 659, 784, 659, 0, 587, 523, 440, 0, 523, 659, 587, 0, 0, 0],
                  bass: [131, 0, 196, 0, 165, 0, 196, 0, 110, 0, 165, 0, 147, 0, 196, 0] },
    // 1: Bosque de los Susurros (Aventura mística)
    { tempo: 175, lead: [330, 392, 494, 392, 523, 494, 392, 330, 294, 349, 440, 349, 494, 440, 392, 0],
                  bass: [82, 0, 82, 123, 98, 0, 98, 147, 73, 0, 73, 110, 98, 0, 123, 0] },
    // 2: Ruinas Antiguas (Solemne épico)
    { tempo: 185, lead: [294, 0, 440, 415, 392, 0, 349, 330, 294, 349, 440, 523, 494, 0, 440, 0],
                  bass: [73, 73, 110, 0, 65, 65, 98, 0, 58, 58, 87, 0, 82, 0, 110, 0] },
    // 3: Caverna Volcánica (Tensión y batalla)
    { tempo: 140, lead: [220, 233, 220, 330, 220, 233, 262, 247, 220, 330, 349, 330, 294, 262, 247, 233],
                  bass: [55, 55, 110, 55, 55, 55, 110, 55, 49, 49, 98, 49, 65, 65, 62, 58] }
  ];

  function startBgm(zoneIdx = 0) {
    currentZone = zoneIdx % SONGS.length;
    if (bgmTimer) clearInterval(bgmTimer);
    step = 0;
    const song = SONGS[currentZone];
    bgmTimer = setInterval(() => {
      if (!enabled || !ctx || ctx.state !== "running") return;
      const idx = step % 16;
      const l = song.lead[idx];
      const b = song.bass[idx];
      if (l) tone(l, song.tempo / 950, "triangle", 0.024);
      if (b) tone(b, song.tempo / 800, "sawtooth", 0.018);
      if (idx % 4 === 0 && currentZone >= 1) noise(0.03, 3000, 0.012, "highpass");
      step++;
    }, song.tempo);
  }

  return {
    init,
    startBgm,
    toggle() {
      enabled = !enabled;
      if (enabled) { init(); tone(659, 0.09, "triangle", 0.05); }
      return enabled;
    },
    isEnabled: () => enabled,
    swordSlash(heavy = false) {
      noise(heavy ? 0.16 : 0.1, heavy ? 1800 : 2600, heavy ? 0.08 : 0.055, "bandpass");
      tone(heavy ? 320 : 480, 0.09, "sawtooth", 0.045, 0, 95);
    },
    magicCast(elemIdx) {
      if (elemIdx === 0) { // Ignis
        noise(0.22, 650, 0.08, "lowpass");
        tone(180, 0.2, "sawtooth", 0.05, 0, 420);
      } else if (elemIdx === 1) { // Undine
        [880, 1175, 1568, 2093].forEach((n, i) => tone(n, 0.11, "sine", 0.045, i * 0.035));
      } else if (elemIdx === 2) { // Sylph
        noise(0.18, 3200, 0.06, "bandpass");
        tone(620, 0.15, "triangle", 0.045, 0, 1100);
      } else { // Gnome
        noise(0.24, 240, 0.1, "lowpass");
        tone(110, 0.22, "square", 0.06, 0, 45);
      }
    },
    hitEnemy(boss = false) {
      noise(0.07, 900, 0.05, "lowpass");
      tone(boss ? 140 : 210, 0.08, "square", 0.05, 0, 65);
    },
    playerHurt() {
      noise(0.14, 500, 0.08, "lowpass");
      tone(175, 0.18, "sawtooth", 0.07, 0, 58);
    },
    fanfare(notes = [523, 659, 784, 1046]) {
      notes.forEach((n, i) => tone(n, 0.12, "triangle", 0.06, i * 0.065));
    },
    step(zoneIdx) {
      const freq = zoneIdx === 0 ? 900 : (zoneIdx === 1 ? 1600 : 1200);
      noise(0.025, freq, 0.015, "bandpass");
    }
  };
})();
