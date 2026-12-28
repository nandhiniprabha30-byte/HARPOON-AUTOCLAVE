const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreVal = document.getElementById("scoreVal");
const waveVal = document.getElementById("waveVal");
const hullVal = document.getElementById("hullVal");
const trayStatus = document.getElementById("trayStatus");
const sterileStatus = document.getElementById("sterileStatus");
const pressureBar = document.getElementById("pressureBar");
const pressurePct = document.getElementById("pressurePct");
const safeZoneBadge = document.getElementById("safeZoneBadge");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlaySubtitle = document.getElementById("overlaySubtitle");
const menuView = document.getElementById("menuView");
const instructionsView = document.getElementById("instructionsView");
const endView = document.getElementById("endView");
const startBtn = document.getElementById("startBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const backBtn = document.getElementById("backBtn");
const restartBtn = document.getElementById("restartBtn");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const menuBtn = document.getElementById("menuBtn");
const levelBtns = document.querySelectorAll(".level-btn");

const W = canvas.width;
const H = canvas.height;

// Original Web Audio API Synthesizer for Steampunk SFX
let audioCtx = null;
function playSound(type) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === "valveUp") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.14);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === "valveDown") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.18);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (type === "tetherAttach") {
      osc.type = "square";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(440, now + 0.05);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === "tetherRelease") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.1);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === "harpoon") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === "success") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554, now + 0.09);
      osc.frequency.setValueAtTime(659, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === "fail") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.32);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.32);
    }
  } catch (_) {}
}

const ZONES = {
  1: { name: "Cloudbank Drift", skyTop: "#1f2a48", skyBot: "#0e1528", speedMult: 1, mineChance: 0.22, scoreMult: 1 },
  2: { name: "Aether Storm", skyTop: "#2b2147", skyBot: "#120e24", speedMult: 1.25, mineChance: 0.32, scoreMult: 1.5 },
  3: { name: "Leviathan Spire", skyTop: "#361d32", skyBot: "#120b18", speedMult: 1.5, mineChance: 0.44, scoreMult: 2 },
};

const keys = new Set();
const mouse = { x: W * 0.65, y: H * 0.5 };

let selectedLevel = 1;
let state = "menu"; // menu | playing | paused | gameover
let score = 0;
let wave = 1;
let hull = 3;
let steam = 100;
let lastTime = 0;
let spawnTimer = 0;
let valveTimer = 0;
let shake = 0;

const GRAVITY = 1150;
const JUMP_VEL = -520;
const MOVE_SPEED = 290;

const player = {
  x: 160,
  y: H - 80,
  vx: 0,
  vy: 0,
  r: 20,
  angle: 0,
  invuln: 0,
  cooldown: 0,
  onGround: false,
};

const platforms = [
  { x: 0, y: H - 36, w: W, h: 36, dock: true }, // Main cloud-deck dock
  { x: 95, y: H - 155, w: 195, h: 20, gear: true },
  { x: 360, y: H - 235, w: 200, h: 20, pipe: true },
  { x: 630, y: H - 165, w: 195, h: 20, gear: true },
  { x: 205, y: H - 335, w: 175, h: 20, pipe: true },
  { x: 530, y: H - 355, w: 175, h: 20, gear: true },
];

const autoclave = {
  x: W / 2,
  y: 68,
  r: 22,
};

const tether = {
  attached: false,
  length: 0,
  maxLength: 320,
};

const sterilization = {
  active: false,
  progress: 0,
  duration: 4.0,
};

const scenery = {
  gearAngle: 0,
  islands: [
    { x: 130, y: 120, w: 130, h: 26 },
    { x: 460, y: 95, w: 160, h: 30 },
    { x: 740, y: 135, w: 110, h: 22 },
  ],
};

let harpoons = [];
let enemies = [];
let valves = [];
let trays = [];
let particles = [];
let floatingTexts = [];
let pathHistory = [];
let elapsed = 0;
let trayTimer = 0;
let carryingTray = false;
let level1Cleared = false;

const shadowHazard = {
  active: false,
  x: 160,
  y: H - 80,
  r: 17,
};
let clouds = Array.from({ length: 16 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  r: 26 + Math.random() * 44,
  speed: 14 + Math.random() * 24,
  alpha: 0.05 + Math.random() * 0.08,
}));

