// Règles de PRISME, sans Phaser : utilisées par le jeu et par tools/simulate.js.
// Le joueur oriente un miroir ; le rayon rebondit sur les murs, traverse les cibles, s'arrête sur les barres.
// Une cible touchée en continu CHARGE secondes est détruite : 10 × 2^(rebonds avant de la toucher).

export function makeRng(seed) { // petit générateur reproductible (mulberry32)
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));

export function createGame(rng, cfg) {
  return {
    cfg, rng, t: 0, score: 0, lives: cfg.LIVES, over: false,
    aim: 90, nextId: 1, spawnIn: 0.4, blockIn: cfg.BLOCK_FROM,
    targets: [], blocks: [], beam: [], destroyed: 0, best: 0, // best = plus gros rebond réussi
  };
}

/** Rayon depuis le miroir pour un angle donné. Renvoie les segments et les cibles traversées (avec n° de rebond). */
export function castBeam(g, angleDeg) {
  const { cfg } = g;
  let x = cfg.MIRROR_X, y = cfg.MIRROR_Y;
  const a = (angleDeg * Math.PI) / 180;
  let dx = Math.cos(a), dy = -Math.sin(a);
  let left = cfg.BEAM_LEN;
  const segs = [], hits = new Map();
  for (let b = 0; b <= cfg.MAX_BOUNCE && left > 0; b++) {
    // distance jusqu'au mur
    let tw = Infinity, nx = 0, ny = 0;
    if (dx > 1e-9) { const t = (cfg.W - x) / dx; if (t < tw) { tw = t; nx = -1; ny = 0; } }
    if (dx < -1e-9) { const t = -x / dx; if (t < tw) { tw = t; nx = 1; ny = 0; } }
    if (dy < -1e-9) { const t = -y / dy; if (t < tw) { tw = t; nx = 0; ny = 1; } }
    if (dy > 1e-9) { const t = (cfg.H - y) / dy; if (t < tw) { tw = t; nx = 0; ny = -1; } }
    // distance jusqu'à une barre (elle absorbe le rayon)
    let tb = Infinity;
    for (const k of g.blocks) { const t = rayRect(x, y, dx, dy, k); if (t < tb) tb = t; }
    const end = Math.min(tw, tb, left);
    for (const tg of g.targets) {
      if (hits.has(tg.id)) continue;
      const t = rayCircle(x, y, dx, dy, tg.x, tg.y, cfg.TARGET_R);
      if (t <= end) hits.set(tg.id, b);
    }
    segs.push({ x1: x, y1: y, x2: x + dx * end, y2: y + dy * end, b });
    left -= end;
    if (end === tb || left <= 0) break;
    x += dx * end; y += dy * end;
    if (nx) dx = -dx; else dy = -dy;
  }
  return { segs, hits };
}

function rayCircle(x, y, dx, dy, cx, cy, r) {
  const fx = cx - x, fy = cy - y;
  const t = fx * dx + fy * dy;            // point le plus proche sur la droite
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

/** Avance le jeu de dt secondes. `want` = angle visé par le joueur. Renvoie la liste des événements. */
export function step(g, dt, want) {
  if (g.over) return [];
  const { cfg, rng } = g;
  const ev = [];
  g.t += dt;
  const k = g.t / cfg.RAMP;

  // miroir : tourne vers l'angle voulu, vitesse limitée
  const w = Math.min(cfg.AIM_MAX, Math.max(cfg.AIM_MIN, want));
  const maxD = cfg.TURN * dt;
  g.aim += Math.max(-maxD, Math.min(maxD, w - g.aim));

  // apparitions
  g.spawnIn -= dt;
  if (g.spawnIn <= 0) {
    g.spawnIn += lerp(cfg.SPAWN_START, cfg.SPAWN_END, k);
    const r = cfg.TARGET_R;
    g.targets.push({ id: g.nextId++, x: r + rng() * (cfg.W - 2 * r), y: -r, vy: lerp(cfg.SPEED_START, cfg.SPEED_END, k) * (0.85 + 0.3 * rng()), vx: (rng() * 2 - 1) * cfg.DRIFT, charge: 0 });
  }
  g.blockIn -= dt;
  if (g.blockIn <= 0) {
    g.blockIn += cfg.BLOCK_EVERY;
    g.blocks.push({ x: rng() * (cfg.W - cfg.BLOCK_W), y: -cfg.BLOCK_H, w: cfg.BLOCK_W, h: cfg.BLOCK_H, vy: lerp(cfg.SPEED_START, cfg.SPEED_END, k) * 0.8 });
  }

  // déplacements
  for (const tg of g.targets) {
    tg.y += tg.vy * dt; tg.x += tg.vx * dt;
    if (tg.x < cfg.TARGET_R || tg.x > cfg.W - cfg.TARGET_R) { tg.vx = -tg.vx; tg.x = Math.min(cfg.W - cfg.TARGET_R, Math.max(cfg.TARGET_R, tg.x)); }
  }
  for (const b of g.blocks) b.y += b.vy * dt;
  g.blocks = g.blocks.filter((b) => b.y < cfg.ESCAPE_Y);

  // rayon : charge les cibles traversées, décharge les autres
  const beam = castBeam(g, g.aim);
  g.beam = beam.segs;
  const keep = [];
  let killed = [];
  for (const tg of g.targets) {
    const b = beam.hits.get(tg.id);
    if (b !== undefined) { tg.charge += dt; tg.bounce = b; } else tg.charge = Math.max(0, tg.charge - dt * 2);
    if (tg.charge >= cfg.CHARGE) {
      const pts = cfg.BASE_POINTS * 2 ** b;
      killed.push({ type: 'kill', id: tg.id, x: tg.x, y: tg.y, bounce: b, points: pts });
    } else if (tg.y > cfg.ESCAPE_Y) {
      g.lives -= 1;
      ev.push({ type: 'escape', id: tg.id, x: tg.x, y: tg.y });
    } else keep.push(tg);
  }
  // plusieurs cibles dans le même instant = enfilade : chaque cible en plus double encore le total
  if (killed.length) {
    const sum = killed.reduce((s, e) => s + e.points, 0) * 2 ** (killed.length - 1);
    g.score += sum;
    g.destroyed += killed.length;
    g.best = Math.max(g.best, ...killed.map((e) => e.bounce));
    ev.push(...killed, { type: 'volley', count: killed.length, points: sum });
  }
  g.targets = keep;
  if (g.lives <= 0) { g.over = true; ev.push({ type: 'over' }); }
  return ev;
}
