// Place le terrain dans l'écran, en portrait comme en 16:9. Calcul en px CSS puis converti en px réels (u).
import { DPR } from '../platform/screen.js';

export function computeLayout(w, h, cfg) {
  const u = DPR;
  const cw = w / u, ch = h / u;
  const hudH = Math.round(Math.min(64, Math.max(48, ch * 0.07)));
  const m = Math.round(Math.max(8, Math.min(cw, ch) * 0.025));
  const scale = Math.max(0.1, Math.min((cw - 2 * m) / cfg.W, (ch - hudH - 2 * m) / cfg.H));
  const fw = cfg.W * scale, fh = cfg.H * scale;
  const top = (ch - hudH - fh) / 2;
  return { u, w, h, cw, ch, hudH: hudH * u, hudY: top * u, scale: scale * u, fw: fw * u, fh: fh * u, fx: ((cw - fw) / 2) * u, fy: (top + hudH) * u };
}

export const toScreen = (L, x, y) => ({ x: L.fx + x * L.scale, y: L.fy + y * L.scale });
export const toWorld = (L, x, y) => ({ x: (x - L.fx) / L.scale, y: (y - L.fy) / L.scale });