function resetGame() {
  const zone = ZONES[selectedLevel];
  score = 0;
  wave = selectedLevel;
  hull = 3;
  steam = 100;
  spawnTimer = 0.6;
  valveTimer = 4.5;
  shake = 0;

  player.x = 160;
  player.y = H - 80;
  player.vx = 0;
  player.vy = 0;
  player.invuln = 0;
  player.cooldown = 0;
  player.onGround = false;

  tether.attached = false;
  tether.length = 0;
  sterilization.active = false;
  sterilization.progress = 0;

  harpoons = [];
  enemies = [];
  valves = [];
  trays = [];
  particles = [];
  floatingTexts = [];
  pathHistory = [];
  elapsed = 0;
  trayTimer = selectedLevel === 1 ? 999 : 2.0;
  carryingTray = false;
  level1Cleared = false;
  shadowHazard.active = false;
  if (selectedLevel === 1) {
    trays.push({ x: 200, y: H - 155 - 12, w: 22, h: 14, pulse: 0 });
  }
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  syncHud();
}

function syncHud() {
  scoreVal.textContent = score;
  waveVal.textContent = wave;
  hullVal.textContent = hull;
  trayStatus.textContent = sterilization.active ? "CHAMBER" : carryingTray ? "CARRYING" : "NONE";
  sterileStatus.textContent = sterilization.active
    ? `${Math.round((sterilization.progress / sterilization.duration) * 100)}%`
    : "IDLE";

  const pct = Math.max(0, Math.min(100, steam));
  pressureBar.style.width = `${pct}%`;
  pressurePct.textContent = `${Math.round(pct)}%`;

  if (pct < 20 || pct > 80) {
    pressureBar.style.background = "linear-gradient(90deg, #ff3b4e, #ff6b6b)";
    safeZoneBadge.textContent = pct < 20 ? "LOW" : "HIGH";
    safeZoneBadge.style.color = "#ff5c6c";
    safeZoneBadge.style.borderColor = "rgba(255, 92, 108, 0.5)";
    safeZoneBadge.style.background = "rgba(255, 92, 108, 0.16)";
  } else if (pct >= 30 && pct <= 75) {
    pressureBar.style.background = "linear-gradient(90deg, #2ee59d, #5ce1e6)";
    safeZoneBadge.textContent = "SAFE";
    safeZoneBadge.style.color = "#2ee59d";
    safeZoneBadge.style.borderColor = "rgba(46, 229, 157, 0.45)";
    safeZoneBadge.style.background = "rgba(46, 229, 157, 0.16)";
  } else {
    pressureBar.style.background = "linear-gradient(90deg, #ffae38, #f3c677)";
    safeZoneBadge.textContent = "WARN";
    safeZoneBadge.style.color = "#ffae38";
    safeZoneBadge.style.borderColor = "rgba(255, 174, 56, 0.45)";
    safeZoneBadge.style.background = "rgba(255, 174, 56, 0.16)";
  }
}

function spawnParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 140;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.4 + Math.random() * 0.35,
      maxLife: 0.75,
      r: 2 + Math.random() * 3,
      color,
    });
  }
}

function spawnEnemy() {
  const zone = ZONES[selectedLevel];
  const fromRight = Math.random() < 0.78;
  const sideY = 45 + Math.random() * (H - 90);
  const speed = (75 + wave * 12 + Math.random() * 45) * zone.speedMult;
  const isMine = Math.random() < zone.mineChance;
  enemies.push({
    x: fromRight ? W + 30 : Math.random() * W,
    y: fromRight ? sideY : Math.random() < 0.5 ? -30 : H + 30,
    r: isMine ? 18 : 17 + Math.random() * 8,
    speed,
    hp: isMine ? 2 : 1,
    kind: isMine ? "mine" : "skywhale",
    wobble: Math.random() * Math.PI * 2,
  });
}

function spawnValve() {
  valves.push({
    x: 90 + Math.random() * (W - 180),
    y: 70 + Math.random() * (H - 140),
    r: 13,
    pulse: 0,
    life: 11,
  });
}

function spawnTray() {
  const dock = platforms[1 + Math.floor(Math.random() * (platforms.length - 1))];
  trays.push({
    x: dock.x + dock.w * (0.25 + Math.random() * 0.5),
    y: dock.y - 12,
    w: 22,
    h: 14,
    pulse: 0,
  });
}

function triggerValve(side) {
  if (state !== "playing") return;
  const vx = autoclave.x + side;
  const vy = autoclave.y;
  if (side < 0) {
    steam = Math.min(100, steam + 20);
    playSound("valveUp");
    spawnParticles(vx, vy, "#5ce1e6", 14);
    floatingTexts.push({ x: vx, y: vy - 18, text: "+20% STEAM", color: "#5ce1e6", life: 0.9 });
  } else {
    steam = Math.max(0, steam - 15);
    player.cooldown = 0;
    playSound("valveDown");
    spawnParticles(vx, vy, "#ffae38", 14);
    floatingTexts.push({ x: vx, y: vy - 18, text: "VENTED!", color: "#ffae38", life: 0.9 });
  }
  syncHud();
}

