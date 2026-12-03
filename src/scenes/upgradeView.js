// Cartes d'amélioration : le jeu s'arrête, 2 cartes glissent à l'écran, le joueur en touche une.
// En portrait les cartes sont l'une sous l'autre ; en paysage côte à côte.
import { UPGRADES } from '../core/upgrades.js';
import { FONT, INK, SPECTRUM } from './art.js';

export class UpgradeView {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(50);
    this.title = scene.add.text(0, 0, 'Choisis une amélioration', { fontFamily: FONT, fontStyle: '600', color: INK.leadCss }).setOrigin(0.5).setDepth(51);
    this.cards = [0, 1].map(() => ({
      name: scene.add.text(0, 0, '', { fontFamily: FONT, fontStyle: '600', color: INK.leadCss, align: 'center' }).setOrigin(0.5).setDepth(51),
      desc: scene.add.text(0, 0, '', { fontFamily: FONT, fontStyle: '600', color: INK.softCss, align: 'center' }).setOrigin(0.5).setDepth(51),
      box: null, id: null, slide: 0,
    }));
    this.hide();
  }

  show(options) {
    this.options = options;
    this.shownAt = this.scene.time.now;
    this.cards.forEach((c, i) => {
      const u = UPGRADES.find((x) => x.id === options[i]);
      c.id = u ? u.id : null;
      c.name.setText(u ? u.name : '');
      c.desc.setText(u ? u.desc : '');
      c.slide = 0;
      this.scene.tweens.add({ targets: c, slide: 1, duration: 420, delay: 80 + i * 110, ease: 'Back.easeOut' });
    });
    this.visible = true;
    this.layout();
  }

  hide() {
    this.visible = false;
    this.g.clear();
    [this.title, ...this.cards.flatMap((c) => [c.name, c.desc])].forEach((t) => t.setVisible(false));
  }

  layout() {
    if (!this.visible) return;
    const L = this.scene.L, u = L.u, cx = L.fx + L.fw / 2;
    const wide = L.cw > L.ch; // paysage : côte à côte, et les cartes peuvent déborder sur les côtés décorés
    const cw = wide ? Math.min(L.w * 0.22, 300 * u) : Math.min(L.fw * 0.86, 320 * u);
    const ch = Math.max(96 * u, Math.min(130 * u, L.fh * 0.17));
    const gap = 14 * u, top = L.fy + L.fh * 0.3;
    this.title.setFontSize(`${Math.round(Math.min(22, L.fw / u / 16) * u)}px`).setPosition(cx, top - 38 * u).setVisible(true);
    this.cards.forEach((c, i) => {
      c.box = wide ? { x: cx - cw - gap / 2 + i * (cw + gap), y: top, w: cw, h: ch } : { x: cx - cw / 2, y: top + i * (ch + gap), w: cw, h: ch };
      c.name.setFontSize(`${Math.round((wide ? 22 : 20) * u)}px`).setWordWrapWidth(cw * 0.9).setVisible(!!c.id);
      c.desc.setFontSize(`${Math.round((wide ? 17 : 15) * u)}px`).setWordWrapWidth(cw * 0.88).setVisible(!!c.id);
    });
    this.draw();
  }

  /** Redessiné à chaque image pendant le glissement d'arrivée. */
  draw() {
    if (!this.visible) return;
    const L = this.scene.L, u = L.u, g = this.g;
    g.clear();
    g.fillStyle(INK.plaster, 0.72).fillRect(L.fx, L.fy, L.fw, L.fh);
    this.cards.forEach((c, i) => {
      if (!c.id) return;
      const off = (1 - c.slide) * L.fh * 0.6, b = c.box, y = b.y + off;
      g.fillStyle(INK.lead, 1).fillRoundedRect(b.x + 4 * u, y + 5 * u, b.w, b.h, 8 * u);
      g.fillStyle(0xffffff, 1).fillRoundedRect(b.x, y, b.w, b.h, 8 * u);
      g.fillStyle(SPECTRUM[(i * 2 + 1) % 6], 1).fillRect(b.x + 3 * u, y + 3 * u, b.w - 6 * u, 7 * u);
      g.lineStyle(3 * u, INK.lead, 1).strokeRoundedRect(b.x, y, b.w, b.h, 8 * u);
      c.name.setPosition(b.x + b.w / 2, y + b.h * 0.36).setAlpha(c.slide > 0.3 ? 1 : 0);
      c.desc.setPosition(b.x + b.w / 2, y + b.h * 0.7).setAlpha(c.slide > 0.3 ? 1 : 0);
    });
  }

  /** Renvoie l'id de la carte touchée, ou null (les taps des 0,35 premières secondes sont ignorés). */
  pick(p) {
    if (!this.visible || this.scene.time.now - this.shownAt < 350) return null;
    const c = this.cards.find((k) => k.id && p.x >= k.box.x && p.x <= k.box.x + k.box.w && p.y >= k.box.y && p.y <= k.box.y + k.box.h);
    return c ? c.id : null;
  }
}
