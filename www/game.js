(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const Art = window.SoltiaArt;
  const Sfx = window.SoltiaAudio;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener("resize", resize);
  resize();

  const CLASSES = [
    { name: "Caballero Espada", hp: 175, mp: 70, atk: 27, def: 16, spd: 3.2, color: "#3b82f6" },
    { name: "Lancero del Viento", hp: 150, mp: 85, atk: 30, def: 12, spd: 3.8, color: "#16a34a" },
    { name: "Espadachín Místico", hp: 135, mp: 120, atk: 25, def: 11, spd: 3.5, color: "#9333ea" }
  ];

  const GUARDIANS = [
    { name: "Ignis (Fuego)", color: "#f97316", bonusAtk: 9 },
    { name: "Undine (Agua)", color: "#38bdf8", bonusAtk: 7 },
    { name: "Sylph (Viento)", color: "#4ade80", bonusAtk: 8 },
    { name: "Gnome (Tierra)", color: "#eab308", bonusAtk: 9 }
  ];

  const ZONES = [
    { name: "Aldea Soltia", safe: true },
    { name: "Bosque de los Susurros", safe: false },
    { name: "Ruinas Antiguas", safe: false },
    { name: "Caverna Volcánica", safe: false }
  ];

  let state = "SELECT";
  let selectedClass = 0;
  let veteranMode = false;

  const player = {
    x: 150, y: 220, w: 54, h: 54,
    dirX: 1, dirY: 0, walkFrame: 0,
    lv: 1, exp: 0, nextExp: 50,
    hp: 175, maxHp: 175, mp: 70, maxMp: 70,
    atk: 27, def: 16, spd: 3.2, weaponLv: 0,
    gold: 200, potions: 3, ores: 2,
    fury: 0, guardianIdx: 0, zoneIdx: 0,
    chapter: 1, kills: 0, atkTimer: 0, atkRadius: 74, invuln: 0
  };

  let enemies = [];
  let projectiles = [];
  let chest = null;
  let floats = [];
  let particles = [];
  let ambient = [];
  let shockwaves = [];
  let screenShake = 0;
  let bannerText = "";
  let bannerTimer = 0;
  const keys = {};

  function initAmbient() {
    ambient = [];
    for (let i = 0; i < 28; i++) {
      ambient.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.6,
        vy: player.zoneIdx === 3 ? -0.8 - Math.random() * 0.8 : -0.25 + Math.random() * 0.5,
        size: 2 + Math.floor(Math.random() * 3),
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function addShake(n) { screenShake = Math.max(screenShake, n); }
  function addWave(x, y, maxR, color) { shockwaves.push({ x, y, r: 10, maxR, color, life: 18, maxLife: 18 }); }
  function showBanner(text, frames = 115) { bannerText = text; bannerTimer = frames; }
  function addFloat(x, y, text, color = "#fff") { floats.push({ x, y, text, color, life: 52 }); }

  function saveProgress() {
    try {
      localStorage.setItem("soltia_save_v3", JSON.stringify({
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
      const raw = localStorage.getItem("soltia_save_v3");
      if (!raw) return false;
      const d = JSON.parse(raw);
      selectedClass = CLASSES[d.selectedClass] ? d.selectedClass : 0;
      const c = CLASSES[selectedClass];
      Object.assign(player, c, d);
      return true;
    } catch (_) { return false; }
  }

  function setupZone() {
    enemies = [];
    projectiles = [];
    chest = null;
    initAmbient();
    const z = ZONES[player.zoneIdx];
    showBanner(`Cap.${player.chapter} — ${z.name}`, 105);
    Sfx.startBgm(player.zoneIdx);
    if (z.safe) return;

    chest = { x: canvas.width * 0.74, y: canvas.height * 0.28, opened: false };
    const count = 3 + player.zoneIdx * 2;
    for (let i = 0; i < count; i++) {
      const isBoss = i === count - 1;
      const maxHp = (60 + player.zoneIdx * 42) * (isBoss ? 3.1 : 1);
      enemies.push({
        x: canvas.width * 0.45 + Math.random() * (canvas.width * 0.4),
        y: 95 + Math.random() * (canvas.height - 185),
        w: isBoss ? 72 : 48,
        h: isBoss ? 72 : 48,
        hp: maxHp, maxHp,
        atk: 12 + player.zoneIdx * 6 + (isBoss ? 9 : 0),
        spd: isBoss ? 1.55 : 1.8 + Math.random() * 0.45,
        boss: isBoss,
        hitFlash: 0,
        slowTimer: 0,
        telegraph: 0,
        cd: 55 + Math.floor(Math.random() * 45)
      });
    }
  }

  function startGame(idx, useSave = false) {
    Sfx.init();
    selectedClass = idx;
    const c = CLASSES[idx];
    if (useSave && loadProgress()) {
      player.x = 120;
      player.y = canvas.height * 0.54;
      state = "PLAY";
      setupZone();
      Sfx.fanfare([523, 659, 784, 1046]);
      return;
    }
    Object.assign(player, c, {
      x: 120, y: canvas.height * 0.54,
      lv: 1, exp: 0, nextExp: 50,
      hp: c.hp, maxHp: c.hp, mp: c.mp, maxMp: c.mp,
      weaponLv: 0, gold: 200, potions: 3, ores: 2,
      fury: 0, guardianIdx: 0, zoneIdx: 0,
      chapter: 1, kills: 0, atkTimer: 0, invuln: 0
    });
    state = "PLAY";
    setupZone();
    Sfx.fanfare([440, 554, 659, 880]);
  }

  function getVillageStations() {
    return [
      { cx: canvas.width * 0.26, cy: canvas.height * 0.35, roof: "#dc2626", label: "FORJA", icon: 0 },
      { cx: canvas.width * 0.51, cy: canvas.height * 0.35, roof: "#2563eb", label: "POSADA", icon: 1 },
      { cx: canvas.width * 0.76, cy: canvas.height * 0.35, roof: "#16a34a", label: "ANCIANO", icon: 2 }
    ];
  }

  function interactVillageOrChest() {
    if (state !== "PLAY") return false;
    const z = ZONES[player.zoneIdx];
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;

    if (z.safe) {
      const st = getVillageStations();
      if (Math.hypot(px - st[0].cx, py - st[0].cy) < 96) {
        const cost = (player.weaponLv + 1) * 50;
        if (player.weaponLv < 9 && (veteranMode || (player.gold >= cost && player.ores >= 1))) {
          if (!veteranMode) { player.gold -= cost; player.ores--; }
          player.weaponLv++;
          Sfx.fanfare([587, 784, 988, 1175]);
          addWave(st[0].cx, st[0].cy, 72, "#facc15");
          addFloat(px, player.y - 16, `Herrero: ¡Arma +${player.weaponLv}!`, "#fde047");
          saveProgress();
        } else {
          addFloat(px, player.y - 16, `Forja pide ${cost}G + 1 Mineral`, "#fca5a5");
        }
        return true;
      }
      if (Math.hypot(px - st[1].cx, py - st[1].cy) < 96) {
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        if (player.gold >= 30) {
          player.gold -= 30;
          player.potions++;
          addFloat(px, player.y - 16, "HP/MP llenos + 1 Poción (-30G)", "#5eead4");
        } else {
          addFloat(px, player.y - 16, "Descanso en posada: HP/MP llenos", "#5eead4");
        }
        Sfx.fanfare([523, 659, 784]);
        addWave(px, py, 60, "#5eead4");
        saveProgress();
        return true;
      }
      if (Math.hypot(px - st[2].cx, py - st[2].cy) < 96) {
        Sfx.fanfare([494, 659, 740]);
        showBanner("Anciano: Cruza al este hacia el Bosque y derrota al Jefe", 130);
        addFloat(px, player.y - 16, "¡Bendición del Viento!", "#fef08a");
        return true;
      }
    }

    if (chest && !chest.opened && Math.hypot(px - (chest.x + 22), py - (chest.y + 22)) < 80) {
      chest.opened = true;
      const bonusGold = 65 + player.zoneIdx * 40;
      player.gold += bonusGold;
      player.ores += 1;
      player.potions += 1;
      Sfx.fanfare([587, 740, 880, 1175]);
      addWave(chest.x + 20, chest.y + 18, 66, "#facc15");
      addFloat(chest.x + 20, chest.y - 12, `¡Cofre! +${bonusGold}G +1 Min +1 Poc`, "#fde047");
      saveProgress();
      return true;
    }
    return false;
  }

  function performAttack(mult = 1, radius = 74, mpCost = 0) {
    if (state !== "PLAY") return;
    if (interactVillageOrChest() && mult === 1) return;

    if (mpCost > 0 && !veteranMode) {
      if (player.mp < mpCost) {
        addFloat(player.x + 27, player.y - 14, "Sin MP", "#fca5a5");
        return;
      }
      player.mp -= mpCost;
    }

    player.atkTimer = 12;
    player.atkRadius = radius;
    const g = GUARDIANS[player.guardianIdx];
    const dmgBase = (player.atk + g.bonusAtk + player.weaponLv * 8) * mult * (veteranMode ? 5 : 1);

    if (mult > 1) {
      Sfx.magicCast(player.guardianIdx);
      addWave(player.x + player.w / 2, player.y + player.h / 2, radius * 0.9, g.color);
      addShake(mult >= 4 ? 10 : 5);
    } else {
      Sfx.swordSlash(false);
      addShake(2);
    }

    const pCount = mult >= 4 ? 30 : (mult > 1 ? 20 : 12);
    for (let i = 0; i < pCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (mult >= 4 ? 5 : 2.5) + Math.random() * 4.5;
      particles.push({
        x: player.x + player.w / 2,
        y: player.y + player.h / 2,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 3 === 0 ? "#ffffff" : g.color,
        life: 18 + Math.floor(Math.random() * 10)
      });
    }

    let hitAny = false;
    enemies.forEach(e => {
      const dx = (e.x + e.w / 2) - (player.x + player.w / 2);
      const dy = (e.y + e.h / 2) - (player.y + player.h / 2);
      if (Math.hypot(dx, dy) <= radius + e.w / 2) {
        hitAny = true;
        const dmg = Math.max(1, Math.round(dmgBase + Math.random() * 8));
        e.hp -= dmg;
        e.hitFlash = 8;
        if (mult > 1 && player.guardianIdx === 1) e.slowTimer = 90; // Undine ralentiza
        if (mult > 1 && player.guardianIdx === 2) { e.x += (dx / (Math.hypot(dx, dy) || 1)) * 26; } // Sylph empuja
        player.fury = Math.min(100, player.fury + 16);
        addWave(e.x + e.w / 2, e.y + e.h / 2, e.boss ? 62 : 40, g.color);
        addFloat(e.x + e.w / 2, e.y - 10, `-${dmg}`, g.color);
      }
    });

    if (hitAny) Sfx.hitEnemy(false);

    enemies = enemies.filter(e => {
      if (e.hp <= 0) {
        Sfx.fanfare(e.boss ? [392, 523, 659, 784, 1046] : [440, 587, 784]);
        addWave(e.x + e.w / 2, e.y + e.h / 2, e.boss ? 120 : 58, "#facc15");
        addShake(e.boss ? 9 : 3);
        player.exp += e.boss ? 110 : 30;
        player.gold += e.boss ? 150 : 28;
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
          player.maxHp += 28; player.hp = player.maxHp;
          player.maxMp += 15; player.mp = player.maxMp;
          player.atk += 5; player.def += 3;
          Sfx.fanfare([523, 659, 784, 1046, 1318]);
          addWave(player.x + player.w / 2, player.y + player.h / 2, 105, "#4ade80");
          addFloat(player.x + 27, player.y - 24, `¡NIVEL ${player.lv}!`, "#4ade80");
        }
        saveProgress();
        return false;
      }
      return true;
    });
  }

  function bindHold(id, key) {
    const el = document.getElementById(id);
    el.addEventListener("touchstart", e => { e.preventDefault(); Sfx.init(); keys[key] = true; });
    el.addEventListener("touchend", e => { e.preventDefault(); keys[key] = false; });
    el.addEventListener("mousedown", () => { Sfx.init(); keys[key] = true; });
    el.addEventListener("mouseup", () => keys[key] = false);
  }
  bindHold("btnUp", "ArrowUp");
  bindHold("btnDown", "ArrowDown");
  bindHold("btnLeft", "ArrowLeft");
  bindHold("btnRight", "ArrowRight");

  document.getElementById("btnAtk").onclick = () => performAttack(1, 74, 0);
  document.getElementById("btnSkill1").onclick = () => performAttack(1.85, 98, 15);
  document.getElementById("btnSkill2").onclick = () => performAttack(2.5, 126, 25);
  document.getElementById("btnFury").onclick = () => {
    if (player.fury < 100 && !veteranMode) {
      addFloat(player.x + 27, player.y - 16, `Furia ${player.fury}%`, "#fbbf24");
      return;
    }
    player.fury = 0;
    performAttack(4.6, 300, 0);
    showBanner(`¡FURIA ELEMENTAL: ${GUARDIANS[player.guardianIdx].name}!`, 95);
  };

  document.getElementById("btnPotion").onclick = () => {
    if (state !== "PLAY") return;
    if (player.potions > 0 || veteranMode) {
      if (!veteranMode) player.potions--;
      player.hp = Math.min(player.maxHp, player.hp + 100);
      player.mp = Math.min(player.maxMp, player.mp + 55);
      Sfx.fanfare([523, 659, 880]);
      addWave(player.x + player.w / 2, player.y + player.h / 2, 56, "#5eead4");
      addFloat(player.x + 27, player.y - 16, "+100 HP / +55 MP", "#5eead4");
    } else if (player.gold >= 30) {
      player.gold -= 30;
      player.potions++;
      addFloat(player.x + 27, player.y - 16, "+1 Poción (-30G)", "#fef08a");
    }
  };

  document.getElementById("btnGuard").onclick = () => {
    if (state !== "PLAY") return;
    player.guardianIdx = (player.guardianIdx + 1) % GUARDIANS.length;
    const g = GUARDIANS[player.guardianIdx];
    Sfx.magicCast(player.guardianIdx);
    addWave(player.x + player.w / 2, player.y + player.h / 2, 52, g.color);
    addFloat(player.x + 27, player.y - 18, `Guardián: ${g.name}`, g.color);
  };

  document.getElementById("btnForge").onclick = () => {
    if (state !== "PLAY") return;
    const cost = (player.weaponLv + 1) * 50;
    if (player.weaponLv < 9 && (veteranMode || (player.gold >= cost && player.ores >= 1))) {
      if (!veteranMode) { player.gold -= cost; player.ores--; }
      player.weaponLv++;
      Sfx.fanfare([587, 784, 988, 1175]);
      addWave(player.x + player.w / 2, player.y + player.h / 2, 64, "#fde047");
      addFloat(player.x + 27, player.y - 20, `¡Arma +${player.weaponLv}!`, "#fde047");
      saveProgress();
    } else {
      addFloat(player.x + 27, player.y - 20, `Forja: ${cost}G + 1 Min`, "#fca5a5");
    }
  };

  const topBar = document.querySelector(".top-bar");
  const btnMute = document.createElement("button");
  btnMute.className = "btn-top";
  btnMute.textContent = "BGM/SFX";
  btnMute.onclick = () => {
    const on = Sfx.toggle();
    btnMute.textContent = on ? "BGM/SFX" : "MUTE";
  };
  topBar.appendChild(btnMute);

  document.getElementById("btnCheat").onclick = () => {
    veteranMode = !veteranMode;
    if (veteranMode) { player.gold = 99999; player.hp = player.maxHp; player.mp = player.maxMp; }
    showBanner(veteranMode ? "Modo Héroe Veterano ACTIVADO" : "Modo Aventura Clásica", 90);
  };

  canvas.addEventListener("click", e => {
    Sfx.init();
    if (state === "SELECT") {
      const cardW = Math.min(230, (canvas.width - 70) / 3);
      const startX = (canvas.width / 2) - (cardW * 1.5 + 14);
      const y = 104, h = 210;
      for (let i = 0; i < 3; i++) {
        const x = startX + i * (cardW + 14);
        if (e.clientX >= x && e.clientX <= x + cardW && e.clientY >= y && e.clientY <= y + h) {
          startGame(i, false);
          return;
        }
      }
      if (e.clientY > y + h + 8) startGame(selectedClass, true);
    } else if (state === "GAMEOVER") {
      state = "SELECT";
    }
  });

  function update() {
    if (bannerTimer > 0) bannerTimer--;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - 0.85);
    if (state !== "PLAY") return;

    if (veteranMode) player.mp = player.maxMp;
    else player.mp = Math.min(player.maxMp, player.mp + 0.06);

    let dx = 0, dy = 0;
    if (keys["ArrowUp"] || keys["w"]) dy -= 1;
    if (keys["ArrowDown"] || keys["s"]) dy += 1;
    if (keys["ArrowLeft"] || keys["a"]) dx -= 1;
    if (keys["ArrowRight"] || keys["d"]) dx += 1;

    if (dx || dy) {
      const len = Math.hypot(dx, dy);
      player.dirX = dx / len;
      player.dirY = dy / len;
      player.x += player.dirX * player.spd;
      player.y += player.dirY * player.spd;
      const prev = Math.floor(player.walkFrame);
      player.walkFrame += 0.22;
      if (Math.floor(player.walkFrame) !== prev && Math.floor(player.walkFrame) % 2 === 0) Sfx.step(player.zoneIdx);
    }

    if (player.x > canvas.width - 44) {
      player.zoneIdx = (player.zoneIdx + 1) % ZONES.length;
      player.x = 42;
      setupZone();
    } else if (player.x < 14) {
      player.zoneIdx = (player.zoneIdx + ZONES.length - 1) % ZONES.length;
      player.x = canvas.width - 78;
      setupZone();
    }
    player.y = Math.max(72, Math.min(canvas.height - 62, player.y));

    if (player.atkTimer > 0) player.atkTimer--;
    if (player.invuln > 0) player.invuln--;

    ambient.forEach(a => {
      a.x += a.vx + Math.sin(Date.now() * 0.002 + a.phase) * 0.25;
      a.y += a.vy;
      if (a.y < 60) a.y = canvas.height - 10;
      if (a.y > canvas.height) a.y = 65;
      if (a.x < 0) a.x = canvas.width;
      if (a.x > canvas.width) a.x = 0;
    });

    enemies.forEach(e => {
      if (e.hitFlash > 0) e.hitFlash--;
      if (e.slowTimer > 0) e.slowTimer--;
      const vx = (player.x + player.w / 2) - (e.x + e.w / 2);
      const vy = (player.y + player.h / 2) - (e.y + e.h / 2);
      const dist = Math.hypot(vx, vy) || 1;

      if (e.boss && dist < 240 && e.cd <= 0) {
        e.telegraph = 30;
        e.cd = 105;
      }
      if (e.cd > 0) e.cd--;
      if (e.telegraph > 0) {
        e.telegraph--;
        if (e.telegraph === 1) {
          // El jefe dispara 3 orbes elementales en abanico
          const baseAng = Math.atan2(vy, vx);
          [-0.28, 0, 0.28].forEach(off => {
            projectiles.push({
              x: e.x + e.w / 2,
              y: e.y + e.h / 2,
              vx: Math.cos(baseAng + off) * 4.4,
              vy: Math.sin(baseAng + off) * 4.4,
              dmg: Math.max(6, e.atk - 3),
              color: player.zoneIdx === 3 ? "#f97316" : "#a855f7",
              life: 95
            });
          });
        }
      }

      const speedMult = (e.telegraph > 0 ? 0.3 : 1) * (e.slowTimer > 0 ? 0.45 : 1);
      if (dist > 30) {
        e.x += (vx / dist) * e.spd * speedMult;
        e.y += (vy / dist) * e.spd * speedMult;
      } else if (player.invuln <= 0 && !veteranMode) {
        const dmg = Math.max(2, e.atk - Math.floor(player.def * 0.55));
        player.hp -= dmg;
        player.invuln = 36;
        Sfx.playerHurt();
        addShake(7);
        addWave(player.x + player.w / 2, player.y + player.h / 2, 48, "#ef4444");
        addFloat(player.x + 27, player.y - 12, `-${dmg}`, "#ef4444");
        if (player.hp <= 0) { player.hp = 0; state = "GAMEOVER"; }
      }
    });

    projectiles.forEach(pr => {
      pr.x += pr.vx;
      pr.y += pr.vy;
      pr.life--;
      if (player.invuln <= 0 && !veteranMode && Math.hypot(pr.x - (player.x + player.w / 2), pr.y - (player.y + player.h / 2)) < 26) {
        pr.life = 0;
        const dmg = Math.max(3, pr.dmg - Math.floor(player.def * 0.45));
        player.hp -= dmg;
        player.invuln = 34;
        Sfx.playerHurt();
        addShake(6);
        addFloat(player.x + 27, player.y - 12, `-${dmg}`, "#fca5a5");
        if (player.hp <= 0) { player.hp = 0; state = "GAMEOVER"; }
      }
    });
    projectiles = projectiles.filter(pr => pr.life > 0);

    floats.forEach(f => { f.y -= 0.85; f.life--; });
    floats = floats.filter(f => f.life > 0);
    particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.vx *= 0.93; p.vy *= 0.93; p.life--; });
    particles = particles.filter(p => p.life > 0);
    shockwaves.forEach(sw => { sw.life--; sw.r += (sw.maxR - sw.r) * 0.25; });
    shockwaves = shockwaves.filter(sw => sw.life > 0);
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
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw() {
    ctx.save();
    if (screenShake > 0) {
      ctx.translate(Math.round((Math.random() - 0.5) * screenShake * 1.6), Math.round((Math.random() - 0.5) * screenShake * 1.6));
    }
    ctx.clearRect(-20, -20, canvas.width + 40, canvas.height + 40);

    if (state === "SELECT") {
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, "#0f172a");
      grad.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#fde047";
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "center";
      ctx.fillText("HEROES LORE: WIND OF SOLTIA", canvas.width / 2, 46);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "13px monospace";
      ctx.fillText("Edición 16-Bit · Elige tu Guerrero", canvas.width / 2, 72);

      const cardW = Math.min(230, (canvas.width - 70) / 3);
      const startX = (canvas.width / 2) - (cardW * 1.5 + 14);
      CLASSES.forEach((c, i) => {
        const x = startX + i * (cardW + 14);
        const y = 104;
        ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 3;
        ctx.fillRect(x, y, cardW, 210);
        ctx.strokeRect(x, y, cardW, 210);

        blit(Art.hero(i, Math.floor(Date.now() / 220) % 4, false), x + cardW / 2 - 48, y + 2, 2);

        ctx.fillStyle = "#fff";
        ctx.font = "bold 13px monospace";
        ctx.fillText(c.name, x + cardW / 2, y + 106);
        ctx.font = "12px monospace";
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(`HP ${c.hp} · MP ${c.mp}`, x + cardW / 2, y + 130);
        ctx.fillText(`ATK ${c.atk} · DEF ${c.def}`, x + cardW / 2, y + 150);
        ctx.fillStyle = "#fde047";
        ctx.fillText("[ COMENZAR ]", x + cardW / 2, y + 186);
      });

      if (localStorage.getItem("soltia_save_v3")) {
        ctx.fillStyle = "#5eead4";
        ctx.font = "bold 13px monospace";
        ctx.fillText("Toca abajo para CONTINUAR partida guardada", canvas.width / 2, canvas.height - 20);
      }
      ctx.restore();
      return;
    }

    const z = ZONES[player.zoneIdx];
    const tick = Math.floor(Date.now() / 170);
    const map = Art.background(player.zoneIdx, canvas.width, canvas.height);
    ctx.drawImage(map, 0, 0, map.width * 3, map.height * 3);

    // Árboles / columnas / rocas
    const tree = Art.tree(player.zoneIdx);
    for (let tx = 18, i = 0; tx < canvas.width - 60; tx += 115, i++) {
      shadow(tx + 48, 158 + (i % 2) * 8, 34);
      blit(tree, tx, 56 + (i % 2) * 8, 2, i % 2 === 1);
      blit(tree, tx + 38, canvas.height - 110 - (i % 3) * 6, 2, i % 2 === 0);
    }

    // Aldea Soltia: Casas + NPCs animados
    if (z.safe) {
      const px = player.x + player.w / 2, py = player.y + player.h / 2;
      getVillageStations().forEach(st => {
        const y = st.cy - 68;
        shadow(st.cx, y + 130, 66);
        blit(Art.house(st.roof, st.icon), st.cx - 72, y, 2);
        blit(Art.npc(st.icon, tick % 2), st.cx + 32, y + 54, 1.8);
        const near = Math.hypot(px - st.cx, py - st.cy) < 96;
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = near ? "rgba(250, 204, 21, 0.95)" : "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(st.cx - 42, y + 135, 84, 16);
        ctx.fillStyle = near ? "#111" : "#fef08a";
        ctx.fillText(near ? `[ATK] ${st.label}` : st.label, st.cx, y + 147);
      });
    }

    if (chest) {
      shadow(chest.x + 22, chest.y + 36, 22);
      blit(Art.chest(chest.opened), chest.x - 2, chest.y - 6, 2);
    }

    // Ondas mágicas
    shockwaves.forEach(sw => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife) * 0.78;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Enemigos y Jefes
    enemies.forEach(e => {
      if (e.telegraph > 0) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.3)";
        ctx.beginPath();
        ctx.arc(e.x + e.w / 2, e.y + e.h / 2, e.w * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      const size = e.boss ? 120 : 84;
      shadow(e.x + e.w / 2, e.y + e.h + 4, size * 0.34);
      const faceRight = player.x + player.w / 2 > e.x + e.w / 2;
      blit(Art.enemy(player.zoneIdx, e.boss, tick % 2), e.x + e.w / 2 - size / 2, e.y + e.h - size + 6, size / 48,
        player.zoneIdx === 1 && faceRight);
      if (e.hitFlash > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(e.x, e.y, e.w, e.h);
      }
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(e.x, e.y - 10, e.w, 6);
      ctx.fillStyle = e.boss ? "#f97316" : (e.slowTimer > 0 ? "#38bdf8" : "#22c55e");
      ctx.fillRect(e.x, e.y - 10, e.w * Math.max(0, e.hp / e.maxHp), 6);
    });

    // Proyectiles de Jefes
    projectiles.forEach(pr => {
      ctx.save();
      ctx.shadowColor = pr.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Héroe 48x48 escalado x2
    shadow(player.x + player.w / 2, player.y + player.h + 8, 24);
    if (!(player.invuln > 0 && Math.floor(player.invuln / 4) % 2)) {
      blit(Art.hero(selectedClass, Math.floor(player.walkFrame) % 4, player.atkTimer > 4),
        player.x - 21, player.y - 34, 2, player.dirX < -0.1);
    }

    // Guardián elemental orbitando
    const g = GUARDIANS[player.guardianIdx];
    const ang = Date.now() * 0.0045;
    const gx = player.x + player.w / 2 + Math.cos(ang) * 38;
    const gy = player.y + player.h / 2 + Math.sin(ang) * 38;
    ctx.save();
    ctx.shadowColor = g.color; ctx.shadowBlur = 18; ctx.fillStyle = g.color;
    ctx.beginPath(); ctx.arc(gx, gy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#fff";
    ctx.fillRect(gx - 3, gy - 3, 3, 3);
    ctx.restore();

    // Estela de corte elemental
    if (player.atkTimer > 0) {
      const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
      const dir = Math.atan2(player.dirY, player.dirX);
      const t = 1 - player.atkTimer / 12, R = player.atkRadius * 0.86;
      ctx.save();
      ctx.globalAlpha = Math.min(1, player.atkTimer / 6);
      ctx.fillStyle = g.color; ctx.shadowColor = g.color; ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(cx, cy, R, dir - 1.35, dir - 0.5 + t * 1.9);
      ctx.arc(cx, cy, R * 0.64, dir - 0.5 + t * 1.9, dir - 1.35, true);
      ctx.fill();
      ctx.restore();
    }

    // Partículas de combate y ambiente (luciérnagas / brasas / polvo)
    particles.forEach(p => { ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 5, 5); });
    ambient.forEach(a => {
      ctx.fillStyle = player.zoneIdx === 3 ? "rgba(251, 146, 60, 0.7)" : "rgba(254, 240, 138, 0.45)";
      ctx.fillRect(a.x, a.y, a.size, a.size);
    });

    // Rayos de luz diagonal en Aldea y Bosque
    if (player.zoneIdx <= 1) {
      ctx.save();
      const rayGrad = ctx.createLinearGradient(0, 60, canvas.width * 0.6, canvas.height);
      rayGrad.addColorStop(0, "rgba(254, 249, 195, 0.11)");
      rayGrad.addColorStop(1, "rgba(254, 249, 195, 0)");
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(80, 60); ctx.lineTo(260, 60); ctx.lineTo(440, canvas.height); ctx.lineTo(220, canvas.height);
      ctx.fill();
      ctx.restore();
    }

    // Textos flotantes
    ctx.textAlign = "center";
    ctx.font = "bold 13px monospace";
    floats.forEach(f => {
      ctx.lineWidth = 3; ctx.strokeStyle = "#0f172a";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    });

    if (bannerTimer > 0 && bannerText) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fillRect(canvas.width / 2 - 215, 68, 430, 28);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(canvas.width / 2 - 215, 68, 430, 28);
      ctx.fillStyle = "#fef08a";
      ctx.font = "bold 13px monospace";
      ctx.fillText(bannerText, canvas.width / 2, 86);
    }

    // HUD superior
    ctx.fillStyle = "rgba(10, 14, 23, 0.92)";
    ctx.fillRect(0, 0, canvas.width, 56);
    ctx.textAlign = "left";
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 13px monospace";
    ctx.fillText(`Nv.${player.lv} ${CLASSES[selectedClass].name} (+${player.weaponLv}) · ${z.name}`, 12, 18);

    ctx.fillStyle = "#1e293b"; ctx.fillRect(12, 25, 115, 9);
    ctx.fillStyle = "#ef4444"; ctx.fillRect(12, 25, 115 * Math.max(0, player.hp / player.maxHp), 9);

    ctx.fillStyle = "#1e293b"; ctx.fillRect(134, 25, 95, 9);
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(134, 25, 95 * Math.max(0, player.mp / player.maxMp), 9);

    ctx.fillStyle = "#1e293b"; ctx.fillRect(236, 25, 76, 9);
    ctx.fillStyle = "#f97316"; ctx.fillRect(236, 25, 76 * (player.fury / 100), 9);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "11px monospace";
    ctx.fillText(`Oro:${player.gold}  Min:${player.ores}  Poc:${player.potions}  Guard:${g.name}`, 12, 48);

    if (state === "GAMEOVER") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.82)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ef4444";
      ctx.font = "bold 28px monospace";
      ctx.textAlign = "center";
      ctx.fillText("HAS CAÍDO EN SOLTIA", canvas.width / 2, canvas.height / 2 - 14);
      ctx.fillStyle = "#fff";
      ctx.font = "14px monospace";
      ctx.fillText("Toca la pantalla para volver a elegir héroe", canvas.width / 2, canvas.height / 2 + 20);
    }
    ctx.restore();
  }

  function loop() { update(); draw(); requestAnimationFrame(loop); }
  loop();
})();
