// Dessin du vitrail (voir DA.md) : aplats, plomb, rayon en ruban de verre. Aucune image, que des Graphics.
import { toScreen } from './layout.js';

export const FONT = '"Barlow Semi Condensed", system-ui, sans-serif';
export const INK = { plaster: 0xd9dfe7, glass: 0xeef2f6, lead: 0x2b303b, leadCss: '#2b303b', soft: 0x8a93a3, softCss: '#5d6574',
  blue: 0xbfe0ee, gold: 0xf2b705, goldCss: '#b98a00', amethyst: 0x8e5be8, danger: 0xd9304f, dangerCss: '#c0283f' };
export const SPECTRUM = [0xf7c948, 0xff8a3d, 0xf2385a, 0xb23ad6, 0x3d5afe, 0x00a99d];
export const spectrumCss = (p) => `#${SPECTRUM[Math.min(5, p)].toString(16).padStart(6, '0')}`;
// version plus sombre pour les textes (le jaune et l'orange se lisent mal sur la vitre claire)
const TEXT_SPECTRUM = ['#a67c00', '#d0621a', '#d42346', '#9a26bd', '#2f48d6', '#008a80'];
export const spectrumText = (p) => TEXT_SPECTRUM[Math.min(5, p)];

/** Vitre, cadre de plomb, ligne d'évasion. `hot` = mur brillant ou null. */
export function drawField(g, L, cfg, hot, now, danger) {
  const u = L.u;
  g.clear();
  drawSides(g, L);
  g.fillStyle(INK.glass, 1).fillRect(L.fx, L.fy, L.fw, L.fh);
  for (let i = 0; i < 2; i++) {
    const w = L.fw * 0.22, x = L.fx + ((now / (90 + 40 * i) + i * 0.5 * L.fw) % (L.fw + L.fh)) - L.fh * 0.6;
    const pts = [{ x, y: L.fy + L.fh }, { x: x + w, y: L.fy + L.fh }, { x: x + w + L.fh * 0.6, y: L.fy }, { x: x + L.fh * 0.6, y: L.fy }]
      .map((q) => ({ x: Math.min(L.fx + L.fw, Math.max(L.fx, q.x)), y: q.y }));
    g.fillStyle(0xffffff, 0.55).fillPoints(pts, true);
  }
  // fines baguettes de plomb décoratives (le vitrail), très claires
  g.lineStyle(1 * u, 0xd3dae3, 1);
  for (let i = 1; i < 4; i++) g.lineBetween(L.fx + (L.fw * i) / 4, L.fy, L.fx + (L.fw * i) / 4, L.fy + L.fh);
  for (let i = 1; i < 6; i++) g.lineBetween(L.fx, L.fy + (L.fh * i) / 6, L.fx + L.fw, L.fy + (L.fh * i) / 6);
  // mur brillant : bande d'or hachurée
  if (hot) {
    const a = 0.75 + 0.25 * Math.sin(now / 120), t = 9 * u;
    const r = hot === 'left' ? [L.fx, L.fy, t, L.fh] : hot === 'right' ? [L.fx + L.fw - t, L.fy, t, L.fh] : [L.fx, L.fy, L.fw, t];
    g.fillStyle(INK.gold, a).fillRect(...r);
    g.lineStyle(2 * u, INK.lead, 0.35);
    const vertical = hot !== 'top';
    const len = vertical ? L.fh : L.fw;
    for (let s = (now / 40) % (14 * u); s < len; s += 14 * u) {
      if (vertical) g.lineBetween(r[0], L.fy + s, r[0] + t, L.fy + s + t);
      else g.lineBetween(L.fx + s, r[1], L.fx + s + t, r[1] + t);
    }
  }
  g.lineStyle(4 * u, INK.lead, 1).strokeRect(L.fx, L.fy, L.fw, L.fh);
  const y = toScreen(L, 0, cfg.ESCAPE_Y).y;
  g.fillStyle(INK.danger, danger > 0 ? 0.25 + 0.5 * danger : 0.06).fillRect(L.fx, y, L.fw, L.fy + L.fh - y);
  for (let x = L.fx + 6 * u; x < L.fx + L.fw - 6 * u; x += 14 * u) g.fillStyle(INK.danger, 0.8).fillRect(x, y - u, 7 * u, 2 * u);
}

/** En 16:9, les côtés vides deviennent un vitrail décoratif : carreaux pâles du spectre sertis de plomb. */
function drawSides(g, L) {
  const u = L.u, side = L.fx - 12 * u;
  if (side < 40 * u) return;
  const cell = 64 * u, y0 = L.hudY, y1 = L.fy + L.fh;
  for (const [x0, x1] of [[L.fx - 12 * u - side, L.fx - 12 * u], [L.fx + L.fw + 12 * u, L.fx + L.fw + 12 * u + side]]) {
    let k = 0;
    for (let y = y0; y < y1; y += cell) for (let x = x0; x < x1; x += cell, k++) {
      const w = Math.min(cell, x1 - x), h = Math.min(cell, y1 - y);
      g.fillStyle(SPECTRUM[(k * 7 + Math.floor(y / cell)) % 6], 0.1).fillRect(x, y, w, h);
      g.lineStyle(2 * u, INK.lead, 0.18).strokeRect(x, y, w, h);
    }
  }
}

