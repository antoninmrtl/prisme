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
  g.fillStyle(INK.glass, 1).fillRect(L.fx, L.fy, L.fw, L.fh);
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

/** Barre de plomb. */
export function drawBlock(g, L, b) {
  const p = toScreen(L, b.x, b.y), s = L.scale, u = L.u;
  g.fillStyle(INK.lead, 1).fillRoundedRect(p.x, p.y, b.w * s, b.h * s, 4 * u);
  g.fillStyle(0x59606e, 1).fillRect(p.x + 4 * u, p.y + 3 * u, b.w * s - 8 * u, 2 * u);
}

const poly = (cx, cy, r, n, rot) => Array.from({ length: n }, (_, i) => ({ x: cx + r * Math.cos(rot + (i * 2 * Math.PI) / n), y: cy + r * Math.sin(rot + (i * 2 * Math.PI) / n) }));

/** Cible : gemme taillée (hexagone bleu, or à 8 pans, triangle améthyste) qui se remplit de la couleur du rayon. */
export function drawTarget(g, L, cfg, t, now) {
  const p = toScreen(L, t.x, t.y), u = L.u, k = t.charge / cfg.CHARGE;
  const r = cfg.TARGET_R * L.scale * (k > 0 ? 1 + 0.07 * Math.sin(now / 28) * k : 1);
  const [n, rot, fill] = t.kind === 'gold' ? [8, Math.PI / 8, INK.gold] : t.kind === 'prism' ? [3, -Math.PI / 2, INK.amethyst] : [6, now / 1400 + t.id, INK.blue];
  const pts = poly(p.x, p.y, t.kind === 'prism' ? r * 1.25 : r, n, rot);
  g.fillStyle(fill, 1).fillPoints(pts, true);
  if (k > 0) g.fillStyle(SPECTRUM[Math.min(5, t.p)], 1).fillPoints(poly(p.x, p.y, r * 0.82 * k, n, rot), true);
  g.lineStyle(1.5 * u, 0xffffff, 0.7); // facettes
  for (let i = 0; i < n; i += 2) g.lineBetween(p.x, p.y, pts[i].x, pts[i].y);
  g.lineStyle(3 * u, INK.lead, 1).strokePoints(pts, true, true);
  if (t.y > cfg.ESCAPE_Y - 170) { // près de la ligne : anneau pointillé qui tourne
    g.lineStyle(2.5 * u, INK.danger, 1);
    for (let i = 0; i < 10; i++) { const a = now / 300 + (i * Math.PI) / 5; g.beginPath(); g.arc(p.x, p.y, r * 1.35, a, a + 0.3); g.strokePath(); }
  }
}

/** Le rayon : ruban de verre coloré serti de plomb, couleur selon la puissance. */
export function drawBeam(g, L, cfg, segs, aim, now) {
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
  g.lineStyle(4 * u, 0xffffff, 1).lineBetween(m.x - hx * 0.85, m.y - hy * 0.85, m.x + hx * 0.85, m.y + hy * 0.85);
  g.fillStyle(INK.lead, 1).fillCircle(m.x, m.y, 6 * u);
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
