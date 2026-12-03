// Game feel (skill game-feel de claude-kit) : secousse par « trauma » qui décroît en temps réel,
// arrêt sur image (hit-stop) qui ralentit seulement la simulation, éclats de verre, textes qui sautent.
// Rien ici ne change les règles : tout est visuel.
import { FONT, INK } from './art.js';

const TIERS = { // trauma, hit-stop (s), éclats
  small: [0.12, 0, 5],
  medium: [0.3, 0.04, 10],
  large: [0.6, 0.1, 24],
};

export class Juice {
  constructor(scene) {
    this.scene = scene;
    this.trauma = 0;
    this.t = 0;
    this.stopUntil = 0;
    this.parts = [];
    this.g = scene.add.graphics().setDepth(20);
  }

  /** Facteur de vitesse de la simulation (0,05 pendant un hit-stop). */
  timeScale(now) { return now < this.stopUntil ? 0.05 : 1; }

  feedback(tier, x, y, color) {
    const [trauma, stop, n] = TIERS[tier];
    this.trauma = Math.min(1, this.trauma + trauma);
    if (stop) this.stopUntil = Math.max(this.stopUntil, this.scene.time.now + stop * 1000);
    this.burst(x, y, color, n);
  }

  /** Éclats de verre triangulaires. */
  burst(x, y, color, n) {
    const u = this.scene.L.u;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (90 + Math.random() * 260) * u;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * u, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
        life: 0.45 + Math.random() * 0.35, r: (4 + Math.random() * 5) * u, color });
    }
  }

  /** Texte qui saute (ease « back ») puis s'envole. */
  pop(x, y, str, color, size = 22, hold = 380) {
    const u = this.scene.L.u;
    y = Math.max(y, this.scene.L.fy + 60 * u); // reste dans la vitre, même en s'envolant
    const t = this.scene.add.text(x, y, str, { fontFamily: FONT, fontStyle: '600', fontSize: `${Math.round(size * u)}px`, color, stroke: '#eef2f6', strokeThickness: 5 * u })
      .setOrigin(0.5).setDepth(25).setScale(0.3);
    this.scene.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: t, y: y - 46 * u, alpha: 0, delay: hold, duration: 520, ease: 'Sine.easeIn', onComplete: () => t.destroy() });
  }

  update(realDt) {
    const cam = this.scene.cameras.main, u = this.scene.L.u;
    this.trauma = Math.max(0, this.trauma - 1.4 * realDt);
    this.t += realDt * 30;
    const s = this.trauma * this.trauma;
    cam.setScroll(14 * u * s * Math.sin(this.t * 1.7), 10 * u * s * Math.sin(this.t * 2.3));
    this.g.clear();
    this.parts = this.parts.filter((p) => (p.life -= realDt) > 0);
    for (const p of this.parts) {
      p.x += p.vx * realDt; p.y += p.vy * realDt; p.vx *= 0.93; p.vy = p.vy * 0.93 + 500 * u * realDt; p.rot += p.vr * realDt;
      const r = p.r * Math.min(1, p.life / 0.25), pts = [0, 2.2, 4.1].map((a) => ({ x: p.x + r * Math.cos(p.rot + a), y: p.y + r * Math.sin(p.rot + a) }));
      this.g.fillStyle(p.color, 1).fillPoints(pts, true);
      this.g.lineStyle(1.5 * u, INK.lead, 1).strokePoints(pts, true, true);
    }
  }
}