/** Barre de plomb. */
export function drawBlock(g, L, b) {
  const p = toScreen(L, b.x, b.y), s = L.scale, u = L.u;
  g.fillStyle(INK.lead, 1).fillRoundedRect(p.x, p.y, b.w * s, b.h * s, 4 * u);
  g.fillStyle(0x59606e, 1).fillRect(p.x + 4 * u, p.y + 3 * u, b.w * s - 8 * u, 2 * u);
}

const poly = (cx, cy, r, n, rot) => Array.from({ length: n }, (_, i) => ({ x: cx + r * Math.cos(rot + (i * 2 * Math.PI) / n), y: cy + r * Math.sin(rot + (i * 2 * Math.PI) / n) }));

// Forme de chaque sorte de gemme : [pans, rotation, couleur, zoom de la forme]
const SHAPES = {
  glass: (t, now) => [6, now / 1400 + t.id, INK.blue, 1],
  hard: (t, now) => [6, now / 2600 + t.id, 0x6fa8c7, 1],
  split: (t, now) => [4, now / 900 + t.id, 0x9fe0c8, 1.1],
  shard: (t, now) => [3, now / 300 + t.id, INK.blue, 1.2],
  gold: () => [8, Math.PI / 8, INK.gold, 1],
  prism: () => [3, -Math.PI / 2, INK.amethyst, 1.25],
  bonus: (t, now) => [4, now / 500, 0xffffff, 1.15],
};
const easeOutBack = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;

/** Gemme taillée qui apparaît d'un saut, puis se remplit de la couleur du rayon pendant la charge. */
export function drawTarget(g, L, cfg, t, now) {
  const p = toScreen(L, t.x, t.y), u = L.u, k = Math.min(1, t.charge / (t.need || cfg.CHARGE));
  const pop = t.age < 0.3 ? Math.max(0.05, easeOutBack(t.age / 0.3)) : 1;
  const r = t.r * L.scale * pop * (k > 0 ? 1 + 0.07 * Math.sin(now / 28) * k : 1);
  if (t.kind === 'smoke') return drawSmoke(g, p, r, u, k, now, t.id);
  const [n, rot, fill, zoom] = SHAPES[t.kind](t, now);
  const pts = poly(p.x, p.y, r * zoom, n, rot);
  if (t.kind === 'bonus') { // bulle bonus : étoile à 4 branches dans un cercle qui tourne
    g.fillStyle(0xffffff, 1).fillCircle(p.x, p.y, r);
    g.lineStyle(2.5 * u, INK.gold, 1);
    for (let i = 0; i < 8; i++) { const a = now / 400 + (i * Math.PI) / 4; g.beginPath(); g.arc(p.x, p.y, r, a, a + 0.45); g.strokePath(); }
    const star = Array.from({ length: 8 }, (_, i) => ({ x: p.x + (i % 2 ? 0.28 : 0.7) * r * Math.cos(now / 500 + (i * Math.PI) / 4), y: p.y + (i % 2 ? 0.28 : 0.7) * r * Math.sin(now / 500 + (i * Math.PI) / 4) }));
    g.fillStyle(k > 0 ? SPECTRUM[Math.min(5, t.p)] : INK.gold, 1).fillPoints(star, true);
    g.lineStyle(2 * u, INK.lead, 1).strokePoints(star, true, true);
    return;
  }
  g.fillStyle(fill, 1).fillPoints(pts, true);
  if (k > 0) g.fillStyle(SPECTRUM[Math.min(5, t.p)], 1).fillPoints(poly(p.x, p.y, r * zoom * 0.82 * k, n, rot), true);
  g.lineStyle(1.5 * u, 0xffffff, 0.7); // facettes
  for (let i = 0; i < n; i += 2) g.lineBetween(p.x, p.y, pts[i].x, pts[i].y);
  g.lineStyle(3 * u, INK.lead, 1).strokePoints(pts, true, true);
  if (t.kind === 'hard') g.lineStyle(2 * u, INK.lead, 1).strokePoints(poly(p.x, p.y, r * 0.62, n, rot), true, true); // double sertissage
  if (t.kind === 'split') g.lineStyle(2.5 * u, INK.lead, 1).lineBetween(pts[0].x, pts[0].y, pts[2].x, pts[2].y); // fêlure : elle va se couper en deux
  if (t.kind !== 'shard' && t.kind !== 'prism' && t.kind !== 'gold' && t.y > cfg.ESCAPE_Y - 170) { // près de la ligne : anneau pointillé qui tourne
    g.lineStyle(2.5 * u, INK.danger, 1);
    for (let i = 0; i < 10; i++) { const a = now / 300 + (i * Math.PI) / 5; g.beginPath(); g.arc(p.x, p.y, r * 1.35, a, a + 0.3); g.strokePath(); }
  }
}

