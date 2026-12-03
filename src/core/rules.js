// Règles de PRISME, sans Phaser : utilisées par le jeu et par tools/simulate.js.
// Le joueur oriente un miroir ; le rayon rebondit sur les murs, traverse les cibles, s'arrête sur les barres.
// Une cible touchée en continu CHARGE secondes est détruite : 10 × 2^puissance × série,
// où puissance = nombre de rebonds avant de la toucher (+1 si le rayon a rebondi sur le mur brillant).
// Tout le hasard passe par g.rng : la Partie du jour rejoue exactement les mêmes cibles.

export function makeRng(seed) { // petit générateur reproductible (mulberry32)
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Graine de la Partie du jour : AAAAMMJJ en heure locale. */
export function dailySeed(d = new Date()) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }

const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
export const WALLS = ['left', 'right', 'top'];

export function createGame(rng, cfg) {
  return {
    cfg, rng, t: 0, score: 0, lives: cfg.LIVES, over: false,
    aim: 90, nextId: 1, spawnIn: 0.4, blockIn: cfg.BLOCK_FROM,
    targets: [], blocks: [], beam: [], destroyed: 0, best: 0, // best = plus forte puissance réussie
    mult: 1, lastKill: -99, bestMult: 1,                        // série
    hot: null, hotUntil: 0, hotIn: cfg.HOT_FROM,                // mur brillant
    goldAt: -99, prismIn: cfg.PRISM_FROM, fanUntil: 0,          // cible dorée, cristal-prisme
    waveIn: cfg.WAVE_FROM, gold: 0, waves: 0,
  };
}

/** Rayon(s) depuis le miroir. Renvoie les segments et les cibles traversées (id → puissance la plus forte). */
export function castBeam(g, angleDeg) {
  const fan = g.t < g.fanUntil;
  const angles = fan ? [angleDeg - g.cfg.FAN_SPREAD, angleDeg, angleDeg + g.cfg.FAN_SPREAD] : [angleDeg];
  const segs = [], hits = new Map();
  angles.forEach((a, ray) => castOne(g, a, ray, segs, hits));
  return { segs, hits };
}

function castOne(g, angleDeg, ray, segs, hits) {
  const { cfg } = g;
  let x = cfg.MIRROR_X, y = cfg.MIRROR_Y;
  const a = (angleDeg * Math.PI) / 180;
  let dx = Math.cos(a), dy = -Math.sin(a);
  let left = cfg.BEAM_LEN, p = 0, hotUsed = false;
  for (let b = 0; b <= cfg.MAX_BOUNCE && left > 0; b++) {
    let tw = Infinity, wall = null;
    if (dx > 1e-9) { const t = (cfg.W - x) / dx; if (t < tw) { tw = t; wall = 'right'; } }
    if (dx < -1e-9) { const t = -x / dx; if (t < tw) { tw = t; wall = 'left'; } }
    if (dy < -1e-9) { const t = -y / dy; if (t < tw) { tw = t; wall = 'top'; } }
    if (dy > 1e-9) { const t = (cfg.H - y) / dy; if (t < tw) { tw = t; wall = 'bottom'; } }
    let tb = Infinity;
    for (const k of g.blocks) { const t = rayRect(x, y, dx, dy, k); if (t < tb) tb = t; }
    const end = Math.min(tw, tb, left);
    for (const tg of g.targets) {
      const t = rayCircle(x, y, dx, dy, tg.x, tg.y, cfg.TARGET_R);
      if (t <= end && !(hits.get(tg.id) >= p)) hits.set(tg.id, p);
    }
    segs.push({ x1: x, y1: y, x2: x + dx * end, y2: y + dy * end, b, p, ray });
    left -= end;
    if (end === tb || left <= 0) break;
    x += dx * end; y += dy * end;
    if (wall === 'left' || wall === 'right') dx = -dx; else dy = -dy;
    p += 1;
    if (wall === g.hot && g.t < g.hotUntil && !hotUsed) { p += 1; hotUsed = true; }
  }
}

function rayCircle(x, y, dx, dy, cx, cy, r) {
  const fx = cx - x, fy = cy - y;
  const t = fx * dx + fy * dy;
  if (t < 0) return (fx * fx + fy * fy <= r * r) ? 0 : Infinity;
  const d2 = fx * fx + fy * fy - t * t;
  return d2 <= r * r ? Math.max(0, t - Math.sqrt(r * r - d2)) : Infinity;
}

function rayRect(x, y, dx, dy, k) {
  let t0 = 0, t1 = Infinity;
  for (const [p, d, lo, hi] of [[x, dx, k.x, k.x + k.w], [y, dy, k.y, k.y + k.h]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return Infinity; continue; }
    let a = (lo - p) / d, b = (hi - p) / d;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return Infinity;
  }
  return t0;
}

function spawnTarget(g, k, kind, x, slow = 1) {
  const { cfg, rng } = g, r = cfg.TARGET_R;
  const vy = lerp(cfg.SPEED_START, cfg.SPEED_END, k) * (0.85 + 0.3 * rng()) * slow * (kind === 'gold' ? cfg.GOLD_SLOW : 1);
  g.targets.push({ id: g.nextId++, kind, x: x ?? r + rng() * (cfg.W - 2 * r), y: -r, vy, vx: slow < 1 ? 0 : (rng() * 2 - 1) * cfg.DRIFT, charge: 0, p: 0 });
}

