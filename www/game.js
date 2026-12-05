(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const view = { width: 0, height: 0 };
  function resize() {
    view.width = window.innerWidth;
    view.height = window.innerHeight;
    canvas.width = view.width * 2;
    canvas.height = view.height * 2;
    canvas.style.width = view.width + "px";
    canvas.style.height = view.height + "px";
    canvas.style.imageRendering = "pixelated";
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener("resize", resize);
  resize();

  let audioCtx = null;
  function playSfx(freq, dur = 0.08, type = "square", vol = 0.05) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  const CLASSES = [
    { name: "Caballero Espada", hp: 170, mp: 65, atk: 26, def: 15, spd: 3.1, armor: "#4da6ff", cape: "#c62828", weapon: "#eceff1" },
    { name: "Lancero del Viento", hp: 145, mp: 80, atk: 29, def: 11, spd: 3.7, armor: "#43a047", cape: "#fbc02d", weapon: "#e0f7fa" },
    { name: "Espadachín Místico", hp: 130, mp: 115, atk: 24, def: 10, spd: 3.4, armor: "#8e24aa", cape: "#29b6f6", weapon: "#ea80fc" }
  ];

  const GUARDIANS = [
    { name: "Ignis (Fuego)", color: "#ff5722", bonusAtk: 8, skill: "Llamarada" },
    { name: "Undine (Agua)", color: "#29b6f6", bonusAtk: 6, skill: "Oleada Gélida" },
    { name: "Sylph (Viento)", color: "#66bb6a", bonusAtk: 7, skill: "Ciclón Cortante" },
    { name: "Gnome (Tierra)", color: "#d4a359", bonusAtk: 8, skill: "Sismo Rúnico" }
  ];

  const ZONES = [
    { name: "Aldea Soltia", ground: "#3b6e3c", path: "#b89664", border: "#244725", safe: true, quest: "Habla con el Anciano o visita la Forja" },
    { name: "Bosque de los Susurros", ground: "#224a2b", path: "#6e5536", border: "#122917", safe: false, quest: "Derrota a las Bestias del Bosque" },
    { name: "Ruinas Antiguas", ground: "#4a443d", path: "#8c8275", border: "#2b2723", safe: false, quest: "Limpia las Ruinas y el Guardián" },
    { name: "Caverna Volcánica", ground: "#47201a", path: "#7d3528", border: "#260f0c", safe: false, quest: "Vence al Señor Ígneo de Soltia" }
  ];

  // ===== ARTE PIXEL (generado por código, sin archivos externos) =====
  const cache = {};
  function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function painter(g) {
    return {
      canvas: g.canvas,
      r(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); },
      e(cx, cy, rx, ry, c) { // elipse sin suavizado
        g.fillStyle = c;
        for (let y = -ry; y <= ry; y++) {
          const w = Math.round(rx * Math.sqrt(1 - (y * y) / ((ry + 0.5) * (ry + 0.5))));
          g.fillRect(cx - w, cy + y, w * 2, 1);
        }
      }
    };
  }
  function outline(c, color = "#17111f") {
    const g = c.getContext("2d"), { width: w, height: h } = c;
    const src = g.getImageData(0, 0, w, h).data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0;
    g.fillStyle = color;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1);
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  }
  function sprite(key, w, h, paint) {
    if (!cache[key]) {
      const c = mk(w, h);
      paint(painter(c.getContext("2d")));
      if (/^[et]/.test(key)) polish(c);
      outline(c);
      cache[key] = c;
    }
    return cache[key];
  }

  // zona 1: lobo | zona 2: esqueleto | zona 3: demonio de lava
  function enemySprite(zone, boss, frame) {
    return sprite(`e${zone}_${boss}_${frame}`, 32, 32, p => {
      const f = frame % 2;
      if (zone === 1) {
        const B = boss ? "#6a4c93" : "#7b6a5c", D = shade(B, 0.65), L = shade(B, 1.35);
        p.e(18, 19 + f, 10, 6, B); p.e(19, 22 + f, 7, 2, L);
        [[10, 0], [14, 1], [21, 0], [25, 1]].forEach(([x, k]) => p.r(x, 23, 3, 6 - ((k + f) % 2), k ? B : D));
        p.r(27, 12 + f, 3, 7, D); p.r(28, 10 + f, 3, 4, L);
        p.e(9, 14 + f, 6, 5, B); p.r(1, 15 + f, 6, 4, L); p.r(1, 15 + f, 2, 2, "#222");
        p.r(7, 6 + f, 3, 5, D); p.r(12, 6 + f, 3, 5, B);
        p.r(7, 12 + f, 2, 2, "#ff5252"); p.r(3, 19 + f, 1, 2, "#fff"); p.r(6, 19 + f, 1, 2, "#fff");
        for (let x = 13; x < 25; x += 3) p.r(x, 12 + f, 2, 2, D);
      } else if (zone === 2) {
        const B = "#e8e0c8", D = "#a89f87";
        p.e(16, 9 + f, 7, 6, B); p.r(12, 14 + f, 8, 3, B); p.r(12, 8 + f, 3, 3, "#1b1226"); p.r(18, 8 + f, 3, 3, "#1b1226");
        p.r(13, 9 + f, 1, 1, "#4dfcff"); p.r(19, 9 + f, 1, 1, "#4dfcff"); p.r(14, 15 + f, 1, 2, D); p.r(17, 15 + f, 1, 2, D);
        p.r(15, 17 + f, 2, 8, D);
        [18, 20, 22].forEach(y => p.r(11, y + f, 10, 1, B));
        p.r(8, 18 + f, 2, 7, B); p.r(22, 18 + f, 2, 7, B);
        p.r(12, 24, 2, 6, B); p.r(18, 24, 2, 6, B); p.r(10, 29, 4, 2, D); p.r(18, 29, 4, 2, D);
        p.r(25, 10 + f, 2, 17, "#8d6e63"); p.r(23, 8 + f, 6, 5, "#90a4ae");
        if (boss) { p.r(9, 2 + f, 14, 3, "#ffca28"); [9, 15, 21].forEach(x => p.r(x, f, 2, 2, "#ffca28")); p.r(8, 17 + f, 16, 3, "#7b1fa2"); }
      } else {
        const B = boss ? "#8e1f1f" : "#d84315", D = shade(B, 0.65), L = "#ffb300";
        p.r(2, 9 + f * 2, 8, 9, D); p.r(22, 9 + f * 2, 8, 9, D); p.r(2, 17 + f * 2, 3, 4, D); p.r(27, 17 + f * 2, 3, 4, D);
        p.e(16, 20 + f, 7, 7, B); p.e(16, 11 + f, 6, 5, B); p.e(16, 21 + f, 3, 4, L); p.e(16, 22 + f, 1, 2, "#fff59d");
        p.r(8, 3 + f, 3, 6, "#f5deb3"); p.r(21, 3 + f, 3, 6, "#f5deb3"); p.r(10, 7 + f, 2, 2, "#f5deb3"); p.r(20, 7 + f, 2, 2, "#f5deb3");
        p.r(12, 10 + f, 3, 2, "#ffee58"); p.r(18, 10 + f, 3, 2, "#ffee58"); p.r(13, 14 + f, 7, 1, "#2b0b0b");
        p.r(11, 26, 3, 5, D); p.r(19, 26, 3, 5, D);
      }
    });
  }

  function treeSprite(zone) {
    return sprite(`t${zone}`, 40, 48, p => {
      if (zone === 3) { // roca volcánica
        p.e(20, 36, 15, 10, "#3a2a2a"); p.e(17, 31, 9, 8, "#52393a"); p.r(14, 26, 5, 2, "#7a5755");
        p.r(22, 33, 2, 8, "#ff7043"); p.r(24, 39, 5, 2, "#ffb300"); return;
      }
      if (zone === 2) { // columna en ruinas
        p.r(13, 12, 14, 30, "#9e978a"); p.r(13, 12, 4, 30, "#716b61"); p.r(23, 12, 2, 30, "#c4bdae");
        p.r(10, 40, 20, 6, "#8a8377"); p.r(11, 9, 11, 4, "#b5ae9f"); p.r(19, 22, 2, 9, "#4f4a43"); p.r(13, 36, 7, 4, "#5d7a45"); return;
      }
      p.r(17, 30, 7, 15, "#6d4c41"); p.r(17, 30, 3, 15, "#4e342e"); p.r(13, 43, 15, 3, "#4e342e");
      p.e(20, 22, 17, 12, "#1f5c33"); p.e(18, 17, 13, 10, "#2e7d42"); p.e(17, 11, 9, 7, "#43a052");
      [[12, 8], [19, 6], [9, 17], [24, 15], [15, 22], [28, 22]].forEach(([x, y]) => p.r(x, y, 3, 2, "#7ccc5f"));
    });
  }

  function houseSprite(roof, icon) {
    return sprite("house" + icon, 56, 52, p => {
      p.r(40, 6, 6, 14, "#8d8078"); p.r(39, 5, 8, 3, "#a89b92");
      p.r(7, 24, 42, 24, "#e8d3a9"); p.r(7, 24, 42, 4, "#b89f76"); p.r(7, 24, 3, 24, "#6d4c41"); p.r(46, 24, 3, 24, "#6d4c41");
      for (let i = 0; i < 20; i++) p.r(24 - i, 5 + i, 8 + i * 2, 1, i % 4 === 3 ? shade(roof, 0.65) : roof);
      p.r(2, 25, 52, 2, shade(roof, 0.5));
      p.r(23, 33, 10, 15, "#6d4126"); p.r(25, 35, 2, 13, "#8a5430"); p.r(30, 41, 2, 2, "#ffd54f");
      [12, 37].forEach(x => { p.r(x, 31, 8, 8, "#ffe082"); p.r(x + 3, 31, 1, 8, "#6d4c41"); p.r(x, 34, 8, 1, "#6d4c41"); });
      p.r(23, 16, 10, 8, "#5d4037");
      if (icon === 0) { p.r(25, 18, 6, 2, "#cfd8dc"); p.r(27, 20, 2, 3, "#bcaaa4"); }
      else if (icon === 1) { p.r(27, 17, 2, 2, "#fff"); p.r(25, 19, 6, 4, "#ef5350"); }
      else { p.r(27, 17, 2, 4, "#ffee58"); p.r(27, 22, 2, 1, "#ffee58"); }
      p.r(4, 48, 48, 2, "#8c8275");
    });
  }

  function chestSprite(open) {
    return sprite("chest" + open, 20, 18, p => {
      p.r(2, 8, 16, 8, "#8d5524"); p.r(2, 8, 16, 1, "#5d3a1a");
      if (open) { p.r(2, 2, 16, 4, "#6d4126"); p.r(3, 7, 14, 2, "#2b1b12"); }
      else { p.r(2, 4, 16, 4, "#a86a30"); p.r(4, 3, 12, 1, "#c9853f"); }
      p.r(5, open ? 9 : 3, 2, open ? 7 : 13, "#ffca28"); p.r(13, open ? 9 : 3, 2, open ? 7 : 13, "#ffca28");
      if (!open) p.r(9, 8, 3, 4, "#ffee58");
    });
  }

  // Fondo del mapa: se pinta una sola vez por zona y tamaño de pantalla
  let bg = null, bgKey = "";
  function background(zi) {
    const key = `${zi}_${view.width}_${view.height}`;
    if (key === bgKey) return bg;
    const S = 3, w = Math.ceil(view.width / S), h = Math.ceil(view.height / S);
    bg = mk(w, h); bgKey = key;
    const p = painter(bg.getContext("2d"));
    let seed = 71 + zi * 977;
    const rnd = n => { seed = (seed * 16807) % 2147483647; return seed % n; };
    const pal = [
      ["#4c8c46", "#437d3f", "#5da250", "#c9a56b", "#b38f58"],
      ["#2c5c38", "#265032", "#397046", "#80633f", "#6e5435"],
      ["#6a6458", "#5d584e", "#7a7466", "#9d9484", "#878072"],
      ["#4a2620", "#3d1f1b", "#5c3028", "#7d4a3a", "#693c30"]
    ][zi];
    p.r(0, 0, w, h, pal[0]);
    for (let i = 0; i < w * h / 22; i++) p.r(rnd(w), rnd(h), 1 + rnd(3), 1, pal[1 + rnd(2)]);
    const mid = Math.round(h * 0.52) + 6;
    for (let x = 0; x < w; x++) {
      const o = Math.round(Math.sin(x / 17) * 2);
      p.r(x, mid + o - 7, 1, 15, pal[4]); p.r(x, mid + o - 5, 1, 11, pal[3]);
    }
    for (let i = 0; i < w / 3; i++) p.r(rnd(w), mid - 4 + rnd(9), 2, 1, pal[4]);
    for (let i = 0; i < w * h / 700; i++) {
      const x = rnd(w), y = rnd(h);
      if (Math.abs(y - mid) < 10) continue;
      if (zi < 2) {
        p.r(x, y, 1, 3, pal[2]); p.r(x + 2, y + 1, 1, 2, pal[2]);
        if (i % 4 === 0) { const f = ["#fff59d", "#f48fb1", "#fff"][rnd(3)]; p.r(x - 1, y - 1, 3, 1, f); p.r(x, y - 2, 1, 3, f); }
      } else if (zi === 2) { p.r(x, y, 6, 4, pal[4]); p.r(x, y, 6, 1, pal[3]); p.r(x, y + 4, 6, 1, pal[1]); }
      else if (i % 3 === 0) { p.e(x, y, 5 + rnd(4), 2, "#bf360c"); p.e(x, y, 3, 1, "#ffb300"); }
      else p.r(x, y, 5, 1, "#2a1210");
    }
    decor(p, zi, w, h, mid, rnd);
    return bg;
  }

  function blit(img, x, y, s, flip = false) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x + (flip ? img.width * s : 0)), Math.round(y));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, img.width * s, img.height * s);
    ctx.restore();
  }
  function shadow(x, y, rx) {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  }

  // ===== HEROE 48x48: dir 0=abajo 1=arriba 2=lado · pose "w"=camina "a"=ataca =====
  function polish(c) { // luz arriba, sombra abajo
    const g = c.getContext("2d"), w = c.width, h = c.height, img = g.getImageData(0, 0, w, h), d = img.data;
    const a = (x, y) => x >= 0 && y >= 0 && x < w && y < h ? d[(y * w + x) * 4 + 3] : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!a(x, y)) continue;
      const f = (!a(x, y - 1) || !a(x - 1, y)) ? 1.28 : (!a(x, y + 2) || !a(x + 2, y)) ? 0.72 : 1;
      if (f !== 1) for (let k = 0; k < 3; k++) { const i = (y * w + x) * 4 + k; d[i] = Math.min(255, d[i] * f); }
    }
    g.putImageData(img, 0, 0);
  }
  function heroSprite(cls, dir, pose, frame) {
    const c = CLASSES[cls];
    return sprite(`H${cls}_${dir}_${pose}_${frame}`, 48, 48, p => {
      const A = c.armor, Ad = shade(A, 0.65), Al = shade(A, 1.35), C = c.cape, Cd = shade(C, 0.65);
      const H = ["#f2c14e", "#9a4f2e", "#d9d4f2"][cls], Hd = shade(H, 0.7), S = "#f6c39a", Sd = "#d99a76";
      const atk = pose === "a";
      const step = atk ? 2 : [0, 3, 0, -3][frame], b = atk ? 1 : frame % 2;
      const side = dir === 2, wave = [0, 1, 2, 1][frame % 4];
      const cape = () => {
        if (side) { p.r(12, 22 + b, 11, 13, C); p.r(8 - wave, 28 + b, 10, 10, C); p.r(6 - wave, 34 + b, 6, 5, Cd); p.r(14, 24 + b, 3, 12, Cd); }
        else { p.r(13, 22 + b, 22, 15, C); p.r(12 - wave, 32 + b, 24 + wave * 2, 7, C); [16, 23, 30].forEach(x => p.r(x, 26 + b, 2, 13, Cd)); }
      };
      const weapon = (x, y) => { // x,y = empunadura
        if (atk && frame === 1) { // estocada / tajo
          if (dir === 2) { p.r(x + 2, y - 1, 15, 3, c.weapon); p.r(x + 17, y, 2, 1, c.weapon); p.r(x, y - 4, 2, 9, "#ffca28"); }
          else if (dir === 0) { p.r(x - 1, y + 2, 3, 14, c.weapon); p.r(x - 4, y, 9, 2, "#ffca28"); }
          else { p.r(x - 1, y - 18, 3, 17, c.weapon); p.r(x - 4, y - 1, 9, 2, "#ffca28"); }
          return;
        }
        const top = atk && frame === 0 ? y - 24 : y - 19;
        if (cls === 1) {
          p.r(x, top, 2, y - top + 11, "#a1713f"); p.r(x - 1, top - 5, 4, 7, c.weapon); p.r(x, top - 7, 2, 2, c.weapon);
          p.r(x - 2, top + 2, 6, 2, "#fbc02d"); p.r(x - 3, top + 4, 3, 5, "#e53935");
        } else {
          p.r(x - 1, top, 4, y - top - 2, c.weapon); p.r(x, top - 2, 2, 2, c.weapon); p.r(x, top, 1, y - top - 2, "#fff");
          p.r(x - 4, y - 2, 10, 2, cls ? "#29b6f6" : "#ffca28"); p.r(x - 1, y, 3, 6, "#6d4126"); p.r(x - 1, y + 5, 3, 2, "#ffca28");
        }
      };
      if (dir !== 1) cape();
      // piernas
      if (side) {
        p.r(21 - step, 34, 5, 8, "#40324c"); p.r(21 - step, 40, 7, 4, "#5d3620");
        p.r(22 + step, 34, 5, 8, "#5b4a68"); p.r(22 + step, 40, 8, 4, "#8a5430");
      } else {
        [[18, step > 0 ? 2 : 0], [26, step < 0 ? 2 : 0]].forEach(([x, up]) => {
          p.r(x, 34, 5, 8 - up, "#52425f"); p.r(x - 1, 40 - up, 7, 4, "#8a5430"); p.r(x - 1, 40 - up, 7, 1, "#c08a52");
        });
      }
      // torso
      const tx = side ? 18 : 16, tw = side ? 12 : 16;
      p.r(tx, 23 + b, tw, 12, A); p.r(tx, 23 + b, 3, 12, Ad); p.r(tx + tw - 4, 24 + b, 2, 8, Al);
      p.r(tx, 31 + b, tw, 3, "#5d3a1a"); p.r(tx + tw / 2 - 1, 31 + b, 3, 3, "#ffd54f"); p.r(tx + 2, 34 + b, tw - 4, 2, Ad);
      if (dir === 0) { p.r(21, 23 + b, 6, 3, "#eceff1"); p.r(23, 27 + b, 2, 3, "#ffd54f"); }
      // hombreras y brazos
      const arm = (x) => { p.r(x, 23 + b, 6, 5, Al); p.r(x, 27 + b, 6, 1, "#ffd54f"); p.r(x + 1, 28 + b, 4, 4, Ad); p.r(x + 1, 32 + b, 4, 3, S); };
      if (side) arm(21); else { arm(11); arm(31); }
      // cabeza
      p.r(16, 9 + b, 16, 13, S); p.r(18, 22 + b, 12, 1, Sd); p.r(16, 20 + b, 16, 2, Sd);
      p.r(15, 5 + b, 18, 6, H); p.r(17, 3 + b, 14, 2, H); p.r(20, 2 + b, 8, 1, H); p.r(20, 4 + b, 8, 2, shade(H, 1.2));
      if (dir === 0) {
        [20, 26].forEach(x => { p.r(x, 14 + b, 3, 4, "#2b1b3d"); p.r(x, 14 + b, 1, 2, "#fff"); p.r(x, 12 + b, 3, 1, Hd); });
        p.r(22, 19 + b, 4, 1, "#a85f4d"); p.r(14, 8 + b, 4, 13, H); p.r(30, 8 + b, 4, 13, H); p.r(14, 18 + b, 3, 4, Hd);
        p.r(18, 9 + b, 4, 3, H); p.r(25, 9 + b, 3, 2, H);
      } else if (dir === 1) {
        p.r(14, 7 + b, 20, 15, H); p.r(16, 21 + b, 16, 3, Hd); [19, 25].forEach(x => p.r(x, 10 + b, 2, 12, Hd));
      } else {
        p.r(27, 14 + b, 3, 4, "#2b1b3d"); p.r(28, 14 + b, 1, 2, "#fff"); p.r(27, 12 + b, 4, 1, Hd); p.r(32, 16 + b, 1, 2, S);
        p.r(14, 8 + b, 10, 14, H); p.r(12, 14 + b, 4, 10, Hd); p.r(26, 8 + b, 6, 3, H);
      }
      if (cls === 0) { p.r(15, 9 + b, 18, 2, "#c62828"); if (side) p.r(8 - wave, 11 + b, 7, 3, "#c62828"); }
      if (cls === 2 && dir !== 1) p.r(23, 7 + b, 3, 3, "#29b6f6");
      if (dir === 1) cape();
      weapon(side ? 32 : 37, 33 + b);
      if (!side) p.r(35, 32 + b, 5, 3, S);
      polish(p.canvas);
    });
  }

  // ===== EFECTOS Y AMBIENTE =====
  let fx = [], shake = 0, fade = 0;
  function emit(x, y, o) { if (fx.length < 260) fx.push(Object.assign({ x, y, vx: 0, vy: 0, g: 0, life: 30, size: 3, kind: "sq" }, o)); }
  function burst(x, y, color, n, speed = 3) {
    for (let i = 0; i < n; i++) emit(x, y, { vx: (Math.random() - 0.5) * speed * 2, vy: (Math.random() - 0.8) * speed * 1.5, g: 0.15, color, life: 20 + Math.random() * 20, size: 2 + Math.random() * 3 });
  }
  function guardianFx(idx, x, y, radius) {
    const color = GUARDIANS[idx].color;
    emit(x, y, { kind: "ring", color, life: 22, max: 22, radius });
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2, r = Math.random() * radius;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.65;
      if (idx === 0) emit(px, py, { vy: -1 - Math.random() * 2, color: i % 2 ? "#ffca28" : color, size: 5, life: 28 });
      else if (idx === 1) emit(px, py - 30, { vy: 1, g: 0.2, color: i % 2 ? "#e1f5fe" : color, size: 3, life: 20 });
      else if (idx === 2) emit(x, y, { vx: Math.cos(a + 1.3) * 5, vy: Math.sin(a + 1.3) * 3.5, color: i % 2 ? "#f1f8e9" : color, size: 4, life: 22 });
      else emit(px, py + 12, { vy: -3 - Math.random() * 2, g: 0.35, color: i % 2 ? "#8d6e63" : color, size: 7, life: 24 });
    }
  }
  function updateFx() {
    fx.forEach(f => { f.x += f.vx; f.y += f.vy; f.vy += f.g; f.life--; });
    fx = fx.filter(f => f.life > 0);
    if (shake > 0) shake--;
    if (fade > 0) fade--;
    const z = player.zoneIdx;
    if (Math.random() < 0.2) {
      const x = Math.random() * view.width, y = Math.random() * view.height;
      if (z === 0) emit(x, y, { vx: 0.8, vy: 0.25, color: "#ffd1e8", life: 110, size: 3 });
      else if (z === 1) emit(x, y, { vx: Math.random() - 0.5, vy: -0.2, color: "#e6ff7a", life: 90, size: 2, glow: true });
      else if (z === 2) emit(x, y, { vx: 1.1, color: "#d8d0c0", life: 80, size: 2 });
      else emit(x, view.height - Math.random() * 90, { vx: Math.random() - 0.5, vy: -1.2, color: "#ff9d2e", life: 100, size: 3, glow: true });
    }
  }
  function drawFx() {
    fx.forEach(f => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life / 14);
      if (f.kind === "ring") {
        ctx.strokeStyle = f.color; ctx.lineWidth = 2 + f.life / 5;
        ctx.beginPath(); ctx.ellipse(f.x, f.y, f.radius * (1 - f.life / f.max), f.radius * (1 - f.life / f.max) * 0.65, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = f.color;
        if (f.glow) { ctx.shadowColor = f.color; ctx.shadowBlur = 10; }
        ctx.fillRect(f.x, f.y, f.size, f.size);
      }
      ctx.restore();
    });
  }
  function lighting() {
    const w = view.width, h = view.height, px = player.x + player.w / 2, py = player.y + player.h / 2;
    const dark = [0.28, 0.55, 0.45, 0.55][player.zoneIdx];
    const tint = ["30,20,60", "4,18,30", "20,14,24", "40,4,0"][player.zoneIdx];
    const gr = ctx.createRadialGradient(px, py, 70, px, py, Math.max(w, h) * 0.75);
    gr.addColorStop(0, `rgba(${tint},0)`); gr.addColorStop(1, `rgba(${tint},${dark})`);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
  }
  function silhouette(img) { // destello blanco al recibir golpe
    if (!img.white) {
      img.white = mk(img.width, img.height);
      const g = img.white.getContext("2d");
      g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff"; g.fillRect(0, 0, img.width, img.height);
    }
    return img.white;
  }
  function decor(p, zi, w, h, mid, rnd) { // detalles del suelo
    for (let i = 0; i < w / 9; i++) {
      const x = rnd(w), y = 20 + rnd(h - 30);
      if (Math.abs(y - mid) < 14) continue;
      if (zi === 0) { p.e(x, y, 5, 3, "#2f6b34"); p.e(x - 1, y - 1, 3, 2, "#58a24e"); p.r(x, y - 2, 1, 1, "#ff8a80"); }
      else if (zi === 1) { p.r(x, y, 2, 3, "#e8dcc0"); p.e(x + 1, y - 1, 3, 1, "#d84343"); p.r(x, y - 2, 1, 1, "#fff"); }
      else if (zi === 2) { p.r(x, y, 7, 1, "#d8d0b8"); p.r(x - 1, y - 1, 2, 3, "#d8d0b8"); p.r(x + 6, y - 1, 2, 3, "#d8d0b8"); }
      else { p.r(x, y, 2, 5, "#ff7043"); p.r(x + 2, y + 4, 4, 1, "#ff7043"); p.r(x, y + 1, 1, 3, "#ffca28"); }
    }
    if (zi === 0) for (let x = 4; x < w; x += 12) { p.r(x, mid - 15, 2, 7, "#8d6240"); p.r(x, mid - 13, 12, 1, "#b0835a"); p.r(x, mid - 15, 2, 1, "#d4aa78"); }
  }

  let state = "SELECT";
  let selectedClass = 0;
  let veteranMode = false;

  const player = {
    x: 240, y: 210, w: 48, h: 48,
    dirX: 1, dirY: 0, walkFrame: 0,
    lv: 1, exp: 0, nextExp: 50,
    hp: 170, maxHp: 170, mp: 65, maxMp: 65,
    atk: 26, def: 15, spd: 3.1, weaponLv: 0,
    gold: 180, potions: 3, ores: 2,
    fury: 0, guardianIdx: 0, zoneIdx: 0,
    chapter: 1, kills: 0, atkTimer: 0, atkRadius: 68, invuln: 0,
    armor: "#4da6ff", cape: "#c62828", weapon: "#eceff1", className: "Caballero Espada"
  };

  let enemies = [];
  let chest = null;
  let floats = [];
  let particles = [];
  let bannerText = "";
  let bannerTimer = 0;
  const keys = {};

  function showBanner(text, frames = 110) {
    bannerText = text;
    bannerTimer = frames;
  }

  function addFloat(x, y, text, color = "#fff") {
    floats.push({ x, y, text, color, life: 50 });
  }

  function saveProgress() {
    try {
      localStorage.setItem("soltia_save_v2", JSON.stringify({
        selectedClass, lv: player.lv, exp: player.exp, nextExp: player.nextExp,
        hp: player.hp, maxHp: player.maxHp, mp: player.mp, maxMp: player.maxMp,
        atk: player.atk, def: player.def, weaponLv: player.weaponLv,
        gold: player.gold, potions: player.potions, ores: player.ores,
        fury: player.fury, guardianIdx: player.guardianIdx, zoneIdx: player.zoneIdx,
        chapter: player.chapter, kills: player.kills
      }));
    } catch (_) {}
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem("soltia_save_v2");
      if (!raw) return false;
      const d = JSON.parse(raw);
      selectedClass = CLASSES[d.selectedClass] ? d.selectedClass : 0;
      const c = CLASSES[selectedClass];
      Object.assign(player, c, {
        className: c.name,
        lv: d.lv || 1, exp: d.exp || 0, nextExp: d.nextExp || 50,
        hp: d.hp || c.hp, maxHp: d.maxHp || c.hp,
        mp: d.mp || c.mp, maxMp: d.maxMp || c.mp,
        atk: d.atk || c.atk, def: d.def || c.def,
        weaponLv: d.weaponLv || 0, gold: d.gold ?? 180,
        potions: d.potions ?? 3, ores: d.ores ?? 2,
        fury: d.fury || 0, guardianIdx: d.guardianIdx || 0,
        zoneIdx: d.zoneIdx || 0, chapter: d.chapter || 1, kills: d.kills || 0
      });
      return true;
    } catch (_) { return false; }
  }

  function setupZone() {
    enemies = [];
    chest = null;
    fx = [];
    fade = 24;
    const z = ZONES[player.zoneIdx];
    showBanner(`Cap.${player.chapter} — ${z.name}`, 100);
    if (z.safe) return;

    chest = {
      x: view.width * 0.72,
      y: view.height * 0.28,
      opened: false
    };

    const count = 3 + player.zoneIdx * 2;
    for (let i = 0; i < count; i++) {
      const isBoss = i === count - 1;
      const maxHp = (55 + player.zoneIdx * 38) * (isBoss ? 2.8 : 1);
      enemies.push({
        x: view.width * 0.45 + Math.random() * (view.width * 0.38),
        y: 95 + Math.random() * (view.height - 180),
        w: isBoss ? 64 : 44,
        h: isBoss ? 64 : 44,
        hp: maxHp,
        maxHp,
        atk: 11 + player.zoneIdx * 6 + (isBoss ? 8 : 0),
        spd: isBoss ? 1.5 : 1.75 + Math.random() * 0.5,
        boss: isBoss,
        telegraph: 0,
        cd: 40 + Math.floor(Math.random() * 40)
      });
    }
  }

  function startGame(idx, useSave = false) {
    const c = CLASSES[idx];
    selectedClass = idx;
    if (useSave && loadProgress()) {
      player.x = 120;
      player.y = view.height * 0.52;
      state = "PLAY";
      setupZone();
      playSfx(659, 0.14);
      return;
    }
    Object.assign(player, c, {
      className: c.name,
      x: 120, y: view.height * 0.52,
      lv: 1, exp: 0, nextExp: 50,
      hp: c.hp, maxHp: c.hp, mp: c.mp, maxMp: c.mp,
      atk: c.atk, def: c.def, spd: c.spd, weaponLv: 0,
      gold: 180, potions: 3, ores: 2,
      fury: 0, guardianIdx: 0, zoneIdx: 0,
      chapter: 1, kills: 0, atkTimer: 0, invuln: 0
    });
    state = "PLAY";
    setupZone();
    playSfx(523, 0.12);
  }

  function interactVillageOrChest() {
    if (state !== "PLAY") return false;
    const z = ZONES[player.zoneIdx];
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;

    if (z.safe) {
      // Puesto de Forja (izquierda-arriba)
      if (Math.hypot(px - (view.width * 0.28), py - (view.height * 0.34)) < 95) {
        const cost = (player.weaponLv + 1) * 50;
        if (player.weaponLv < 9 && (veteranMode || (player.gold >= cost && player.ores >= 1))) {
          if (!veteranMode) { player.gold -= cost; player.ores--; }
          player.weaponLv++;
          playSfx(880, 0.15);
          addFloat(player.x, player.y - 16, `Herrero: ¡Arma +${player.weaponLv}!`, "#ffd54f");
          saveProgress();
        } else {
          addFloat(player.x, player.y - 16, `Forja pide ${cost}G + 1 Mineral`, "#ffab91");
        }
        return true;
      }
      // Puesto de Pociones / Descanso (centro-arriba)
      if (Math.hypot(px - (view.width * 0.52), py - (view.height * 0.34)) < 95) {
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        if (player.gold >= 30) {
          player.gold -= 30;
          player.potions++;
          addFloat(player.x, player.y - 16, "HP/MP llenos + 1 Poción (-30G)", "#80cbc4");
        } else {
          addFloat(player.x, player.y - 16, "Descanso en posada: HP/MP llenos", "#80cbc4");
        }
        playSfx(659, 0.12);
        saveProgress();
        return true;
      }
      // Anciano de Soltia (derecha-arriba)
      if (Math.hypot(px - (view.width * 0.75), py - (view.height * 0.34)) < 95) {
        showBanner("Anciano: Cruza al este hacia el Bosque y derrota al Jefe", 130);
        addFloat(player.x, player.y - 16, "¡Bendición del Viento!", "#fff59d");
        return true;
      }
    }

    if (chest && !chest.opened && Math.hypot(px - (chest.x + 18), py - (chest.y + 18)) < 75) {
      chest.opened = true;
      const bonusGold = 60 + player.zoneIdx * 35;
      player.gold += bonusGold;
      player.ores += 1;
      player.potions += 1;
      playSfx(784, 0.14);
      addFloat(chest.x, chest.y - 12, `¡Cofre! +${bonusGold}G +1 Min +1 Poc`, "#ffd54f");
      saveProgress();
      return true;
    }
    return false;
  }

  function performAttack(mult = 1, radius = 68, mpCost = 0) {
    if (state !== "PLAY") return;
    if (interactVillageOrChest() && mult === 1) return;

    if (mpCost > 0 && !veteranMode) {
      if (player.mp < mpCost) {
        addFloat(player.x, player.y - 14, "Sin MP", "#ff8a80");
        return;
      }
      player.mp -= mpCost;
    }

    player.atkTimer = 11;
    player.atkRadius = radius;
    const g = GUARDIANS[player.guardianIdx];
    const dmgBase = (player.atk + g.bonusAtk + player.weaponLv * 7) * mult * (veteranMode ? 5 : 1);
    playSfx(mult > 2 ? 740 : (mult > 1 ? 587 : 330), 0.1, "square", 0.06);

    for (let i = 0; i < 12; i++) {
      particles.push({
        x: player.x + player.w / 2,
        y: player.y + player.h / 2,
        vx: (Math.random() - 0.5) * 7,
        vy: (Math.random() - 0.5) * 7,
        color: g.color,
        life: 18
      });
    }

    guardianFx(player.guardianIdx, player.x + player.w / 2, player.y + player.h / 2, radius);

    enemies.forEach(e => {
      const dx = (e.x + e.w / 2) - (player.x + player.w / 2);
      const dy = (e.y + e.h / 2) - (player.y + player.h / 2);
      if (Math.hypot(dx, dy) <= radius + e.w / 2) {
        const dmg = Math.max(1, Math.round(dmgBase + Math.random() * 7));
        e.hp -= dmg;
        e.flash = 8;
        shake = mult > 2 ? 12 : 6;
        burst(e.x + e.w / 2, e.y + e.h / 2, "#fff3c4", 7);
        e.telegraph = 0;
        player.fury = Math.min(100, player.fury + 15);
        addFloat(e.x + e.w / 2, e.y - 10, `-${dmg}`, g.color);
      }
    });

    enemies = enemies.filter(e => {
      if (e.hp <= 0) {
        burst(e.x + e.w / 2, e.y + e.h / 2, e.boss ? "#ffca28" : "#cfc6e0", e.boss ? 60 : 22, e.boss ? 6 : 3);
        player.exp += e.boss ? 100 : 28;
        player.gold += e.boss ? 140 : 25;
        player.ores += e.boss ? 2 : (Math.random() < 0.5 ? 1 : 0);
        player.kills++;
        if (e.boss && player.chapter < 4) {
          player.chapter++;
          showBanner(`¡Jefe derrotado! Capítulo ${player.chapter} abierto`, 130);
        }
        while (player.exp >= player.nextExp) {
          player.exp -= player.nextExp;
          player.lv++;
          player.nextExp = Math.round(player.nextExp * 1.45);
          player.maxHp += 26; player.hp = player.maxHp;
          player.maxMp += 14; player.mp = player.maxMp;
          player.atk += 5; player.def += 3;
          playSfx(880, 0.18, "triangle", 0.07);
          addFloat(player.x + 24, player.y - 24, `¡NIVEL ${player.lv}!`, "#81c784");
        }
        saveProgress();
        return false;
      }
      return true;
    });
  }

  function bindHold(id, key) {
    const el = document.getElementById(id);
    el.addEventListener("touchstart", e => { e.preventDefault(); keys[key] = true; });
    el.addEventListener("touchend", e => { e.preventDefault(); keys[key] = false; });
    el.addEventListener("mousedown", () => keys[key] = true);
    el.addEventListener("mouseup", () => keys[key] = false);
  }
  bindHold("btnUp", "ArrowUp");
  bindHold("btnDown", "ArrowDown");
  bindHold("btnLeft", "ArrowLeft");
  bindHold("btnRight", "ArrowRight");

  document.getElementById("btnAtk").onclick = () => performAttack(1, 68, 0);
  document.getElementById("btnSkill1").onclick = () => performAttack(1.8, 92, 15);
  document.getElementById("btnSkill2").onclick = () => performAttack(2.4, 118, 25);
  document.getElementById("btnFury").onclick = () => {
    if (player.fury < 100 && !veteranMode) {
      addFloat(player.x + 24, player.y - 16, `Furia ${player.fury}%`, "#ffb74d");
      return;
    }
    player.fury = 0;
    performAttack(4.5, 280, 0);
    showBanner(`¡FURIA ELEMENTAL: ${GUARDIANS[player.guardianIdx].name}!`, 95);
  };

  document.getElementById("btnPotion").onclick = () => {
    if (state !== "PLAY") return;
    if (player.potions > 0 || veteranMode) {
      if (!veteranMode) player.potions--;
      player.hp = Math.min(player.maxHp, player.hp + 95);
      player.mp = Math.min(player.maxMp, player.mp + 50);
      playSfx(587, 0.12);
      addFloat(player.x + 24, player.y - 16, "+95 HP / +50 MP", "#80cbc4");
    } else if (player.gold >= 30) {
      player.gold -= 30;
      player.potions++;
      addFloat(player.x + 24, player.y - 16, "+1 Poción (-30G)", "#fff59d");
    }
  };

  document.getElementById("btnGuard").onclick = () => {
    if (state !== "PLAY") return;
    player.guardianIdx = (player.guardianIdx + 1) % GUARDIANS.length;
    const g = GUARDIANS[player.guardianIdx];
    playSfx(698, 0.1);
    addFloat(player.x + 24, player.y - 18, `Guardián: ${g.name}`, g.color);
  };

  document.getElementById("btnForge").onclick = () => {
    if (state !== "PLAY") return;
    const cost = (player.weaponLv + 1) * 50;
    if (player.weaponLv < 9 && (veteranMode || (player.gold >= cost && player.ores >= 1))) {
      if (!veteranMode) { player.gold -= cost; player.ores--; }
      player.weaponLv++;
      playSfx(880, 0.15);
      addFloat(player.x + 24, player.y - 20, `¡Arma +${player.weaponLv}!`, "#ffd54f");
      saveProgress();
    } else {
      addFloat(player.x + 24, player.y - 20, `Forja: ${cost}G + 1 Min`, "#ffab91");
    }
  };

  document.getElementById("btnCheat").onclick = () => {
    veteranMode = !veteranMode;
    if (veteranMode) {
      player.gold = 99999;
      player.hp = player.maxHp;
      player.mp = player.maxMp;
    }
    showBanner(veteranMode ? "Modo Héroe Veterano ACTIVADO" : "Modo Aventura Clásica", 90);
  };

  window.addEventListener("keydown", e => {
    keys[e.key] = true;
    if (state === "SELECT") {
      if (e.key === "ArrowRight") selectedClass = (selectedClass + 1) % 3;
      if (e.key === "ArrowLeft") selectedClass = (selectedClass + 2) % 3;
      if (e.key === "Enter" || e.key === " ") startGame(selectedClass, false);
    } else if (state === "PLAY") {
      if (e.key === " " || e.key === "j") performAttack(1, 68, 0);
      if (e.key === "k") performAttack(1.8, 92, 15);
    } else if (state === "GAMEOVER" && (e.key === "Enter" || e.key === " ")) {
      state = "SELECT";
    }
  });
  window.addEventListener("keyup", e => { keys[e.key] = false; });

  canvas.addEventListener("click", e => {
    if (state === "SELECT") {
      const cardW = Math.min(230, (view.width - 70) / 3);
      const startX = (view.width / 2) - (cardW * 1.5 + 14);
      const y = 112;
      const h = 195;
      for (let i = 0; i < 3; i++) {
        const x = startX + i * (cardW + 14);
        if (e.clientX >= x && e.clientX <= x + cardW && e.clientY >= y && e.clientY <= y + h) {
          startGame(i, false);
          return;
        }
      }
      if (e.clientY > y + h + 10) {
        startGame(selectedClass, true);
      }
    } else if (state === "GAMEOVER") {
      state = "SELECT";
    }
  });

  function update() {
    if (bannerTimer > 0) bannerTimer--;
    if (state !== "PLAY") return;
    updateFx();
    enemies.forEach(e => { if (e.flash > 0) e.flash--; });

    if (veteranMode) player.mp = player.maxMp;
    else player.mp = Math.min(player.maxMp, player.mp + 0.05);

    let dx = 0, dy = 0;
    if (keys["ArrowUp"] || keys["w"]) dy -= 1;
    if (keys["ArrowDown"] || keys["s"]) dy += 1;
    if (keys["ArrowLeft"] || keys["a"]) dx -= 1;
    if (keys["ArrowRight"] || keys["d"]) dx += 1;

    player.moving = !!(dx || dy);
    if (dx || dy) {
      const len = Math.hypot(dx, dy);
      player.dirX = dx / len;
      player.dirY = dy / len;
      player.x += player.dirX * player.spd;
      player.y += player.dirY * player.spd;
      player.walkFrame += 0.2;
    }

    if (player.x > view.width - 42) {
      player.zoneIdx = (player.zoneIdx + 1) % ZONES.length;
      player.x = 42;
      setupZone();
    } else if (player.x < 14) {
      player.zoneIdx = (player.zoneIdx + ZONES.length - 1) % ZONES.length;
      player.x = view.width - 76;
      setupZone();
    }
    player.y = Math.max(72, Math.min(view.height - 56, player.y));

    if (player.atkTimer > 0) player.atkTimer--;
    if (player.invuln > 0) player.invuln--;

    enemies.forEach(e => {
      const vx = (player.x + player.w / 2) - (e.x + e.w / 2);
      const vy = (player.y + player.h / 2) - (e.y + e.h / 2);
      const dist = Math.hypot(vx, vy) || 1;

      if (e.boss && dist < 135 && e.cd <= 0) {
        e.telegraph = 28;
        e.cd = 95;
      }
      if (e.cd > 0) e.cd--;
      if (e.telegraph > 0) e.telegraph--;

      const speedMult = e.telegraph > 0 ? 0.35 : 1;
      if (dist > 28) {
        e.x += (vx / dist) * e.spd * speedMult;
        e.y += (vy / dist) * e.spd * speedMult;
      } else if (player.invuln <= 0 && !veteranMode) {
        const dmg = Math.max(2, e.atk - Math.floor(player.def * 0.55));
        player.hp -= dmg;
        player.invuln = 36;
        shake = 10;
        burst(player.x + 24, player.y + 24, "#ef5350", 10);
        playSfx(145, 0.14, "sawtooth", 0.06);
        addFloat(player.x + 24, player.y - 12, `-${dmg}`, "#ef5350");
        if (player.hp <= 0) {
          player.hp = 0;
          state = "GAMEOVER";
        }
      }
    });

    floats.forEach(f => { f.y -= 0.8; f.life--; });
    floats = floats.filter(f => f.life > 0);
    particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life--; });
    particles = particles.filter(p => p.life > 0);
  }

  function drawVillageStructures() {
    [[0.28, "#b8342c", "FORJA"], [0.52, "#2767b0", "POSADA"], [0.75, "#3d8b40", "ANCIANO"]].forEach(([fx, roof, label], i) => {
      const cx = view.width * fx, y = view.height * 0.34 - 46;
      shadow(cx, y + 99, 54);
      blit(houseSprite(roof, i), cx - 56, y, 2);
      ctx.font = "bold 11px monospace"; ctx.textAlign = "center";
      ctx.fillStyle = "rgba(15,20,32,0.8)"; ctx.fillRect(cx - 30, y + 104, 60, 15);
      ctx.fillStyle = "#ffe082"; ctx.fillText(label, cx, y + 115);
    });
  }

  function draw() {
    ctx.clearRect(0, 0, view.width, view.height);

    if (state === "SELECT") {
      ctx.fillStyle = "#101522";
      ctx.fillRect(0, 0, view.width, view.height);
      ctx.fillStyle = "#ffd54f";
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "center";
      ctx.fillText("HEROES LORE: WIND OF SOLTIA", view.width / 2, 48);
      ctx.fillStyle = "#cfd8dc";
      ctx.font = "13px monospace";
      ctx.fillText("Elige tu Guerrero para comenzar en Aldea Soltia", view.width / 2, 76);

      const cardW = Math.min(230, (view.width - 70) / 3);
      const startX = (view.width / 2) - (cardW * 1.5 + 14);
      CLASSES.forEach((c, i) => {
        const x = startX + i * (cardW + 14);
        const y = 112;
        ctx.fillStyle = "#1b2438";
        ctx.strokeStyle = c.armor;
        ctx.lineWidth = 3;
        ctx.fillRect(x, y, cardW, 195);
        ctx.strokeRect(x, y, cardW, 195);

        blit(heroSprite(i, 0, "w", Math.floor(Date.now() / 220) % 4), x + cardW / 2 - 36, y - 2, 1.5);

        ctx.fillStyle = "#fff";
        ctx.font = "bold 13px monospace";
        ctx.fillText(c.name, x + cardW / 2, y + 76);
        ctx.font = "12px monospace";
        ctx.fillStyle = "#b0bec5";
        ctx.fillText(`HP ${c.hp} · MP ${c.mp}`, x + cardW / 2, y + 102);
        ctx.fillText(`ATK ${c.atk} · DEF ${c.def}`, x + cardW / 2, y + 124);
        ctx.fillStyle = "#ffd54f";
        ctx.fillText("[ ELEGIR HÉROE ]", x + cardW / 2, y + 166);
      });

      if (localStorage.getItem("soltia_save_v2")) {
        ctx.fillStyle = "#80cbc4";
        ctx.font = "bold 13px monospace";
        ctx.fillText("Toca abajo para CONTINUAR partida guardada", view.width / 2, view.height - 22);
      }
      return;
    }

    const z = ZONES[player.zoneIdx];
    const tick = Math.floor(Date.now() / 160);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    ctx.imageSmoothingEnabled = false;
    const map = background(player.zoneIdx);
    ctx.drawImage(map, 0, 0, map.width * 3, map.height * 3);

    const tree = treeSprite(player.zoneIdx);
    for (let tx = 20, i = 0; tx < view.width - 60; tx += 110, i++) {
      shadow(tx + 40, 146 + (i % 2) * 8, 30);
      blit(tree, tx, 56 + (i % 2) * 8, 2, i % 2 === 1);
      blit(tree, tx + 35, view.height - 96 - (i % 3) * 6, 2, i % 2 === 0);
    }

    if (z.safe) drawVillageStructures();

    if (chest) {
      shadow(chest.x + 16, chest.y + 28, 20);
      blit(chestSprite(chest.opened), chest.x - 4, chest.y - 6, 2);
    }

    // Portales izquierdo / derecho
    ctx.fillStyle = "rgba(255, 213, 79, 0.35)";
    ctx.fillRect(0, 62, 12, view.height - 62);
    ctx.fillRect(view.width - 12, 62, 12, view.height - 62);

    // Enemigos
    enemies.forEach(e => {
      if (e.telegraph > 0) {
        ctx.fillStyle = "rgba(255, 82, 82, 0.24)";
        ctx.beginPath();
        ctx.arc(e.x + e.w / 2, e.y + e.h / 2, e.w * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      const size = e.boss ? 96 : 64;
      shadow(e.x + e.w / 2, e.y + e.h + 2, size * 0.34);
      // en la aldea no hay enemigos; las zonas 1-3 tienen su propia criatura
      const faceRight = player.x + player.w / 2 > e.x + e.w / 2;
      const img = enemySprite(player.zoneIdx, e.boss, tick % 2);
      blit(e.flash > 4 ? silhouette(img) : img, e.x + e.w / 2 - size / 2, e.y + e.h - size + 4, size / 32,
        player.zoneIdx === 1 && faceRight);
      ctx.fillStyle = "#111";
      ctx.fillRect(e.x, e.y - 9, e.w, 6);
      ctx.fillStyle = e.boss ? "#ff7043" : "#66bb6a";
      ctx.fillRect(e.x, e.y - 9, e.w * Math.max(0, e.hp / e.maxHp), 6);
    });

    // Héroe y Guardián
    shadow(player.x + player.w / 2, player.y + player.h + 6, 20);
    const dir = Math.abs(player.dirX) >= Math.abs(player.dirY) ? 2 : (player.dirY < 0 ? 1 : 0);
    const attacking = player.atkTimer > 0;
    const frame = attacking ? (player.atkTimer > 8 ? 0 : (player.atkTimer > 3 ? 1 : 2))
      : (player.moving ? Math.floor(player.walkFrame) % 4 : (Math.floor(Date.now() / 500) % 2));
    const pose = attacking ? "a" : (player.moving ? "w" : "i");
    const hero = heroSprite(selectedClass, dir, pose === "i" ? "w" : pose, pose === "i" ? (frame ? 2 : 0) : frame);
    const idleBob = pose === "i" && frame ? 1 : 0;
    blit(player.invuln > 28 ? silhouette(hero) : hero, player.x + player.w / 2 - 36, player.y + player.h + 8 - 66 + idleBob, 1.5,
      dir === 2 && player.dirX < 0);

    const g = GUARDIANS[player.guardianIdx];
    const ang = Date.now() * 0.0045;
    const gx = player.x + player.w / 2 + Math.cos(ang) * 34;
    const gy = player.y + player.h / 2 + Math.sin(ang) * 34;
    ctx.save();
    ctx.shadowColor = g.color; ctx.shadowBlur = 16; ctx.fillStyle = g.color;
    ctx.beginPath(); ctx.arc(gx, gy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#fff";
    ctx.fillRect(gx - 3, gy - 3, 3, 3);
    ctx.restore();

    if (player.atkTimer > 0) {
      const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
      const dir = Math.atan2(player.dirY, player.dirX);
      const t = 1 - player.atkTimer / 11, R = player.atkRadius * 0.8;
      ctx.save();
      ctx.globalAlpha = Math.min(1, player.atkTimer / 6);
      ctx.fillStyle = g.color; ctx.shadowColor = g.color; ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, R, dir - 1.3, dir - 0.5 + t * 1.8);
      ctx.arc(cx, cy, R * 0.68, dir - 0.5 + t * 1.8, dir - 1.3, true);
      ctx.fill();
      ctx.restore();
    }

    particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 5, 5);
    });

    drawFx();
    lighting();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.font = "bold 13px monospace";
    floats.forEach(f => {
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#111";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    });

    if (bannerTimer > 0 && bannerText) {
      ctx.fillStyle = "rgba(15, 20, 32, 0.88)";
      ctx.fillRect(view.width / 2 - 210, 68, 420, 28);
      ctx.strokeStyle = "#ffd54f";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(view.width / 2 - 210, 68, 420, 28);
      ctx.fillStyle = "#ffe082";
      ctx.font = "bold 13px monospace";
      ctx.fillText(bannerText, view.width / 2, 86);
    }

    if (fade > 0) {
      ctx.fillStyle = `rgba(0,0,0,${fade / 24})`;
      ctx.fillRect(0, 0, view.width, view.height);
    }

    // HUD superior compacto
    ctx.fillStyle = "rgba(10, 14, 22, 0.9)";
    ctx.fillRect(0, 0, view.width, 56);
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd54f";
    ctx.font = "bold 13px monospace";
    ctx.fillText(`Nv.${player.lv} ${player.className} (+${player.weaponLv}) · ${z.name}`, 12, 18);

    ctx.fillStyle = "#263238";
    ctx.fillRect(12, 25, 115, 9);
    ctx.fillStyle = "#ef5350";
    ctx.fillRect(12, 25, 115 * Math.max(0, player.hp / player.maxHp), 9);

    ctx.fillStyle = "#263238";
    ctx.fillRect(134, 25, 95, 9);
    ctx.fillStyle = "#42a5f5";
    ctx.fillRect(134, 25, 95 * Math.max(0, player.mp / player.maxMp), 9);

    ctx.fillStyle = "#263238";
    ctx.fillRect(236, 25, 76, 9);
    ctx.fillStyle = "#ffa726";
    ctx.fillRect(236, 25, 76 * (player.fury / 100), 9);

    ctx.fillStyle = "#eceff1";
    ctx.font = "11px monospace";
    ctx.fillText(`Oro:${player.gold}  Min:${player.ores}  Poc:${player.potions}  Guard:${g.name}`, 12, 48);

    if (state === "GAMEOVER") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
      ctx.fillRect(0, 0, view.width, view.height);
      ctx.fillStyle = "#ef5350";
      ctx.font = "bold 28px monospace";
      ctx.textAlign = "center";
      ctx.fillText("HAS CAÍDO EN SOLTIA", view.width / 2, view.height / 2 - 14);
      ctx.fillStyle = "#fff";
      ctx.font = "14px monospace";
      ctx.fillText("Toca la pantalla para volver a elegir héroe", view.width / 2, view.height / 2 + 20);
    }
  }

  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }
  loop();
})();