/** Gemme fumée (malus) : disque de plomb sombre, volutes grises qui tournent ; elle s'agite si le rayon la touche. */
function drawSmoke(g, p, r, u, k, now, id) {
  const shake = k > 0 ? Math.sin(now / 20) * 3 * u * k : 0;
  const x = p.x + shake;
  g.fillStyle(0x4a4f5c, 1).fillCircle(x, p.y, r);
  g.lineStyle(2.5 * u, 0xb7bcc6, 0.9);
  for (let i = 0; i < 3; i++) {
    const a = now / 700 + id + (i * 2 * Math.PI) / 3;
    g.beginPath(); g.arc(x + Math.cos(a) * r * 0.3, p.y + Math.sin(a) * r * 0.3, r * 0.42, a, a + 2.4); g.strokePath();
  }
  if (k > 0) { g.lineStyle(3 * u, INK.danger, 0.6 + 0.4 * Math.sin(now / 50)).strokeCircle(x, p.y, r * 1.25); }
  g.lineStyle(3 * u, INK.lead, 1).strokeCircle(x, p.y, r);
}

/** Le rayon : ruban de verre coloré serti de plomb, couleur selon la puissance. */
export function drawBeam(g, L, cfg, segs, aim, now, heat = 0, off = false) {
  const u = L.u, m = toScreen(L, cfg.MIRROR_X, cfg.MIRROR_Y);
  g.clear();
  const ribbon = (x1, y1, x2, y2, col) => {
    g.lineStyle(9 * u, INK.lead, 1).lineBetween(x1, y1, x2, y2);
    g.lineStyle(5 * u, col, 1).lineBetween(x1, y1, x2, y2);
  };
  ribbon(L.fx, m.y, m.x, m.y, SPECTRUM[0]); // le soleil entre par le mur gauche
  for (const s of segs) { const a = toScreen(L, s.x1, s.y1), b = toScreen(L, s.x2, s.y2); ribbon(a.x, a.y, b.x, b.y, SPECTRUM[Math.min(5, s.p)]); }
  for (const s of segs) { // tache de lumière à chaque rebond
    if (s.b === 0) continue;
    const a = toScreen(L, s.x1, s.y1), r = (6 + s.p) * u * (1 + 0.12 * Math.sin(now / 60));
    g.fillStyle(INK.lead, 1).fillCircle(a.x, a.y, r + 2 * u);
    g.fillStyle(SPECTRUM[Math.min(5, s.p)], 1).fillCircle(a.x, a.y, r);
  }
  // miroir : perpendiculaire à la bissectrice entre le rayon entrant (venu de la gauche) et le rayon sortant
  const ar = (aim * Math.PI) / 180, nx = Math.cos(ar) - 1, ny = -Math.sin(ar), n = Math.hypot(nx, ny) || 1;
  const hx = (-ny / n) * 28 * u, hy = (nx / n) * 28 * u;
  g.lineStyle(10 * u, INK.lead, 1).lineBetween(m.x - hx, m.y - hy, m.x + hx, m.y + hy);
  // le miroir rougit en chauffant ; éteint, il clignote en gris
  const face = off ? (Math.sin(now / 60) > 0 ? 0x8a93a3 : 0xc9ced6) : Phaser.Display.Color.ObjectToColor(Phaser.Display.Color.Interpolate.ColorWithColor(
    Phaser.Display.Color.ValueToColor(0xffffff), Phaser.Display.Color.ValueToColor(INK.danger), 100, Math.round(heat * 100))).color;
  g.lineStyle(4 * u, face, 1).lineBetween(m.x - hx * 0.85, m.y - hy * 0.85, m.x + hx * 0.85, m.y + hy * 0.85);
  g.fillStyle(INK.lead, 1).fillCircle(m.x, m.y, 6 * u);
  if (heat > 0.02 && !off) { // jauge de chaleur : arc autour du miroir
    g.lineStyle(4 * u, INK.danger, 0.9).beginPath();
    g.arc(m.x, m.y, 40 * u, -Math.PI / 2, -Math.PI / 2 + heat * 2 * Math.PI); g.strokePath();
  }
}

/** Vies : petits losanges de verre rose. */
export function drawLives(g, L, cx, cy, lives, max) {
  const u = L.u;
  for (let i = 0; i < max; i++) {
    const x = cx + (i - (max - 1) / 2) * 18 * u, pts = poly(x, cy, 7 * u, 4, 0);
    g.fillStyle(i < lives ? SPECTRUM[2] : INK.glass, 1).fillPoints(pts, true);
    g.lineStyle(2 * u, INK.lead, i < lives ? 1 : 0.35).strokePoints(pts, true, true);
  }
}
