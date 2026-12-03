// Game feel (skill game-feel de claude-kit) : secousse par « trauma » qui décroît en temps réel,
// arrêt sur image (hit-stop) qui ralentit seulement la simulation, éclats, textes qui sautent.
// Rien ici ne change les règles : tout est visuel.

const TIERS = { // trauma, hit-stop (s), éclats
  small: [0.12, 0, 4],
  medium: [0.3, 0.04, 10],
  large: [0.6, 0.1, 28],
};

export class Juice {
  constructor(scene) {
    this.scene = scene;
    this.trauma = 0;
    this.t = 0;
    this.stopUntil = 0;    // temps réel (ms) jusqu'auquel la simulation est presque figée
    this.parts = [];
    this.g = scene.add.graphics().setDepth(20);
  }

  /** Facteur de vitesse de la simulation (0,05 pendant un hit-stop). */
  timeScale(now) { return now < this.stopUntil ? 0.05 : 1; }

  feedback(tier, x, y, color) {
    const [trauma, stop, n] = TIERS[tier];
    this.trauma = Math.min(1, this.trauma + trauma);
    if (stop) this.stopUntil = Math.max(this.stopUntil, this.scene.time.now + stop * 1000);
    const u = this.scene.L.u;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (80 + Math.random() * 260) * u;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.35, max: 0.7, r: (2 + Math.random() * 3) * u, color });
    }
  }

  /** Texte qui saute (ease « back ») puis s'envole. */
  pop(x, y, str, color, size = 22) {
    const u = this.scene.L.u;
    const t = this.scene.add.text(x, y, str, { fontFamily: 'system-ui, sans-serif', fontStyle: '800', fontSize: `${size * u}px`, color, stroke: '#1c1d21', strokeThickness: 5 * u })
      .setOrigin(0.5).setDepth(25).setScale(0.3);
    this.scene.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: t, y: y - 46 * u, alpha: 0, delay: 380, duration: 520, ease: 'Sine.easeIn', onComplete: () => t.destroy() });
  }

  /** Appelé à chaque image avec le temps réel écoulé : décroissance de la secousse et des éclats. */
  update(realDt) {
    const cam = this.scene.cameras.main, u = this.scene.L.u;
    this.trauma = Math.max(0, this.trauma - 1.4 * realDt);
    this.t += realDt * 30;
    const s = this.trauma * this.trauma;
    cam.setScroll(14 * u * s * Math.sin(this.t * 1.7), 10 * u * s * Math.sin(this.t * 2.3));
    this.g.clear();
    this.parts = this.parts.filter((p) => (p.life -= realDt) > 0);
    for (const p of this.parts) {
      p.x += p.vx * realDt; p.y += p.vy * realDt; p.vx *= 0.92; p.vy *= 0.92;
      this.g.fillStyle(p.color, Math.min(1, p.life / 0.3));
      this.g.fillCircle(p.x, p.y, p.r * (p.life / p.max + 0.3));
    }
  }
}
