(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  // Audio chiptune Web Audio
  let audioCtx = null;
  function tone(freq, dur = 0.08, type = "square", vol = 0.05) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = vol;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  const CLASSES = [
    { name: "Caballero Espada", hp: 160, mp: 60, atk: 24, def: 14, spd: 3.1, color: "#4da6ff" },
    { name: "Lancero del Viento", hp: 135, mp: 75, atk: 27, def: 10, spd: 3.7, color: "#5cd68d" },
    { name: "Espadachín Místico", hp: 120, mp: 110, atk: 22, def: 9, spd: 3.3, color: "#c27dff" }
  ];

  const GUARDIANS = [
    { name: "Ignis (Fuego)", color: "#ff5722", bonusAtk: 8, skill: "Llamarada" },
    { name: "Undine (Agua)", color: "#29b6f6", bonusAtk: 5, skill: "Oleada Gélida" },
    { name: "Sylph (Viento)", color: "#66bb6a", bonusAtk: 6, skill: "Ciclón Cortante" },
    { name: "Gnome (Tierra)", color: "#d4a359", bonusAtk: 7, skill: "Sismo Rúnico" }
  ];

  const ZONES = [
    { name: "Aldea Soltia", bg: "#29472b", accent: "#3b663d", safe: true },
    { name: "Bosque Susurros", bg: "#1b3822", accent: "#285232", safe: false },
    { name: "Ruinas Antiguas", bg: "#3a352f", accent: "#544c43", safe: false },
    { name: "Caverna Volcánica", bg: "#3b1c18", accent: "#5c2922", safe: false }
  ];

  let state = "SELECT"; // SELECT, PLAY, GAMEOVER
  let selectedClass = 0;
  let cheatMode = false;

  const player = {
    x: 200, y: 200, w: 26, h: 26, dir: "down",
    lv: 1, exp: 0, nextExp: 50,
    hp: 160, maxHp: 160, mp: 60, maxMp: 60,
    atk: 24, def: 14, spd: 3.1, weaponLv: 0,
    gold: 150, potions: 3, ores: 2,
    fury: 0, guardianIdx: 0, zoneIdx: 0,
    chapter: 1, kills: 0, atkTimer: 0, invuln: 0
  };

  let enemies = [];
  let floats = [];
  let particles = [];
  const keys = {};

  function addFloat(x, y, text, color = "#fff") {
    floats.push({ x, y, text, color, life: 45 });
  }

  function spawnZoneEnemies() {
    enemies = [];
    const z = ZONES[player.zoneIdx];
    if (z.safe) return;
    const count = 4 + player.zoneIdx * 2;
    for (let i = 0; i < count; i++) {
      const isBoss = i === count - 1 && player.zoneIdx >= 1;
      enemies.push({
        x: 160 + Math.random() * (canvas.width - 260),
        y: 110 + Math.random() * (canvas.height - 200),
        w: isBoss ? 40 : 24,
        h: isBoss ? 40 : 24,
        hp: (45 + player.zoneIdx * 35) * (isBoss ? 3 : 1),
        maxHp: (45 + player.zoneIdx * 35) * (isBoss ? 3 : 1),
        atk: 10 + player.zoneIdx * 6 + (isBoss ? 8 : 0),
        spd: isBoss ? 1.4 : 1.7 + Math.random() * 0.5,
        boss: isBoss,
        name: isBoss ? `Guardián Corrupto Cap.${player.zoneIdx}` : "Bestia de Soltia",
        cd: 0
      });
    }
  }

  function startGame(idx) {
    const c = CLASSES[idx];
    Object.assign(player, {
      x: canvas.width * 0.3, y: canvas.height * 0.5,
      lv: 1, exp: 0, nextExp: 50,
      hp: c.hp, maxHp: c.hp, mp: c.mp, maxMp: c.mp,
      atk: c.atk, def: c.def, spd: c.spd, weaponLv: 0,
      gold: 150, potions: 3, ores: 2, fury: 0,
      guardianIdx: 0, zoneIdx: 0, chapter: 1, kills: 0, color: c.color, className: c.name
    });
    state = "PLAY";
    spawnZoneEnemies();
    tone(523, 0.12);
    addFloat(player.x, player.y - 20, "¡Aventura iniciada!", "#ffe082");
  }

  function attack(mult = 1, radius = 58, mpCost = 0) {
    if (state !== "PLAY") return;
    if (mpCost > 0 && !cheatMode) {
      if (player.mp < mpCost) {
        addFloat(player.x, player.y - 16, "Sin MP", "#ff8a80");
        return;
      }
      player.mp -= mpCost;
    }
    player.atkTimer = 10;
    const g = GUARDIANS[player.guardianIdx];
    const baseDmg = (player.atk + g.bonusAtk + player.weaponLv * 6) * mult * (cheatMode ? 5 : 1);
    tone(mult > 1 ? 660 : 330, 0.09);

    for (let i = 0; i < 10; i++) {
      particles.push({
        x: player.x + 13, y: player.y + 13,
        vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6,
        color: g.color, life: 18
      });
    }

    enemies.forEach(e => {
      const dx = (e.x + e.w / 2) - (player.x + player.w / 2);
      const dy = (e.y + e.h / 2) - (player.y + player.h / 2);
      if (Math.hypot(dx, dy) <= radius + e.w / 2) {
        const dmg = Math.max(1, Math.round(baseDmg + Math.random() * 6));
        e.hp -= dmg;
        player.fury = Math.min(100, player.fury + 14);
        addFloat(e.x, e.y - 10, `-${dmg}`, g.color);
      }
    });

    enemies = enemies.filter(e => {
      if (e.hp <= 0) {
        player.exp += e.boss ? 90 : 25;
        player.gold += e.boss ? 120 : 22;
        player.ores += e.boss ? 2 : (Math.random() < 0.45 ? 1 : 0);
        player.kills++;
        if (e.boss && player.chapter < 4) {
          player.chapter++;
          addFloat(player.x, player.y - 36, `¡Capítulo ${player.chapter} desbloqueado!`, "#ffd54f");
        }
        while (player.exp >= player.nextExp) {
          player.exp -= player.nextExp;
          player.lv++;
          player.nextExp = Math.round(player.nextExp * 1.45);
          player.maxHp += 24; player.hp = player.maxHp;
          player.maxMp += 12; player.mp = player.maxMp;
          player.atk += 5; player.def += 3;
          tone(784, 0.18);
          addFloat(player.x, player.y - 26, `¡NIVEL ${player.lv}!`, "#81c784");
        }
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

  document.getElementById("btnAtk").onclick = () => attack(1, 56, 0);
  document.getElementById("btnSkill1").onclick = () => attack(1.75, 82, 15);
  document.getElementById("btnSkill2").onclick = () => attack(2.3, 105, 25);
  document.getElementById("btnFury").onclick = () => {
    if (player.fury < 100 && !cheatMode) {
      addFloat(player.x, player.y - 16, `Furia ${player.fury}%`, "#ffb74d");
      return;
    }
    player.fury = 0;
    attack(4.2, 260, 0);
    addFloat(player.x, player.y - 28, `¡INVOCACIÓN: ${GUARDIANS[player.guardianIdx].name}!`, "#ffd54f");
  };

  document.getElementById("btnPotion").onclick = () => {
    if (state !== "PLAY") return;
    if (player.potions > 0 || cheatMode) {
      if (!cheatMode) player.potions--;
      player.hp = Math.min(player.maxHp, player.hp + 90);
      player.mp = Math.min(player.maxMp, player.mp + 45);
      tone(587, 0.12);
      addFloat(player.x, player.y - 18, "+90 HP / +45 MP", "#80cbc4");
    } else if (player.gold >= 30) {
      player.gold -= 30;
      player.potions++;
      addFloat(player.x, player.y - 18, "Poción comprada (-30G)", "#fff59d");
    }
  };

  document.getElementById("btnGuard").onclick = () => {
    if (state !== "PLAY") return;
    player.guardianIdx = (player.guardianIdx + 1) % GUARDIANS.length;
    addFloat(player.x, player.y - 20, GUARDIANS[player.guardianIdx].name, GUARDIANS[player.guardianIdx].color);
  };

  document.getElementById("btnForge").onclick = () => {
    if (state !== "PLAY") return;
    const costGold = (player.weaponLv + 1) * 50;
    if (player.weaponLv >= 9) return;
    if (cheatMode || (player.gold >= costGold && player.ores >= 1)) {
      if (!cheatMode) { player.gold -= costGold; player.ores--; }
      player.weaponLv++;
      tone(880, 0.15);
      addFloat(player.x, player.y - 22, `¡Arma forjada +${player.weaponLv}!`, "#ffd54f");
    } else {
      addFloat(player.x, player.y - 22, `Requiere ${costGold}G + 1 Mineral`, "#ffab91");
    }
  };

  document.getElementById("btnCheat").onclick = () => {
    cheatMode = !cheatMode;
    if (cheatMode) {
      player.gold = 99999;
      player.hp = player.maxHp;
      player.mp = player.maxMp;
    }
    addFloat(player.x, player.y - 22, cheatMode ? "Modo Veterano ON" : "Modo Clásico", "#ce93d8");
  };

  window.addEventListener("keydown", e => {
    keys[e.key] = true;
    if (state === "SELECT") {
      if (e.key === "ArrowRight") selectedClass = (selectedClass + 1) % 3;
      if (e.key === "ArrowLeft") selectedClass = (selectedClass + 2) % 3;
      if (e.key === "Enter" || e.key === " ") startGame(selectedClass);
    } else if (state === "PLAY") {
      if (e.key === " " || e.key === "j") attack(1, 56, 0);
      if (e.key === "k") attack(1.75, 82, 15);
    } else if (state === "GAMEOVER" && (e.key === "Enter" || e.key === " ")) {
      state = "SELECT";
    }
  });
  window.addEventListener("keyup", e => { keys[e.key] = false; });

  canvas.addEventListener("click", e => {
    if (state === "SELECT") {
      const idx = Math.min(2, Math.floor((e.clientX / canvas.width) * 3));
      startGame(idx);
    } else if (state === "GAMEOVER") {
      state = "SELECT";
    }
  });

  function update() {
    if (state !== "PLAY") return;
    if (cheatMode) { player.mp = player.maxMp; }
    else { player.mp = Math.min(player.maxMp, player.mp + 0.04); }

    let dx = 0, dy = 0;
    if (keys["ArrowUp"] || keys["w"]) { dy -= 1; player.dir = "up"; }
    if (keys["ArrowDown"] || keys["s"]) { dy += 1; player.dir = "down"; }
    if (keys["ArrowLeft"] || keys["a"]) { dx -= 1; player.dir = "left"; }
    if (keys["ArrowRight"] || keys["d"]) { dx += 1; player.dir = "right"; }
    if (dx || dy) {
      const len = Math.hypot(dx, dy);
      player.x += (dx / len) * player.spd;
      player.y += (dy / len) * player.spd;
    }

    // Cambio de zona por bordes horizontales
    if (player.x > canvas.width - 32) {
      player.zoneIdx = (player.zoneIdx + 1) % ZONES.length;
      player.x = 46;
      spawnZoneEnemies();
    } else if (player.x < 16) {
      player.zoneIdx = (player.zoneIdx + ZONES.length - 1) % ZONES.length;
      player.x = canvas.width - 56;
      spawnZoneEnemies();
    }
    player.y = Math.max(66, Math.min(canvas.height - 40, player.y));

    if (player.atkTimer > 0) player.atkTimer--;
    if (player.invuln > 0) player.invuln--;

    enemies.forEach(e => {
      const vx = player.x - e.x;
      const vy = player.y - e.y;
      const dist = Math.hypot(vx, vy) || 1;
      if (dist > 24) {
        e.x += (vx / dist) * e.spd;
        e.y += (vy / dist) * e.spd;
      } else if (player.invuln <= 0) {
        const dmg = Math.max(2, e.atk - Math.floor(player.def * 0.5));
        player.hp -= dmg;
        player.invuln = 35;
        tone(140, 0.14, "sawtooth");
        addFloat(player.x, player.y - 14, `-${dmg}`, "#ef5350");
        if (player.hp <= 0) state = "GAMEOVER";
      }
    });

    floats.forEach(f => { f.y -= 0.7; f.life--; });
    floats = floats.filter(f => f.life > 0);
    particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life--; });
    particles = particles.filter(p => p.life > 0);
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (state === "SELECT") {
      ctx.fillStyle = "#121622";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffd54f";
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "center";
      ctx.fillText("HEROES LORE: WIND OF SOLTIA", canvas.width / 2, 54);
      ctx.fillStyle = "#cfd8dc";
      ctx.font = "14px monospace";
      ctx.fillText("Toca un Guerrero para iniciar la aventura", canvas.width / 2, 82);

      CLASSES.forEach((c, i) => {
        const cardW = Math.min(220, (canvas.width - 60) / 3);
        const x = (canvas.width / 2) - (cardW * 1.5 + 12) + i * (cardW + 12);
        const y = 115;
        ctx.fillStyle = "#1e2638";
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 3;
        ctx.fillRect(x, y, cardW, 185);
        ctx.strokeRect(x, y, cardW, 185);

        ctx.fillStyle = c.color;
        ctx.fillRect(x + cardW / 2 - 16, y + 22, 32, 32);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 13px monospace";
        ctx.fillText(c.name, x + cardW / 2, y + 76);
        ctx.font = "12px monospace";
        ctx.fillStyle = "#b0bec5";
        ctx.fillText(`HP:${c.hp} MP:${c.mp}`, x + cardW / 2, y + 104);
        ctx.fillText(`ATK:${c.atk} DEF:${c.def}`, x + cardW / 2, y + 126);
        ctx.fillStyle = "#ffe082";
        ctx.fillText("[ SELECCIONAR ]", x + cardW / 2, y + 162);
      });
      return;
    }

    const z = ZONES[player.zoneIdx];
    ctx.fillStyle = z.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Baldosas decorativas
    ctx.fillStyle = z.accent;
    for (let gx = 32; gx < canvas.width; gx += 64) {
      for (let gy = 72; gy < canvas.height; gy += 64) {
        ctx.fillRect(gx, gy, 18, 18);
      }
    }

    // Portales de borde
    ctx.fillStyle = "rgba(255,213,79,0.28)";
    ctx.fillRect(0, 70, 14, canvas.height - 70);
    ctx.fillRect(canvas.width - 14, 70, 14, canvas.height - 70);

    // Jugador
    const g = GUARDIANS[player.guardianIdx];
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.w, player.h);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.strokeRect(player.x, player.y, player.w, player.h);

    // Guardián elemental orbitando
    const ang = Date.now() * 0.004;
    ctx.fillStyle = g.color;
    ctx.beginPath();
    ctx.arc(player.x + 13 + Math.cos(ang) * 22, player.y + 13 + Math.sin(ang) * 22, 6, 0, Math.PI * 2);
    ctx.fill();

    if (player.atkTimer > 0) {
      ctx.strokeStyle = g.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x + 13, player.y + 13, 44, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Enemigos
    enemies.forEach(e => {
      ctx.fillStyle = e.boss ? "#ff7043" : "#e53935";
      ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = "#111";
      ctx.fillRect(e.x, e.y - 8, e.w, 5);
      ctx.fillStyle = "#66bb6a";
      ctx.fillRect(e.x, e.y - 8, e.w * Math.max(0, e.hp / e.maxHp), 5);
    });

    particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 4, 4);
    });

    ctx.textAlign = "center";
    ctx.font = "bold 13px monospace";
    floats.forEach(f => {
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x + 12, f.y);
    });

    // HUD Superior
    ctx.fillStyle = "rgba(12,15,24,0.88)";
    ctx.fillRect(0, 0, canvas.width, 58);
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd54f";
    ctx.font = "bold 13px monospace";
    ctx.fillText(`Nv.${player.lv} ${player.className} (+${player.weaponLv}) | Cap.${player.chapter}: ${z.name}`, 12, 18);

    // Barras HP / MP / Furia
    ctx.fillStyle = "#333";
    ctx.fillRect(12, 26, 120, 10);
    ctx.fillStyle = "#ef5350";
    ctx.fillRect(12, 26, 120 * Math.max(0, player.hp / player.maxHp), 10);

    ctx.fillStyle = "#333";
    ctx.fillRect(140, 26, 100, 10);
    ctx.fillStyle = "#42a5f5";
    ctx.fillRect(140, 26, 100 * Math.max(0, player.mp / player.maxMp), 10);

    ctx.fillStyle = "#333";
    ctx.fillRect(248, 26, 80, 10);
    ctx.fillStyle = "#ffa726";
    ctx.fillRect(248, 26, 80 * (player.fury / 100), 10);

    ctx.fillStyle = "#eceff1";
    ctx.font = "11px monospace";
    ctx.fillText(`Oro:${player.gold}  Min:${player.ores}  Poc:${player.potions}  Guardián:${g.name}`, 12, 50);

    if (state === "GAMEOVER") {
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ef5350";
      ctx.font = "bold 28px monospace";
      ctx.textAlign = "center";
      ctx.fillText("HAS CAÍDO EN SOLTIA", canvas.width / 2, canvas.height / 2 - 12);
      ctx.fillStyle = "#fff";
      ctx.font = "14px monospace";
      ctx.fillText("Toca la pantalla para volver a elegir héroe", canvas.width / 2, canvas.height / 2 + 22);
    }
  }

  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }
  loop();
})();
