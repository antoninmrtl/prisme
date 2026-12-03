// Tracé du rayon (géométrie pure). Le rayon part du miroir, rebondit sur les murs, traverse les gemmes,
// s'arrête sur les barres. Renvoie les segments et les gemmes traversées (id → puissance la plus forte).
// Puissance = nombre de rebonds avant la gemme, +1 si le rayon a rebondi sur le mur doré.

export function castBeam(g, angleDeg) {
  const segs = [], hits = new Map();
  if (g.t < g.offUntil) return { segs, hits }; // rayon éteint (surchauffe, gemme fumée)
  const fan = g.t < g.fanUntil;
  const angles = fan ? [angleDeg - g.cfg.FAN_SPREAD, angleDeg, angleDeg + g.cfg.FAN_SPREAD] : [angleDeg];
  angles.forEach((a, ray) => castOne(g, a, ray, segs, hits));
  return { segs, hits };
}

function castOne(g, angleDeg, ray, segs, hits) {
  const { cfg } = g;
  let x = cfg.MIRROR_X, y = cfg.MIRROR_Y;
  const a = (angleDeg * Math.PI) / 180;
  let dx = Math.cos(a), dy = -Math.sin(a);
  let left = cfg.BEAM_LEN, p = 0, hotUsed = false;
  const wide = g.t < g.bonus.wide ? cfg.WIDE_EXTRA : 0;
  const maxBounce = g.mods.maxBounce + (g.t < g.bonus.bounce ? cfg.BONUS_BOUNCE : 0);
  for (let b = 0; b <= maxBounce && left > 0; b++) {
    let tw = Infinity, wall = null;
    if (dx > 1e-9) { const t = (cfg.W - x) / dx; if (t < tw) { tw = t; wall = 'right'; } }
    if (dx < -1e-9) { const t = -x / dx; if (t < tw) { tw = t; wall = 'left'; } }
    if (dy < -1e-9) { const t = -y / dy; if (t < tw) { tw = t; wall = 'top'; } }
    if (dy > 1e-9) { const t = (cfg.H - y) / dy; if (t < tw) { tw = t; wall = 'bottom'; } }
    let tb = Infinity;
    for (const k of g.blocks) { const t = rayRect(x, y, dx, dy, k); if (t < tb) tb = t; }
    const end = Math.min(tw, tb, left);
    for (const tg of g.targets) {
      const t = rayCircle(x, y, dx, dy, tg.x, tg.y, tg.r + wide);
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