function fireHarpoon() {
  if (state !== "playing" || player.cooldown > 0 || steam < 8) return;
  const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  const speed = 620;
  harpoons.push({
    x: player.x + Math.cos(angle) * 24,
    y: player.y + Math.sin(angle) * 24,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    angle,
    life: 1.5,
  });
  steam = Math.max(0, steam - 8);
  player.cooldown = 0.22;
  playSound("harpoon");
  spawnParticles(player.x + Math.cos(angle) * 22, player.y + Math.sin(angle) * 22, "#5ce1e6", 6);
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  syncHud();
}

function update(dt) {
  scenery.gearAngle += dt * 1.4;
  for (const c of clouds) {
    c.x -= c.speed * dt;
    if (c.x < -c.r * 2) {
      c.x = W + c.r * 2;
      c.y = Math.random() * H;
    }
  }

  if (state !== "playing") return;

  const zone = ZONES[selectedLevel];
  elapsed += dt;
  steam = Math.min(100, steam + (tether.attached ? 10.5 : 7.5) * dt);
  if (steam >= 99) {
    steam = 85;
    shake = 6;
    spawnParticles(autoclave.x, autoclave.y - 34, "#ff3b4e", 14);
    floatingTexts.push({ x: autoclave.x, y: autoclave.y - 50, text: "OVERPRESSURE!", color: "#ff3b4e", life: 1.0 });
  }
  if (player.cooldown > 0) player.cooldown -= dt;
  if (player.invuln > 0) player.invuln -= dt;
  if (shake > 0) shake = Math.max(0, shake - 28 * dt);

  let mx = 0;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) mx -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) mx += 1;

  player.vx += (mx * MOVE_SPEED - player.vx) * Math.min(1, dt * 12);
  if ((keys.has("KeyW") || keys.has("ArrowUp")) && player.onGround) {
    player.vy = JUMP_VEL;
    player.onGround = false;
    spawnParticles(player.x, player.y + player.r, "#f3c677", 6);
  }

  player.vy += GRAVITY * dt;

  // Winch-tether pendulum constraint to autoclave
  if (tether.attached) {
    const dx = player.x - autoclave.x;
    const dy = player.y - autoclave.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > tether.length) {
      const nx = dx / dist;
      const ny = dy / dist;
      player.x = autoclave.x + nx * tether.length;
      player.y = autoclave.y + ny * tether.length;
      const radialVel = player.vx * nx + player.vy * ny;
      if (radialVel > 0) {
        player.vx -= radialVel * nx;
        player.vy -= radialVel * ny;
      }
    }
  }

  // Horizontal movement & side platform collisions
  player.x = Math.max(player.r + 10, Math.min(W - player.r - 10, player.x + player.vx * dt));
  for (const plat of platforms) {
    if (player.y + player.r > plat.y + 4 && player.y - player.r < plat.y + plat.h - 4) {
      if (player.vx > 0 && player.x + player.r > plat.x && player.x - player.r < plat.x) {
        player.x = plat.x - player.r;
        player.vx = 0;
      } else if (player.vx < 0 && player.x - player.r < plat.x + plat.w && player.x + player.r > plat.x + plat.w) {
        player.x = plat.x + plat.w + player.r;
        player.vx = 0;
      }
    }
  }

  // Vertical movement & top/bottom platform collisions
  const prevBottom = player.y + player.r;
  const prevTop = player.y - player.r;
  player.y = Math.max(player.r + 6, player.y + player.vy * dt);
  player.onGround = false;

  for (const plat of platforms) {
    const withinX = player.x + player.r * 0.72 > plat.x && player.x - player.r * 0.72 < plat.x + plat.w;
    if (!withinX) continue;
    if (player.vy >= 0 && prevBottom <= plat.y + 8 && player.y + player.r >= plat.y) {
      player.y = plat.y - player.r;
      player.vy = 0;
      player.onGround = true;
      break;
    }
    if (player.vy < 0 && prevTop >= plat.y + plat.h - 8 && player.y - player.r <= plat.y + plat.h) {
      player.y = plat.y + plat.h + player.r;
      player.vy = 0;
      break;
    }
  }

  player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

  // Record player path and update 3-second delayed trailing shadow hazard (Zones 2 & 3)
  if (selectedLevel > 1) {
    pathHistory.push({ x: player.x, y: player.y, t: elapsed });
    const targetTime = elapsed - 3.0;
    while (pathHistory.length > 1 && pathHistory[1].t <= targetTime) {
      pathHistory.shift();
    }
    if (elapsed >= 3.0 && pathHistory.length > 0) {
      shadowHazard.active = true;
      shadowHazard.x = pathHistory[0].x;
      shadowHazard.y = pathHistory[0].y;
      if (player.invuln <= 0 && Math.hypot(shadowHazard.x - player.x, shadowHazard.y - player.y) < shadowHazard.r + player.r - 4) {
        hull -= 1;
        player.invuln = 1.4;
        shake = 12;
        spawnParticles(player.x, player.y, "#b84dff", 20);
        floatingTexts.push({ x: player.x, y: player.y - 26, text: "SHADOW HIT! -1 HULL", color: "#ff3b4e", life: 1.0 });
        syncHud();
        if (hull <= 0) {
          endGame("CONSUMED BY SHADOW");
          return;
        }
      }
    }
  }

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnEnemy();
    spawnTimer = Math.max(0.42, (1.55 - wave * 0.1) / zone.speedMult);
  }

  valveTimer -= dt;
  if (valveTimer <= 0) {
    spawnValve();
    valveTimer = 6.5;
  }

  trayTimer -= dt;
  if (trayTimer <= 0 && trays.length < 3) {
    spawnTray();
    trayTimer = 7.5;
  }

  for (let i = harpoons.length - 1; i >= 0; i--) {
    const h = harpoons[i];
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.life -= dt;
    if (h.life <= 0 || h.x < -40 || h.x > W + 40 || h.y < -40 || h.y > H + 40) {
      harpoons.splice(i, 1);
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.wobble += dt * 4;
    const angle = Math.atan2(player.y - e.y, player.x - e.x);
    e.x += Math.cos(angle) * e.speed * dt;
    e.y += Math.sin(angle) * e.speed * dt + Math.sin(e.wobble) * 18 * dt;

    let destroyed = false;
    for (let j = harpoons.length - 1; j >= 0; j--) {
      const h = harpoons[j];
      if (Math.hypot(e.x - h.x, e.y - h.y) < e.r + 8) {
        harpoons.splice(j, 1);
        e.hp -= 1;
        spawnParticles(h.x, h.y, "#ffae38", 8);
        if (e.hp <= 0) {
          const basePts = e.kind === "mine" ? 25 : 10;
          score += Math.round(basePts * zone.scoreMult);
          wave = selectedLevel + Math.floor(score / 150);
          spawnParticles(e.x, e.y, e.kind === "mine" ? "#ff5c6c" : "#5ce1e6", 14);
          enemies.splice(i, 1);
          destroyed = true;
          for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  syncHud();
        }
        break;
      }
    }
    if (destroyed) continue;

    if (player.invuln <= 0 && Math.hypot(e.x - player.x, e.y - player.y) < e.r + player.r - 3) {
      hull -= 1;
      player.invuln = 1.4;
      shake = 10;
      spawnParticles(player.x, player.y, "#ff5c6c", 18);
      enemies.splice(i, 1);
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  syncHud();
      if (hull <= 0) {
        endGame();
        return;
      }
    }
  }

  for (let i = valves.length - 1; i >= 0; i--) {
    const v = valves[i];
    v.pulse += dt * 4;
    v.life -= dt;
    if (Math.hypot(v.x - player.x, v.y - player.y) < v.r + player.r) {
      steam = Math.min(100, steam + 40);
      score += Math.round(15 * zone.scoreMult);
      spawnParticles(v.x, v.y, "#ffae38", 12);
      valves.splice(i, 1);
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  syncHud();
      continue;
    }
    if (v.life <= 0) valves.splice(i, 1);
  }

  for (let i = trays.length - 1; i >= 0; i--) {
    const tr = trays[i];
    tr.pulse += dt * 4;
    if (!carryingTray && Math.hypot(tr.x - player.x, tr.y - player.y) < player.r + 16) {
      if (tether.attached) {
        carryingTray = true;
        trays.splice(i, 1);
        spawnParticles(tr.x, tr.y, "#f3c677", 10);
        floatingTexts.push({ x: player.x, y: player.y - 24, text: "TRAY PICKED UP!", color: "#f3c677", life: 0.9 });
      } else {
        floatingTexts.push({ x: tr.x, y: tr.y - 20, text: "ATTACH TETHER (E)", color: "#ffae38", life: 0.6 });
      }
    }
  }

  if (carryingTray && !sterilization.active && Math.hypot(player.x - autoclave.x, player.y - autoclave.y) < 52) {
    carryingTray = false;
    sterilization.active = true;
    sterilization.progress = 0;
    spawnParticles(autoclave.x, autoclave.y, "#5ce1e6", 12);
    floatingTexts.push({ x: autoclave.x, y: autoclave.y + 42, text: "STERILIZING...", color: "#5ce1e6", life: 1.0 });
  }

  if (sterilization.active) {
    const inSafeBand = steam >= 30 && steam <= 75;
    if (inSafeBand) {
      sterilization.progress += dt;
      if (sterilization.progress >= sterilization.duration) {
        sterilization.active = false;
        sterilization.progress = 0;
        const pts = Math.round(100 * zone.scoreMult);
        score += pts;
        playSound("success");
        spawnParticles(autoclave.x, autoclave.y, "#2ee59d", 20);
        floatingTexts.push({ x: autoclave.x, y: autoclave.y + 42, text: `CYCLE COMPLETE! +${pts}`, color: "#2ee59d", life: 1.2 });
        syncHud();
        if (selectedLevel === 1) {
          level1Cleared = true;
          winLevel();
          return;
        }
      }
    } else {
      sterilization.progress = Math.max(0, sterilization.progress - dt * 1.2);
    }
  }

  // Continuous dock pipe steam & high-pressure autoclave steam puffs
  if (Math.random() < dt * 7) {
    for (const plat of platforms) {
      if (plat.pipe) {
        particles.push({
          x: plat.x + plat.w - 21,
          y: plat.y - 20,
          vx: (Math.random() - 0.5) * 16,
          vy: -28 - Math.random() * 24,
          life: 0.7,
          maxLife: 0.7,
          r: 3 + Math.random() * 3,
          color: "rgba(246, 239, 226, 0.55)",
        });
      }
    }
  }
  if (steam > 75 && Math.random() < dt * 10) {
    particles.push({
      x: autoclave.x + (Math.random() - 0.5) * 12,
      y: autoclave.y - 46,
      vx: (Math.random() - 0.5) * 24,
      vy: -40 - Math.random() * 25,
      life: 0.55,
      maxLife: 0.55,
      r: 3 + Math.random() * 3,
      color: steam > 80 ? "#ff5c6c" : "#f3c677",
    });
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  syncHud();
}

function draw() {
  const zone = ZONES[selectedLevel];
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, zone.skyTop);
  grad.addColorStop(1, zone.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Background scenery: distant floating islands
  for (const isl of scenery.islands) {
    ctx.fillStyle = "rgba(18, 22, 42, 0.75)";
    ctx.beginPath();
    ctx.moveTo(isl.x, isl.y);
    ctx.lineTo(isl.x + isl.w, isl.y);
    ctx.lineTo(isl.x + isl.w * 0.72, isl.y + isl.h);
    ctx.lineTo(isl.x + isl.w * 0.28, isl.y + isl.h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(243, 198, 119, 0.12)";
    ctx.fillRect(isl.x + 8, isl.y - 6, 12, 6);
  }

  // Drifting cloud banks
  for (const c of clouds) {
    ctx.fillStyle = `rgba(243, 198, 119, ${c.alpha})`;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.arc(c.x + c.r * 0.6, c.y + 6, c.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }

  // Floating sky-whale cloud docks & steampunk machinery
  for (const plat of platforms) {
    if (plat.gear) {
      ctx.save();
      ctx.translate(plat.x + 22, plat.y + plat.h + 8);
      ctx.rotate(scenery.gearAngle);
      ctx.strokeStyle = "rgba(201, 151, 70, 0.65)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      for (let t = 0; t < 6; t++) {
        const a = (t * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
        ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
        ctx.stroke();
      }
      // Pressure warning border pulse (<20% or >80%)
  if (state === "playing" && (steam < 20 || steam > 80)) {
    const warnAlpha = 0.18 + 0.16 * Math.sin(elapsed * 9);
    ctx.strokeStyle = `rgba(255, 59, 78, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  ctx.restore();
    }
    if (plat.pipe) {
      ctx.fillStyle = "#4d3826";
      ctx.strokeStyle = "#c99746";
      ctx.lineWidth = 1.5;
      ctx.fillRect(plat.x + plat.w - 28, plat.y - 18, 14, 18);
      ctx.strokeRect(plat.x + plat.w - 28, plat.y - 18, 14, 18);
    }

    ctx.fillStyle = "#261f38";
    ctx.strokeStyle = "#c99746";
    ctx.lineWidth = 2;
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
    ctx.fillStyle = "rgba(243, 198, 119, 0.22)";
    ctx.fillRect(plat.x, plat.y, plat.w, 4);
  }

  // Sealed trays on sky-docks
  for (const tr of trays) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.fillStyle = "#3a2b1c";
    ctx.strokeStyle = "#f3c677";
    ctx.lineWidth = 2;
    ctx.fillRect(-tr.w / 2, -tr.h / 2, tr.w, tr.h);
    ctx.strokeRect(-tr.w / 2, -tr.h / 2, tr.w, tr.h);
    ctx.fillStyle = "#2ee59d";
    ctx.fillRect(-4, -3, 8, 6);
    // Pressure warning border pulse (<20% or >80%)
  if (state === "playing" && (steam < 20 || steam > 80)) {
    const warnAlpha = 0.18 + 0.16 * Math.sin(elapsed * 9);
    ctx.strokeStyle = `rgba(255, 59, 78, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  ctx.restore();
  }

  for (const v of valves) {
    const glow = 1 + Math.sin(v.pulse) * 0.15;
    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.scale(glow, glow);
    ctx.strokeStyle = "#f3c677";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, v.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-v.r, 0);
    ctx.lineTo(v.r, 0);
    ctx.moveTo(0, -v.r);
    ctx.lineTo(0, v.r);
    ctx.stroke();
    // Pressure warning border pulse (<20% or >80%)
  if (state === "playing" && (steam < 20 || steam > 80)) {
    const warnAlpha = 0.18 + 0.16 * Math.sin(elapsed * 9);
    ctx.strokeStyle = `rgba(255, 59, 78, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  ctx.restore();
  }

  // Harpoons
  for (const h of harpoons) {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.angle);
    ctx.strokeStyle = "#5ce1e6";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.fillStyle = "#f6efe2";
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(6, -5);
    ctx.lineTo(6, 5);
    ctx.closePath();
    ctx.fill();
    // Pressure warning border pulse (<20% or >80%)
  if (state === "playing" && (steam < 20 || steam > 80)) {
    const warnAlpha = 0.18 + 0.16 * Math.sin(elapsed * 9);
    ctx.strokeStyle = `rgba(255, 59, 78, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  ctx.restore();
  }

  // Sky-whales & Clockwork mines
  for (const e of enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.kind === "mine") {
      ctx.fillStyle = "#3a1b28";
      ctx.strokeStyle = "#ff5c6c";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * e.r, Math.sin(a) * e.r);
        ctx.lineTo(Math.cos(a) * (e.r + 6), Math.sin(a) * (e.r + 6));
        ctx.stroke();
      }
    } else {
      // Sky-whale body + tail fin
      ctx.fillStyle = "#264e70";
      ctx.strokeStyle = "#5ce1e6";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, e.r * 1.25, e.r * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(e.r * 1.1, 0);
      ctx.lineTo(e.r * 1.65, -8);
      ctx.lineTo(e.r * 1.65, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f3c677";
      ctx.beginPath();
      ctx.arc(-e.r * 0.45, -3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pressure warning border pulse (<20% or >80%)
  if (state === "playing" && (steam < 20 || steam > 80)) {
    const warnAlpha = 0.18 + 0.16 * Math.sin(elapsed * 9);
    ctx.strokeStyle = `rgba(255, 59, 78, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  ctx.restore();
  }

  // Central Autoclave Machine: Sterilization Chamber, Pressure Gauge & Steam Valves
  if (tether.attached) {
    ctx.save();
    ctx.strokeStyle = "#5ce1e6";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 5]);
    ctx.lineDashOffset = -elapsed * 48;
    ctx.beginPath();
    ctx.moveTo(autoclave.x, autoclave.y);
    ctx.lineTo(player.x, player.y);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(autoclave.x, autoclave.y);

  // Sterilization chamber body
  ctx.fillStyle = "#2b2118";
  ctx.strokeStyle = "#c99746";
  ctx.lineWidth = 3;
  ctx.fillRect(-38, -26, 76, 52);
  ctx.strokeRect(-38, -26, 76, 52);

  // Chamber viewport glow tied to steam pressure + sterilization aura
  if (sterilization.active) {
    const aura = 0.2 + 0.15 * Math.sin(elapsed * 8);
    ctx.fillStyle = `rgba(46, 229, 157, ${aura})`;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();
  }
  const chamberColor = steam < 25 ? "#ff5c6c" : tether.attached ? "#5ce1e6" : "#ffae38";
  ctx.fillStyle = chamberColor;
  ctx.globalAlpha = 0.25 + (steam / 100) * 0.55;
  ctx.fillRect(-20, -14, 40, 28);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = chamberColor;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-20, -14, 40, 28);

  // Sterilization cycle progress bar inside chamber
  if (sterilization.active) {
    const ratio = Math.min(1, sterilization.progress / sterilization.duration);
    const inSafe = steam >= 30 && steam <= 75;
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.fillRect(-18, 6, 36, 6);
    ctx.fillStyle = inSafe ? "#2ee59d" : "#ff3b4e";
    ctx.fillRect(-18, 6, 36 * ratio, 6);
    if (!inSafe) {
      ctx.fillStyle = "#ff3b4e";
      ctx.font = "bold 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HOLD 30-75%", 0, 38);
    }
  }

  // Pressure gauge dial, safe band (30-75%), red warning zones (<20%, >80%) & needle
  ctx.fillStyle = "#121528";
  ctx.strokeStyle = "#f3c677";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -34, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const startA = -Math.PI * 0.8;
  const spanA = Math.PI * 1.6;
  // Red underpressure zone (<20%)
  ctx.strokeStyle = "#ff3b4e";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -34, 11, startA, startA + spanA * 0.2);
  ctx.stroke();
  // Safe pressure band (30%-75%)
  ctx.strokeStyle = "#2ee59d";
  ctx.beginPath();
  ctx.arc(0, -34, 11, startA + spanA * 0.3, startA + spanA * 0.75);
  ctx.stroke();
  // Red overpressure zone (>80%)
  ctx.strokeStyle = "#ff3b4e";
  ctx.beginPath();
  ctx.arc(0, -34, 11, startA + spanA * 0.8, startA + spanA);
  ctx.stroke();

  const needleAngle = startA + (steam / 100) * spanA;
  ctx.strokeStyle = steam < 20 || steam > 80 ? "#ff3b4e" : "#5ce1e6";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(Math.cos(needleAngle) * 10, -34 + Math.sin(needleAngle) * 10);
  ctx.stroke();

  // Left & right visible steam valves
  const valveSpin = scenery.gearAngle * (tether.attached ? 2.2 : 1);
  for (const side of [-46, 46]) {
    ctx.save();
    ctx.translate(side, 0);
    ctx.rotate(valveSpin);
    ctx.strokeStyle = "#f3c677";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.stroke();
    // Pressure warning border pulse (<20% or >80%)
  if (state === "playing" && (steam < 20 || steam > 80)) {
    const warnAlpha = 0.18 + 0.16 * Math.sin(elapsed * 9);
    ctx.strokeStyle = `rgba(255, 59, 78, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  ctx.restore();
  }

  // Pressure warning border pulse (<20% or >80%)
  if (state === "playing" && (steam < 20 || steam > 80)) {
    const warnAlpha = 0.18 + 0.16 * Math.sin(elapsed * 9);
    ctx.strokeStyle = `rgba(255, 59, 78, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  ctx.restore();

  // Trailing shadow hazard (3-second delayed path)
  if (shadowHazard.active) {
    ctx.save();
    ctx.strokeStyle = "rgba(184, 77, 255, 0.25)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < Math.min(pathHistory.length, 24); i += 2) {
      const pt = pathHistory[i];
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();

    ctx.translate(shadowHazard.x, shadowHazard.y);
    ctx.fillStyle = "rgba(25, 10, 38, 0.88)";
    ctx.strokeStyle = "#b84dff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, shadowHazard.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff3b4e";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    // Pressure warning border pulse (<20% or >80%)
  if (state === "playing" && (steam < 20 || steam > 80)) {
    const warnAlpha = 0.18 + 0.16 * Math.sin(elapsed * 9);
    ctx.strokeStyle = `rgba(255, 59, 78, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  ctx.restore();
  }

  // Player (Brass Autoclave Skiff) with smooth bobbing & velocity tilt
  if (player.invuln <= 0 || Math.floor(player.invuln * 12) % 2 === 0) {
    const bob = player.onGround ? Math.sin(elapsed * 5) * 1.5 : 0;
    ctx.save();
    ctx.translate(player.x, player.y + bob);
    ctx.rotate(player.angle + (player.vx / MOVE_SPEED) * 0.08);

    ctx.fillStyle = "#c99746";
    ctx.fillRect(10, -4, 18, 8);

    ctx.fillStyle = "#2a233d";
    ctx.strokeStyle = "#f3c677";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#5ce1e6";
    ctx.beginPath();
    ctx.arc(6, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    if (carryingTray) {
      ctx.fillStyle = "#3a2b1c";
      ctx.strokeStyle = "#2ee59d";
      ctx.lineWidth = 2;
      ctx.fillRect(-10, -26, 20, 10);
      ctx.strokeRect(-10, -26, 20, 10);
    }
    // Pressure warning border pulse (<20% or >80%)
  if (state === "playing" && (steam < 20 || steam > 80)) {
    const warnAlpha = 0.18 + 0.16 * Math.sin(elapsed * 9);
    ctx.strokeStyle = `rgba(255, 59, 78, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  ctx.restore();
  }

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const ft of floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / 0.9);
    ctx.fillStyle = ft.color;
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  // Level 1 guided starter prompt
  if (state === "playing" && selectedLevel === 1) {
    let guide = "GUIDED STAGE: First, press [E] to attach your Winch-Tether";
    if (level1Cleared) guide = "STARTER COMPLETE! Keep sterilizing or try Zone II / III";
    else if (sterilization.active) guide = "STEP 3: Keep Steam in 30-75% ([1] Pressurize / [2] Vent)";
    else if (carryingTray) guide = "STEP 3: Return to the Autoclave Chamber to sterilize";
    else if (tether.attached) guide = "STEP 2: Jump to the dock and collect the Sealed Tray";

    ctx.fillStyle = "rgba(11, 14, 26, 0.78)";
    ctx.fillRect(W / 2 - 230, 10, 460, 26);
    ctx.strokeStyle = "rgba(243, 198, 119, 0.55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(W / 2 - 230, 10, 460, 26);
    ctx.fillStyle = "#f3c677";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(guide, W / 2, 27);
  }

  // Pressure warning border pulse (<20% or >80%)
  if (state === "playing" && (steam < 20 || steam > 80)) {
    const warnAlpha = 0.18 + 0.16 * Math.sin(elapsed * 9);
    ctx.strokeStyle = `rgba(255, 59, 78, ${warnAlpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  ctx.restore();
}

function endGame(reason = "BOILER BREACHED") {
  state = "gameover";
  playSound("fail");
  overlayTitle.textContent = reason;
  overlaySubtitle.innerHTML = `Final Score: <strong>${score}</strong> &middot; Zone: <strong>${ZONES[selectedLevel].name}</strong>`;
  menuView.classList.add("hidden");
  instructionsView.classList.add("hidden");
  endView.classList.remove("hidden");
  nextLevelBtn.classList.add("hidden");
  overlay.classList.remove("hidden");
}

function winLevel() {
  state = "gameover";
  overlayTitle.textContent = "STAGE COMPLETE!";
  overlaySubtitle.innerHTML = `<strong>${ZONES[selectedLevel].name}</strong> cleared! Score: <strong>${score}</strong>`;
  menuView.classList.add("hidden");
  instructionsView.classList.add("hidden");
  endView.classList.remove("hidden");
  if (selectedLevel < 3) nextLevelBtn.classList.remove("hidden");
  else nextLevelBtn.classList.add("hidden");
  overlay.classList.remove("hidden");
}

function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

levelBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    levelBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedLevel = Number(btn.dataset.level);
  });
});

instructionsBtn.addEventListener("click", () => {
  menuView.classList.add("hidden");
  instructionsView.classList.remove("hidden");
});

backBtn.addEventListener("click", () => {
  instructionsView.classList.add("hidden");
  menuView.classList.remove("hidden");
});

startBtn.addEventListener("click", () => {
  if (state === "menu" || state === "gameover") {
    resetGame();
  }
  state = "playing";
  overlay.classList.add("hidden");
});

restartBtn.addEventListener("click", () => {
  resetGame();
  state = "playing";
  overlay.classList.add("hidden");
});

nextLevelBtn.addEventListener("click", () => {
  if (selectedLevel < 3) selectedLevel += 1;
  levelBtns.forEach((b) => b.classList.toggle("active", Number(b.dataset.level) === selectedLevel));
  resetGame();
  state = "playing";
  overlay.classList.add("hidden");
});

menuBtn.addEventListener("click", () => {
  state = "menu";
  overlayTitle.textContent = "HARPOON AUTOCLAVE";
  overlaySubtitle.textContent =
    "Pilot your brass autoclave skiff through the cloud-seas, harpoon rogue sky-whales, and keep your boiler pressurized.";
  startBtn.textContent = "START GAME";
  endView.classList.add("hidden");
  instructionsView.classList.add("hidden");
  menuView.classList.remove("hidden");
  overlay.classList.remove("hidden");
});

window.addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (e.code === "Space") {
    e.preventDefault();
    fireHarpoon();
  }
  if (e.code === "Digit1") triggerValve(-46);
  if (e.code === "Digit2") triggerValve(46);
  if (e.code === "KeyE" && state === "playing") {
    tether.attached = !tether.attached;
    if (tether.attached) {
      tether.length = Math.min(tether.maxLength, Math.max(90, Math.hypot(player.x - autoclave.x, player.y - autoclave.y)));
      playSound("tetherAttach");
      spawnParticles(player.x, player.y, "#5ce1e6", 8);
    } else {
      playSound("tetherRelease");
      spawnParticles(player.x, player.y, "#f3c677", 6);
    }
  }
  if (e.code === "KeyP" && (state === "playing" || state === "paused")) {
    if (state === "playing") {
      state = "paused";
      overlayTitle.textContent = "PAUSED";
      overlaySubtitle.textContent = "Autoclave pressure held. Click Start Game to resume.";
      startBtn.textContent = "RESUME";
      menuView.classList.remove("hidden");
      instructionsView.classList.add("hidden");
      overlay.classList.remove("hidden");
    } else {
      state = "playing";
      overlay.classList.add("hidden");
    }
  }
});

window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * W;
  mouse.y = ((e.clientY - rect.top) / rect.height) * H;
});

canvas.addEventListener("mousedown", () => {
  if (state === "playing") {
    if (Math.hypot(mouse.x - (autoclave.x - 46), mouse.y - autoclave.y) < 18) {
      triggerValve(-46);
      return;
    }
    if (Math.hypot(mouse.x - (autoclave.x + 46), mouse.y - autoclave.y) < 18) {
      triggerValve(46);
      return;
    }
  }
  fireHarpoon();
});

syncHud();
requestAnimationFrame(loop);
