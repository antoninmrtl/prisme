// Règles de PRISME, sans Phaser : utilisées par le jeu et par tools/simulate.js.
// Une gemme tenue dans le rayon assez longtemps se brise : 10 × 2^puissance × série × valeur de la gemme.
// Tout le hasard passe par g.rng : la Partie du jour rejoue exactement les mêmes gemmes.
import { castBeam } from './beam.js';
import { GEMS, BONUSES, pickKind } from './gems.js';
import { offerUpgrades } from './upgrades.js';

export { castBeam };

export function makeRng(seed) { // petit générateur reproductible (mulberry32)
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Graine de la Partie du jour : AAAAMMJJ en heure locale. */
export function dailySeed(d = new Date()) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }

const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
export const WALLS = ['left', 'right', 'top'];

export function createGame(rng, cfg) {
  // deux hasards : `rng` pour les apparitions (identiques pour tous en Partie du jour),
  // `luck` pour les bonus et les cartes (ils dépendent de ce que fait le joueur)
  const luck = makeRng(Math.floor(rng() * 4294967296));
  return {
    cfg, rng, luck, t: 0, score: 0, lives: cfg.LIVES, over: false,
    aim: 90, nextId: 1, spawnIn: 0.4, blockIn: cfg.BLOCK_FROM,
    targets: [], blocks: [], beam: [], destroyed: 0, best: 0,
    mult: 1, lastKill: -99, bestMult: 1,
    hot: null, hotUntil: 0, hotIn: cfg.HOT_FROM,
    goldAt: -99, prismIn: cfg.PRISM_FROM, fanUntil: 0, waveIn: cfg.WAVE_FROM,
    heat: 0, still: 0, lo: 90, hi: 90, offUntil: 0, overheats: 0, smokes: 0,
    bonus: { wide: 0, slow: 0, bounce: 0, frost: 0 },
    mods: { charge: 1, maxBounce: cfg.MAX_BOUNCE, streakMax: cfg.STREAK_MAX, streakGap: cfg.STREAK_GAP, bonusTime: 1, heat: 1, hotFor: 1 },
    taken: {}, choice: null, upgradeIn: cfg.UPGRADE_FROM,
  };
}

function spawn(g, kind, { x, y, vx, vy, slow = 1 } = {}) {
  const { cfg, rng } = g, gm = GEMS[kind], r = gm.r;
  const k = g.t / cfg.RAMP;
  g.targets.push({
    id: g.nextId++, kind, r, charge: 0, p: 0, age: 0,
    x: x ?? r + rng() * (cfg.W - 2 * r), y: y ?? -r,
    vy: vy ?? lerp(cfg.SPEED_START, cfg.SPEED_END, k) * (0.85 + 0.3 * rng()) * slow * (kind === 'gold' ? cfg.GOLD_SLOW : 1),
    vx: vx ?? (slow < 1 ? 0 : (rng() * 2 - 1) * cfg.DRIFT),
  });
}