/** Avance le jeu de dt secondes. `want` = angle visé par le joueur. Renvoie la liste des événements. */
export function step(g, dt, want) {
  if (g.over) return [];
  const { cfg, rng } = g;
  const ev = [];
  g.t += dt;
  const k = g.t / cfg.RAMP;

  const w = Math.min(cfg.AIM_MAX, Math.max(cfg.AIM_MIN, want));
  const maxD = cfg.TURN * dt;
  g.aim += Math.max(-maxD, Math.min(maxD, w - g.aim));

  // apparitions
  g.spawnIn -= dt;
  if (g.spawnIn <= 0) {
    g.spawnIn += lerp(cfg.SPAWN_START, cfg.SPAWN_END, k);
    const gold = g.t - g.goldAt > cfg.GOLD_GAP && rng() < cfg.GOLD_CHANCE;
    if (gold) g.goldAt = g.t;
    spawnTarget(g, k, gold ? 'gold' : 'glass');
  }
  g.prismIn -= dt;
  if (g.prismIn <= 0) { g.prismIn += cfg.PRISM_EVERY; spawnTarget(g, k, 'prism'); }
  g.waveIn -= dt;
  if (g.waveIn <= 0) {
    g.waveIn += cfg.WAVE_EVERY;
    const span = (cfg.WAVE_N - 1) * cfg.WAVE_GAP, x0 = cfg.TARGET_R + rng() * (cfg.W - 2 * cfg.TARGET_R - span);
    for (let i = 0; i < cfg.WAVE_N; i++) spawnTarget(g, k, 'glass', x0 + i * cfg.WAVE_GAP, cfg.WAVE_SLOW);
    g.waves++;
    ev.push({ type: 'wave' });
  }
  g.blockIn -= dt;
  if (g.blockIn <= 0) {
    g.blockIn += cfg.BLOCK_EVERY;
    g.blocks.push({ x: rng() * (cfg.W - cfg.BLOCK_W), y: -cfg.BLOCK_H, w: cfg.BLOCK_W, h: cfg.BLOCK_H, vy: lerp(cfg.SPEED_START, cfg.SPEED_END, k) * 0.8 });
  }
  g.hotIn -= dt;
  if (g.hotIn <= 0) {
    g.hotIn += cfg.HOT_EVERY;
    g.hot = WALLS[Math.floor(rng() * WALLS.length)];
    g.hotUntil = g.t + cfg.HOT_FOR;
    ev.push({ type: 'hot', wall: g.hot });
  }

  // déplacements
  for (const tg of g.targets) {
    tg.y += tg.vy * dt; tg.x += tg.vx * dt;
    if (tg.x < cfg.TARGET_R || tg.x > cfg.W - cfg.TARGET_R) { tg.vx = -tg.vx; tg.x = Math.min(cfg.W - cfg.TARGET_R, Math.max(cfg.TARGET_R, tg.x)); }
  }
  for (const b of g.blocks) b.y += b.vy * dt;
  g.blocks = g.blocks.filter((b) => b.y < cfg.ESCAPE_Y);

  // série : trop longtemps sans destruction → retour à ×1
  if (g.mult > 1 && g.t - g.lastKill > cfg.STREAK_GAP) { g.mult = 1; ev.push({ type: 'streak', mult: 1 }); }

  // rayon : charge les cibles traversées, décharge les autres
  const beam = castBeam(g, g.aim);
  g.beam = beam.segs;
  const keep = [], killed = [];
  for (const tg of g.targets) {
    const p = beam.hits.get(tg.id);
    if (p !== undefined) { tg.charge += dt; tg.p = p; } else tg.charge = Math.max(0, tg.charge - dt * 2);
    if (tg.charge >= cfg.CHARGE) killed.push(tg);
    else if (tg.y > cfg.ESCAPE_Y) {
      g.lives -= 1;
      g.mult = Math.max(1, Math.floor(g.mult / 2));
      ev.push({ type: 'escape', id: tg.id, x: tg.x, y: tg.y, mult: g.mult });
    } else keep.push(tg);
  }
  g.targets = keep;
  if (killed.length) {
    let sum = 0;
    for (const tg of killed) {
      const pts = cfg.BASE_POINTS * 2 ** tg.p * g.mult;
      sum += pts;
      ev.push({ type: 'kill', id: tg.id, kind: tg.kind, x: tg.x, y: tg.y, bounce: tg.p, points: pts, mult: g.mult });
      if (tg.kind === 'gold' && tg.p >= cfg.GOLD_MIN_BOUNCE && g.lives < cfg.LIVES_MAX) { g.lives++; g.gold++; ev.push({ type: 'life', x: tg.x, y: tg.y }); }
      if (tg.kind === 'prism') { g.fanUntil = g.t + cfg.FAN_FOR; ev.push({ type: 'fan', x: tg.x, y: tg.y }); }
      // la série monte seulement avec des rebonds ; un tir tout droit la casse
      g.mult = tg.p >= 1 ? Math.min(cfg.STREAK_MAX, g.mult + 1) : 1;
    }
    g.lastKill = g.t;
    g.bestMult = Math.max(g.bestMult, g.mult);
    const total = sum * 2 ** (killed.length - 1); // enfilade : chaque cible en plus double le total
    g.score += total;
    g.destroyed += killed.length;
    g.best = Math.max(g.best, ...killed.map((t) => t.p));
    ev.push({ type: 'volley', count: killed.length, points: total }, { type: 'streak', mult: g.mult });
  }
  if (g.lives <= 0) { g.over = true; ev.push({ type: 'over' }); }
  return ev;
}
