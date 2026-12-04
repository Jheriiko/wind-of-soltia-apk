window.SoltiaArt = (() => {
  const cache = {};
  function mk(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  }

  function outline(c, color = "#120c18") {
    const g = c.getContext("2d"), { width: w, height: h } = c;
    const src = g.getImageData(0, 0, w, h).data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0;
    g.fillStyle = color;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) {
          g.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  function painter(g) {
    return {
      r(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
      px(x, y, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); },
      gradV(x, y, w, h, c1, c2) {
        const gr = g.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, c1); gr.addColorStop(1, c2);
        g.fillStyle = gr; g.fillRect(x, y, w, h);
      },
      e(cx, cy, rx, ry, c) {
        g.fillStyle = c;
        for (let y = -ry; y <= ry; y++) {
          const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.5) * (ry + 0.5)))));
          g.fillRect(cx - w, cy + y, w * 2, 1);
        }
      }
    };
  }

  function sprite(key, w, h, fn, addOutline = true) {
    if (!cache[key]) {
      const c = mk(w, h);
      fn(painter(c.getContext("2d")), c.getContext("2d"));
      if (addOutline) outline(c);
      cache[key] = c;
    }
    return cache[key];
  }

  // Héroe 48x48 con rampa de 5 tonos, capa fluida, hombreras biseladas y arma detallada
  function hero(cls, frame, attacking = false) {
    const palettes = [
      { armor: "#3b82f6", cape: "#dc2626", hair: "#fbbf24", trim: "#fde047", blade: "#f8fafc" },
      { armor: "#16a34a", cape: "#eab308", hair: "#92400e", trim: "#fef08a", blade: "#cffafe" },
      { armor: "#7e22ce", cape: "#0284c7", hair: "#e2e8f0", trim: "#67e8f9", blade: "#f0abfc" }
    ];
    const pal = palettes[cls];
    return sprite(`hero16_${cls}_${frame}_${attacking ? 1 : 0}`, 48, 48, p => {
      const A0 = shade(pal.armor, 0.45), A1 = shade(pal.armor, 0.72), A2 = pal.armor, A3 = shade(pal.armor, 1.32), A4 = shade(pal.armor, 1.65);
      const C0 = shade(pal.cape, 0.45), C1 = shade(pal.cape, 0.72), C2 = pal.cape, C3 = shade(pal.cape, 1.28);
      const step = [0, 3, 0, -3][frame];
      const bob = frame % 2;

      // Capa con pliegues y movimiento
      p.r(10, 19 + bob, 14, 18, C0);
      p.r(11, 19 + bob, 12, 16, C2);
      p.r(11, 19 + bob, 12, 2, C3);
      p.r(8 - (frame % 2), 27 + bob, 7, 11, C1);
      p.r(9 - (frame % 2), 28 + bob, 4, 9, C2);
      p.r(14, 22 + bob, 2, 14, C0);
      p.r(19, 23 + bob, 2, 13, C1);

      // Piernas con grebas metálicas
      p.r(17 + step, 33, 5, 8, "#2e2438");
      p.r(18 + step, 33, 2, 8, "#4c3d5c");
      p.r(25 - step, 33, 5, 8, "#382c45");
      p.r(26 - step, 33, 2, 8, "#5d4b70");

      // Botas con puntera iluminada
      p.r(16 + step, 40, 7, 5, "#4a2816");
      p.r(16 + step, 40, 7, 2, "#7c4526");
      p.r(21 + step, 40, 2, 1, "#a86238");
      p.r(24 - step, 40, 7, 5, "#5c331d");
      p.r(24 - step, 40, 7, 2, "#945330");
      p.r(29 - step, 40, 2, 1, "#bf7245");

      // Coraza pectoral esculpida
      p.r(16, 20 + bob, 15, 14, A2);
      p.r(16, 20 + bob, 4, 14, A1);
      p.r(16, 31 + bob, 15, 3, A0);
      p.r(20, 21 + bob, 7, 7, A3);
      p.r(22, 22 + bob, 3, 4, A4);
      // Cinturón y hebilla dorada
      p.r(16, 30 + bob, 15, 3, "#3e2212");
      p.r(17, 30 + bob, 13, 1, "#6e3e22");
      p.r(22, 30 + bob, 3, 3, pal.trim);
      p.r(22, 30 + bob, 1, 1, "#ffffff");

      // Hombreras articuladas
      p.r(13, 20 + bob, 6, 6, A3);
      p.r(14, 20 + bob, 4, 2, A4);
      p.r(13, 25 + bob, 6, 1, A0);
      p.r(28, 20 + bob, 6, 6, A3);
      p.r(29, 20 + bob, 4, 2, A4);
      p.r(28, 25 + bob, 6, 1, A0);

      // Cabeza y rostro estilo JRPG
      p.r(16, 9 + bob, 16, 12, "#f8cba6");
      p.r(16, 18 + bob, 16, 3, "#d6956f");
      p.r(16, 9 + bob, 3, 12, "#e3a77d");
      // Ojos expresivos
      p.r(26, 13 + bob, 3, 4, "#1e132b");
      p.r(26, 13 + bob, 1, 2, "#ffffff");
      p.r(28, 16 + bob, 1, 1, "#60a5fa");

      // Cabello y adorno por clase
      const H0 = shade(pal.hair, 0.65), H1 = pal.hair, H2 = shade(pal.hair, 1.3);
      p.r(15, 4 + bob, 18, 6, H1);
      p.r(14, 7 + bob, 7, 11, H1);
      p.r(18, 3 + bob, 10, 2, H2);
      p.r(28, 8 + bob, 5, 3, H2);
      p.r(14, 14 + bob, 3, 5, H0);
      if (cls === 0) {
        p.r(15, 8 + bob, 18, 3, "#b91c1c");
        p.r(16, 8 + bob, 16, 1, "#f87171");
        p.r(11, 9 + bob, 4, 4, "#991b1b");
      } else if (cls === 1) {
        p.r(17, 3 + bob, 4, 4, "#facc15");
        p.r(18, 3 + bob, 2, 2, "#fef9c3");
        p.r(18, 7 + bob, 12, 2, "#eab308");
      } else {
        p.r(22, 5 + bob, 3, 3, "#38bdf8");
        p.r(22, 5 + bob, 1, 1, "#ffffff");
      }

      // Arma (en reposo o en tajo frontal)
      if (!attacking) {
        if (cls === 0) {
          p.r(36, 4 + bob, 4, 24, pal.blade);
          p.r(36, 5 + bob, 2, 22, "#ffffff");
          p.r(39, 6 + bob, 1, 21, "#64748b");
          p.r(37, 2 + bob, 2, 2, "#ffffff");
          p.r(33, 28 + bob, 10, 3, pal.trim);
          p.r(36, 31 + bob, 4, 5, "#5c331d");
        } else if (cls === 1) {
          p.r(37, 8 + bob, 3, 34, "#854d0e");
          p.r(37, 8 + bob, 1, 34, "#ca8a04");
          p.r(35, 2 + bob, 7, 7, pal.blade);
          p.r(36, 2 + bob, 2, 7, "#ffffff");
          p.r(37, 0 + bob, 3, 2, "#ffffff");
          p.r(33, 10 + bob, 4, 4, "#dc2626");
        } else {
          p.r(36, 6 + bob, 4, 22, pal.blade);
          p.r(37, 4 + bob, 2, 24, "#ffffff");
          p.r(33, 28 + bob, 10, 3, "#38bdf8");
          p.r(36, 31 + bob, 4, 5, "#3b0764");
        }
        p.r(32, 27 + bob, 5, 4, "#f8cba6");
      } else {
        // Pose de ataque extendida hacia adelante
        p.r(31, 22 + bob, 6, 4, "#f8cba6");
        p.r(35, 19 + bob, 3, 10, pal.trim);
        p.r(38, 21 + bob, 10, 5, pal.blade);
        p.r(38, 21 + bob, 10, 2, "#ffffff");
      }
    });
  }

  // NPCs de Aldea Soltia (Herrero, Posadera, Anciano)
  function npc(type, frame) {
    return sprite(`npc16_${type}_${frame}`, 40, 44, p => {
      const bob = frame % 2;
      if (type === 0) { // Herrero
        p.r(12, 18 + bob, 16, 16, "#78350f");
        p.r(14, 19 + bob, 12, 14, "#92400e");
        p.r(13, 8 + bob, 14, 10, "#eab38f");
        p.r(12, 6 + bob, 16, 4, "#475569");
        p.r(13, 15 + bob, 14, 4, "#334155");
        p.r(13, 34, 5, 8, "#1e293b");
        p.r(22, 34, 5, 8, "#1e293b");
        // Martillo
        p.r(30, 14 - bob * 3, 3, 14, "#713f12");
        p.r(27, 11 - bob * 3, 9, 5, "#94a3b8");
        p.r(28, 11 - bob * 3, 7, 1, "#f8fafc");
      } else if (type === 1) { // Posadera
        p.r(11, 18 + bob, 18, 19, "#2563eb");
        p.r(14, 20 + bob, 12, 17, "#f8fafc");
        p.r(13, 8 + bob, 14, 10, "#fbd3b6");
        p.r(11, 5 + bob, 18, 7, "#b45309");
        p.r(12, 4 + bob, 16, 2, "#fef08a");
        p.r(14, 37, 4, 5, "#78350f");
        p.r(22, 37, 4, 5, "#78350f");
      } else { // Anciano Sabio
        p.r(10, 17 + bob, 20, 22, "#15803d");
        p.r(12, 18 + bob, 16, 20, "#16a34a");
        p.r(18, 18 + bob, 4, 20, "#fef08a");
        p.r(13, 7 + bob, 14, 10, "#f5c29b");
        p.r(12, 14 + bob, 16, 11, "#f1f5f9"); // Barba larga
        p.r(11, 4 + bob, 18, 4, "#e2e8f0");
        // Báculo rúnico
        p.r(32, 8 + bob, 3, 32, "#854d0e");
        p.r(31, 5 + bob, 5, 5, "#38bdf8");
        p.r(32, 6 + bob, 2, 2, "#ffffff");
      }
    });
  }

  // Enemigos y Jefes 48x48 con mayor detalle anatómico
  function enemy(zone, boss, frame) {
    return sprite(`enemy16_${zone}_${boss ? 1 : 0}_${frame}`, 48, 48, p => {
      const f = frame % 2;
      if (zone === 1) { // Lobo sombrío / Alfa
        const B = boss ? "#581c87" : "#57534e", D = shade(B, 0.55), L = shade(B, 1.45);
        p.e(27, 29 + f, 15, 9, B);
        p.e(27, 25 + f, 12, 3, L);
        p.e(28, 34 + f, 10, 3, L);
        [[15, 0], [21, 1], [32, 0], [38, 1]].forEach(([x, k]) => p.r(x, 35, 4, 9 - ((k + f) % 2), k ? B : D));
        p.r(41, 18 + f, 4, 11, D);
        p.r(42, 13 + f, 5, 6, L);
        p.e(13, 21 + f, 9, 7, B);
        p.r(2, 23 + f, 9, 6, L);
        p.r(2, 23 + f, 3, 3, "#111");
        p.r(10, 9 + f, 4, 8, D);
        p.r(17, 9 + f, 4, 8, L);
        p.r(10, 18 + f, 3, 3, "#ef4444");
        p.px(10, 18 + f, "#ffffff");
        p.r(4, 29 + f, 2, 3, "#ffffff");
        p.r(9, 29 + f, 2, 3, "#ffffff");
        if (boss) {
          for (let x = 18; x < 38; x += 4) p.r(x, 16 + f, 3, 4, "#c084fc");
        }
      } else if (zone === 2) { // Caballero Esqueleto / Rey Liche
        const B = "#f1f5f9", D = "#94a3b8", L = "#ffffff";
        p.e(24, 13 + f, 10, 9, B);
        p.e(23, 8 + f, 7, 3, L);
        p.r(18, 21 + f, 12, 4, B);
        p.r(18, 12 + f, 4, 4, "#0f172a");
        p.r(27, 12 + f, 4, 4, "#0f172a");
        p.r(19, 13 + f, 2, 2, "#22d3ee");
        p.r(28, 13 + f, 2, 2, "#22d3ee");
        p.r(22, 25 + f, 4, 12, D);
        [26, 29, 32].forEach(y => p.r(16, y + f, 16, 2, L));
        p.r(12, 26 + f, 3, 11, B);
        p.r(33, 26 + f, 3, 11, B);
        p.r(18, 36, 3, 9, B);
        p.r(27, 36, 3, 9, B);
        // Alabarda / Espada oxidada
        p.r(38, 12 + f, 3, 28, "#78350f");
        p.r(35, 9 + f, 9, 8, "#cbd5e1");
        p.r(36, 9 + f, 7, 2, "#ffffff");
        if (boss) {
          p.r(14, 3 + f, 20, 4, "#facc15");
          [14, 23, 32].forEach(x => p.r(x, f, 3, 3, "#fef08a"));
          p.r(12, 24 + f, 24, 5, "#6b21a8");
        }
      } else { // Demonio de Lava / Señor Ígneo
        const B = boss ? "#991b1b" : "#ea580c", D = shade(B, 0.55), L = "#fbbf24";
        p.r(3, 13 + f * 2, 12, 14, D);
        p.r(5, 15 + f * 2, 8, 8, B);
        p.r(33, 13 + f * 2, 12, 14, D);
        p.r(35, 15 + f * 2, 8, 8, B);
        p.e(24, 30 + f, 11, 10, B);
        p.e(24, 16 + f, 9, 7, B);
        p.e(24, 31 + f, 5, 6, L);
        p.e(24, 32 + f, 2, 3, "#fef9c3");
        p.r(12, 4 + f, 4, 9, "#fef3c7");
        p.r(32, 4 + f, 4, 9, "#fef3c7");
        p.r(18, 15 + f, 4, 3, "#fef08a");
        p.r(27, 15 + f, 4, 3, "#fef08a");
        p.r(16, 39, 5, 7, D);
        p.r(28, 39, 5, 7, D);
      }
    });
  }

  // Casas JRPG 72x68 con tejados de teja y ventanas iluminadas
  function house(roof, icon) {
    return sprite(`house16_${icon}`, 72, 68, p => {
      // Chimenea
      p.r(52, 8, 8, 18, "#78716c");
      p.r(50, 6, 12, 4, "#a8a29e");
      // Fachada de entramado
      p.r(10, 32, 52, 31, "#f3e5c2");
      p.r(10, 32, 52, 5, "#c4ab7e");
      p.r(10, 32, 4, 31, "#5c3a21");
      p.r(58, 32, 4, 31, "#5c3a21");
      p.r(34, 32, 4, 31, "#5c3a21");
      // Tejado escalonado
      for (let i = 0; i < 26; i++) {
        const col = i % 4 === 3 ? shade(roof, 0.58) : (i % 4 === 0 ? shade(roof, 1.25) : roof);
        p.r(31 - i, 7 + i, 10 + i * 2, 1, col);
      }
      p.r(4, 33, 64, 3, shade(roof, 0.45));
      // Puerta
      p.r(30, 44, 12, 19, "#6d3b1e");
      p.r(32, 46, 8, 17, "#9a562d");
      p.r(38, 54, 2, 2, "#fde047");
      // Ventanas cálidas
      [16, 46].forEach(x => {
        p.r(x, 40, 10, 10, "#fde047");
        p.r(x + 1, 41, 3, 3, "#fefce8");
        p.r(x + 4, 40, 2, 10, "#5c3a21");
        p.r(x, 44, 10, 2, "#5c3a21");
      });
      // Cartel emblema
      p.r(29, 20, 14, 10, "#451a03");
      p.r(30, 21, 12, 8, "#78350f");
      if (icon === 0) { p.r(32, 24, 8, 2, "#f8fafc"); p.r(35, 26, 2, 3, "#cbd5e1"); }
      else if (icon === 1) { p.r(35, 22, 2, 2, "#fff"); p.r(33, 24, 6, 4, "#ef4444"); }
      else { p.r(35, 22, 2, 5, "#fde047"); p.r(35, 28, 2, 1, "#fde047"); }
    });
  }

  function tree(zone) {
    return sprite(`tree16_${zone}`, 48, 56, p => {
      if (zone === 3) {
        p.e(24, 42, 18, 12, "#291d1e");
        p.e(21, 36, 12, 9, "#442f30");
        p.r(26, 38, 3, 10, "#f97316");
        p.r(28, 45, 7, 3, "#facc15");
        return;
      }
      if (zone === 2) {
        p.r(16, 14, 16, 36, "#94a3b8");
        p.r(16, 14, 5, 36, "#64748b");
        p.r(28, 14, 3, 36, "#cbd5e1");
        p.r(12, 48, 24, 6, "#64748b");
        p.r(15, 42, 9, 5, "#4d7c0f");
        return;
      }
      p.r(20, 35, 8, 18, "#5c3a21");
      p.r(20, 35, 3, 18, "#3f2614");
      p.r(15, 51, 18, 3, "#3f2614");
      p.e(24, 26, 20, 14, "#14532d");
      p.e(22, 20, 16, 12, "#15803d");
      p.e(20, 13, 11, 8, "#22c55e");
      [[14, 10], [23, 8], [11, 20], [29, 18], [18, 26]].forEach(([x, y]) => p.r(x, y, 4, 2, "#86efac"));
    });
  }

  function chest(open) {
    return sprite(`chest16_${open ? 1 : 0}`, 24, 22, p => {
      p.r(2, 10, 20, 10, "#78350f");
      p.r(3, 11, 18, 2, "#b45309");
      if (open) { p.r(2, 3, 20, 5, "#5c280b"); p.r(3, 9, 18, 2, "#1c0d04"); }
      else { p.r(2, 5, 20, 5, "#b45309"); p.r(4, 4, 16, 2, "#d97706"); }
      p.r(6, open ? 11 : 4, 2, open ? 9 : 16, "#facc15");
      p.r(16, open ? 11 : 4, 2, open ? 9 : 16, "#facc15");
      if (!open) p.r(11, 10, 3, 5, "#fef08a");
    });
  }

  // Fondo cacheado con tileset texturizado y degradado atmosférico
  let bg = null, bgKey = "";
  function background(zi, cw, ch) {
    const key = `${zi}_${cw}_${ch}`;
    if (key === bgKey) return bg;
    const S = 3, w = Math.ceil(cw / S), h = Math.ceil(ch / S);
    bg = mk(w, h); bgKey = key;
    const g = bg.getContext("2d");
    const p = painter(g);
    let seed = 101 + zi * 1301;
    const rnd = n => { seed = (seed * 16807) % 2147483647; return seed % n; };

    const palettes = [
      { top: "#3b7a3e", bot: "#2b5c2e", tile: "#488f4b", path: "#cfa86e", pathEdge: "#a6804b" },
      { top: "#1e462a", bot: "#132e1b", tile: "#295c38", path: "#7c5c38", pathEdge: "#594024" },
      { top: "#57534e", bot: "#3f3b37", tile: "#6b665f", path: "#9c9488", pathEdge: "#787166" },
      { top: "#3b1713", bot: "#240c0a", tile: "#52211b", path: "#7c3f2e", pathEdge: "#54271b" }
    ][zi];

    p.gradV(0, 0, w, h, palettes.top, palettes.bot);

    // Patrón de baldosas / textura orgánica
    for (let y = 18; y < h; y += 12) {
      for (let x = 0; x < w; x += 12) {
        if ((x + y) % 24 === 0) p.r(x, y, 10, 10, palettes.tile);
        if (zi === 2) { // Juntas de piedra en Ruinas
          p.r(x, y, 12, 1, palettes.pathEdge);
          p.r(x, y, 1, 12, palettes.pathEdge);
        }
      }
    }

    // Sendero principal con borde sombreado y piedras
    const mid = Math.round(h * 0.54);
    for (let x = 0; x < w; x++) {
      const o = Math.round(Math.sin(x / 18) * 3);
      p.r(x, mid + o - 9, 1, 19, palettes.pathEdge);
      p.r(x, mid + o - 7, 1, 15, palettes.path);
      if (x % 5 === 0) p.px(x, mid + o - 5, shade(palettes.path, 1.18));
    }

    // Detalles ambientales (flores, musgo, grietas de lava)
    for (let i = 0; i < (w * h) / 420; i++) {
      const x = rnd(w), y = 20 + rnd(h - 24);
      if (Math.abs(y - mid) < 12) continue;
      if (zi < 2) {
        p.r(x, y, 1, 3, palettes.tile);
        if (i % 3 === 0) p.px(x, y - 1, ["#fef08a", "#f472b6", "#ffffff"][rnd(3)]);
      } else if (zi === 3 && i % 2 === 0) {
        p.e(x, y, 6 + rnd(5), 2, "#9a3412");
        p.e(x, y, 3, 1, "#facc15");
      }
    }
    return bg;
  }

  return { hero, npc, enemy, house, tree, chest, background };
})();