/** Avance le jeu de dt secondes. `want` = angle visé par le joueur. Renvoie la liste des événements. */
export function step(g, dt, want) {
  if (g.over || g.choice) return [];
  const { cfg, rng } = g;
  const ev = [];
  g.t += dt;
  const k = g.t / cfg.RAMP;

  // miroir : tourne vers l'angle voulu, vitesse limitée
  const w = Math.min(cfg.AIM_MAX, Math.max(cfg.AIM_MIN, want));
  const maxD = cfg.TURN * dt;
  g.aim += Math.max(-maxD, Math.min(maxD, w - g.aim));

  // surchauffe : miroir immobile → il chauffe, puis le rayon s'éteint
  g.lo = Math.min(g.aim, g.lo + cfg.HEAT_SHRINK * dt);
  g.hi = Math.max(g.aim, g.hi - cfg.HEAT_SHRINK * dt);
  if (g.hi - g.lo < cfg.HEAT_DEG && g.t > cfg.HEAT_FROM) g.still += dt; else g.still = Math.max(0, g.still - 2 * dt);
  const frozen = g.t < g.bonus.frost || g.t < g.offUntil;
  if (!frozen && g.still > cfg.HEAT_START) g.heat += (dt / cfg.HEAT_TIME) * g.mods.heat;
  else g.heat = Math.max(0, g.heat - cfg.HEAT_COOL * dt);
  if (g.heat >= 1) {
    g.heat = 0; g.still = 0; g.offUntil = g.t + cfg.OVERHEAT_OFF; g.overheats++;
    ev.push({ type: 'overheat' });
  }

  // apparitions
  g.spawnIn -= dt;
  if (g.spawnIn <= 0) {
    g.spawnIn += lerp(cfg.SPAWN_START, cfg.SPAWN_END, k);
    const gold = g.t - g.goldAt > cfg.GOLD_GAP && rng() < cfg.GOLD_CHANCE;
    if (gold) g.goldAt = g.t;
    spawn(g, gold ? 'gold' : pickKind(g.t, rng));
  }
  g.prismIn -= dt;
  if (g.prismIn <= 0) { g.prismIn += cfg.PRISM_EVERY; spawn(g, 'prism'); }
  g.waveIn -= dt;
  if (g.waveIn <= 0) {
    g.waveIn += cfg.WAVE_EVERY;
    const span = (cfg.WAVE_N - 1) * cfg.WAVE_GAP, x0 = 30 + rng() * (cfg.W - 60 - span);
    for (let i = 0; i < cfg.WAVE_N; i++) spawn(g, 'glass', { x: x0 + i * cfg.WAVE_GAP, slow: cfg.WAVE_SLOW });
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
    g.hotUntil = g.t + cfg.HOT_FOR * g.mods.hotFor;
    ev.push({ type: 'hot', wall: g.hot });
  }

  // déplacements (le bonus Ralenti divise la vitesse)
  const sp = g.t < g.bonus.slow ? cfg.SLOW : 1;
  for (const tg of g.targets) {
    tg.age += dt;
    tg.y += tg.vy * dt * sp; tg.x += tg.vx * dt * sp;
    if (tg.x < tg.r || tg.x > cfg.W - tg.r) { tg.vx = -tg.vx; tg.x = Math.min(cfg.W - tg.r, Math.max(tg.r, tg.x)); }
  }
  for (const b of g.blocks) b.y += b.vy * dt * sp;
  g.blocks = g.blocks.filter((b) => b.y < cfg.ESCAPE_Y);

  if (g.mult > 1 && g.t - g.lastKill > g.mods.streakGap) { g.mult = 1; ev.push({ type: 'streak', mult: 1 }); }

  // rayon : charge les gemmes traversées, décharge les autres
  const beam = castBeam(g, g.aim);
  g.beam = beam.segs;
  const keep = [], killed = [];
  for (const tg of g.targets) {
    const p = beam.hits.get(tg.id), gm = GEMS[tg.kind];
    if (p !== undefined) { tg.charge += dt; tg.p = p; } else tg.charge = Math.max(0, tg.charge - dt * 2);
    tg.need = cfg.CHARGE * gm.charge * g.mods.charge;
    if (tg.charge >= tg.need) killed.push(tg);
    else if (tg.y > cfg.ESCAPE_Y) {
      if (gm.hurts) {
        g.lives -= 1;
        g.mult = Math.max(1, Math.floor(g.mult / 2));
        ev.push({ type: 'escape', id: tg.id, x: tg.x, y: tg.y, mult: g.mult });
      } else ev.push({ type: 'pass', kind: tg.kind });
    } else keep.push(tg);
  }
  g.targets = keep;
  let sum = 0, n = 0;
  for (const tg of killed) {
    const gm = GEMS[tg.kind];
    if (tg.kind === 'smoke') { // malus : le rayon s'éteint, la série est perdue
      g.offUntil = g.t + cfg.SMOKE_OFF; g.mult = 1; g.smokes++;
      ev.push({ type: 'smoke', x: tg.x, y: tg.y });
      continue;
    }
    const pts = cfg.BASE_POINTS * 2 ** tg.p * g.mult * gm.points;
    sum += pts; n++;
    ev.push({ type: 'kill', id: tg.id, kind: tg.kind, x: tg.x, y: tg.y, bounce: tg.p, points: pts, mult: g.mult });
    if (tg.kind === 'gold' && tg.p >= cfg.GOLD_MIN_BOUNCE && g.lives < cfg.LIVES_MAX) { g.lives++; ev.push({ type: 'life', x: tg.x, y: tg.y }); }
    if (tg.kind === 'prism') { g.fanUntil = g.t + cfg.FAN_FOR; ev.push({ type: 'fan', x: tg.x, y: tg.y }); }
    if (tg.kind === 'split') for (const s of [-1, 1]) spawn(g, 'shard', { x: tg.x + s * 14, y: tg.y, vx: s * cfg.SHARD_SPEED, vy: cfg.SHARD_SPEED * 0.8 });
    if (tg.kind === 'bonus') {
      const keys = Object.keys(BONUSES), key = keys[Math.floor(g.luck() * keys.length)];
      g.bonus[key] = g.t + BONUSES[key].time * g.mods.bonusTime;
      ev.push({ type: 'bonus', key, x: tg.x, y: tg.y });
    }
    g.mult = tg.p >= 1 ? Math.min(g.mods.streakMax, g.mult + 1) : 1;
    g.lastKill = g.t;
  }
  if (n) {
    g.bestMult = Math.max(g.bestMult, g.mult);
    const total = sum * Math.min(cfg.VOLLEY_MAX, 2 ** (n - 1)); // enfilade : chaque gemme en plus double le total (×8 max)
    g.score += total;
    g.destroyed += n;
    g.best = Math.max(g.best, ...killed.filter((t) => t.kind !== 'smoke').map((t) => t.p));
    ev.push({ type: 'volley', count: n, points: total }, { type: 'streak', mult: g.mult });
  }
  if (g.lives <= 0) { g.over = true; g.mult = 1; ev.push({ type: 'over' }); return ev; }

  // amélioration : le jeu s'arrête et propose 2 cartes
  g.upgradeIn -= dt;
  if (g.upgradeIn <= 0) {
    g.upgradeIn += cfg.UPGRADE_EVERY;
    const options = offerUpgrades(g);
    if (options.length) { g.choice = options; ev.push({ type: 'choice', options }); }
  }
  return ev;
}
