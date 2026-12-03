// Scène de jeu : dessin (formes simples), entrées et écrans titre / fin. Les règles vivent dans src/core.
import { CONFIG } from '../core/config.js';
import { createGame, step } from '../core/rules.js';
import { computeLayout, toScreen, toWorld } from './layout.js';
import { Juice } from './effects.js';
import { VERSION } from '../platform/version.js';
import { loadBest, saveBest } from '../platform/storage.js';
import { unlockAudio, killSound, escapeSound, overSound, setHum } from '../platform/audio.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
// Couleur du rayon selon le nombre de rebonds : blanc, cyan, violet, rose, or.
const BEAM = [0xf2f2f2, 0x5ee0ff, 0xa98bff, 0xff5fc8, 0xffd23f];
const css = (c) => `#${c.toString(16).padStart(6, '0')}`;

export class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }

  create() {
    this.state = 'title';
    this.g = createGame(Math.random, CONFIG);
    this.want = 90;
    this.best = loadBest();
    this.canRestartAt = 0;
    this.shown = 0; // score affiché (monte doucement)

    this.gField = this.add.graphics().setDepth(0);
    this.gObj = this.add.graphics().setDepth(5);
    this.gBeam = this.add.graphics().setDepth(10).setBlendMode(Phaser.BlendModes.ADD);
    this.juice = new Juice(this);
    const txt = (depth, style = {}) => this.add.text(0, 0, '', { fontFamily: FONT, color: '#f2f2f2', ...style }).setDepth(depth);
    this.tScore = txt(30, { fontStyle: '800' }).setOrigin(0, 0.5);
    this.tBest = txt(30, { fontStyle: '600', color: '#9a9ca3' }).setOrigin(1, 0.5);
    this.tTitle = txt(40, { fontStyle: '900', align: 'center' }).setOrigin(0.5);
    this.tBody = txt(40, { fontStyle: '600', align: 'center', color: '#c9cbd1', lineSpacing: 6 }).setOrigin(0.5);
    this.tTap = txt(40, { fontStyle: '800', color: '#5ee0ff' }).setOrigin(0.5);
    this.tHint = txt(15, { fontStyle: '600', align: 'center', color: '#c9cbd1' }).setOrigin(0.5).setAlpha(0);
    this.veil = this.add.graphics().setDepth(35); // voile derrière les écrans titre et fin
    this.tVersion = txt(40, { color: '#6b6d75' }).setOrigin(1, 1).setText(`v${VERSION}`);

    this.input.on('pointerdown', (p) => this.onDown(p));
    this.input.on('pointermove', (p) => this.aimAt(p));
    this.input.keyboard?.on('keydown-SPACE', () => this.onDown(null));
    this.scale.on('resize', () => this.relayout());
    this.relayout();
    this.showTitle();
  }

  relayout() {
    const { width: w, height: h } = this.scale;
    const L = (this.L = computeLayout(w, h, CONFIG));
    const u = L.u, cx = L.fx + L.fw / 2;
    const fs = (px) => `${Math.round(px * u)}px`;
    const big = Math.min(L.fw / L.u / 6, 56);
    this.tScore.setFontSize(fs(26)).setPosition(L.fx + 4 * u, L.hudY + L.hudH / 2);
    this.tBest.setFontSize(fs(15)).setPosition(L.fx + L.fw - 4 * u, L.hudY + L.hudH / 2);
    this.tTitle.setFontSize(fs(big)).setPosition(cx, L.fy + L.fh * 0.3);
    this.tBody.setFontSize(fs(Math.min(17, big * 0.36))).setPosition(cx, L.fy + L.fh * 0.47).setWordWrapWidth(L.fw * 0.86);
    this.tTap.setFontSize(fs(Math.min(20, big * 0.42))).setPosition(cx, L.fy + L.fh * 0.64);
    this.tHint.setFontSize(fs(14)).setPosition(cx, L.fy + L.fh * 0.6).setWordWrapWidth(L.fw * 0.86);
    this.veil.clear().fillStyle(0x1c1d21, 0.8).fillRoundedRect(L.fx + L.fw * 0.05, L.fy + L.fh * 0.2, L.fw * 0.9, L.fh * 0.53, 14 * u);
    this.tVersion.setFontSize(fs(11)).setPosition(w - 6 * u, h - 4 * u);
    this.drawField();
  }

  // ---------- écrans ----------
  showTitle() {
    this.tTitle.setText('PRISME');
    this.tBody.setText('Glisse le doigt : le rayon le suit.\nTiens-le sur une cible pour la détruire.\nChaque rebond sur un mur double les points.');
    this.tTap.setText('Touche pour jouer');
    this.blink();
  }

  showOver(record) {
    this.tTitle.setText(record ? 'Record !' : 'Fini');
    this.tBody.setText(`${this.g.score} points\n${this.g.destroyed} cibles · meilleur rebond ×${2 ** this.g.best}\nRecord : ${this.best}`);
    this.tTap.setText('Touche pour rejouer');
    this.tweens.killTweensOf(this.tHint);
    this.tHint.setAlpha(0);
    for (const t of [this.tTitle, this.tBody, this.tTap, this.veil]) t.setVisible(true);
    this.tTitle.setScale(0.4);
    this.tweens.add({ targets: this.tTitle, scale: 1, duration: 420, ease: 'Back.easeOut' });
    this.blink();
  }

  blink() {
    this.tweens.killTweensOf(this.tTap);
    this.tTap.setAlpha(1);
    this.tweens.add({ targets: this.tTap, alpha: 0.35, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  start() {
    this.g = createGame(Math.random, CONFIG);
    this.shown = 0;
    this.state = 'play';
    for (const t of [this.tTitle, this.tBody, this.tTap, this.veil]) t.setVisible(false);
    this.tHint.setText('Vise un mur : le rayon rebondit,\net chaque rebond double les points').setAlpha(1);
    this.tweens.add({ targets: this.tHint, alpha: 0, delay: 3500, duration: 800 });
  }

  // ---------- entrées ----------
  onDown(p) {
    unlockAudio();
    if (p) this.aimAt(p);
    if (this.state === 'title') this.start();
    else if (this.state === 'over' && this.time.now >= this.canRestartAt) this.start();
  }

  aimAt(p) {
    const w = toWorld(this.L, p.x, p.y);
    const dy = CONFIG.MIRROR_Y - Math.min(w.y, CONFIG.MIRROR_Y - 1);
    this.want = (Math.atan2(dy, w.x - CONFIG.MIRROR_X) * 180) / Math.PI;
  }

  // ---------- boucle ----------
  update(now, delta) {
    const real = Math.min(delta / 1000, 0.05);
    if (this.state === 'play') {
      for (const e of step(this.g, real * this.juice.timeScale(now), this.want)) this.onEvent(e);
      const charging = this.g.targets.filter((t) => t.charge > 0).length;
      setHum(Math.min(3, charging));
    } else setHum(0);
    this.shown += (this.g.score - this.shown) * Math.min(1, real * 12);
    this.tScore.setText(String(Math.round(this.shown)));
    this.tBest.setText(`record ${Math.max(this.best, this.state === 'play' ? 0 : this.g.score)}`);
    this.juice.update(real);
    this.drawObjects(now);
    this.drawBeam(now);
  }

  onEvent(e) {
    const L = this.L;
    if (e.type === 'kill') {
      const p = toScreen(L, e.x, e.y);
      this.juice.feedback(e.bounce >= 3 ? 'large' : e.bounce >= 1 ? 'medium' : 'small', p.x, p.y, BEAM[e.bounce]);
      this.juice.pop(p.x, p.y, `+${e.points}`, css(BEAM[e.bounce]), 18 + 4 * e.bounce);
      killSound(e.bounce);
    } else if (e.type === 'volley' && e.count > 1) {
      const p = toScreen(L, CONFIG.W / 2, CONFIG.H * 0.35);
      this.juice.pop(p.x, p.y, `ENFILADE ×${2 ** (e.count - 1)}`, '#ffd23f', 26);
      this.juice.feedback('large', p.x, p.y, 0xffd23f);
    } else if (e.type === 'escape') {
      const p = toScreen(L, e.x, CONFIG.ESCAPE_Y);
      this.juice.feedback('medium', p.x, p.y, 0xff4a4a);
      this.juice.trauma = Math.min(1, this.juice.trauma + 0.3);
      this.escapeFlash = this.time.now;
      escapeSound();
    } else if (e.type === 'over') {
      this.state = 'over';
      this.canRestartAt = this.time.now + 700; // évite de relancer par un tap involontaire
      const record = saveBest(this.g.score);
      this.best = loadBest();
      overSound();
      this.showOver(record);
    }
  }

  // ---------- dessin ----------
  drawField() {
    const { L } = this, g = this.gField, u = L.u;
    g.clear();
    g.fillStyle(0x26272c, 1).fillRect(L.fx, L.fy, L.fw, L.fh);
    g.lineStyle(2 * u, 0x55575f, 1).strokeRect(L.fx, L.fy, L.fw, L.fh);
    const y = toScreen(L, 0, CONFIG.ESCAPE_Y).y;
    for (let x = L.fx + 4 * u; x < L.fx + L.fw; x += 14 * u) g.fillStyle(0x8a3a3a, 1).fillRect(x, y - u, 7 * u, 2 * u);
  }

  drawObjects(now) {
    const { L } = this, g = this.gObj, u = L.u, s = L.scale;
    g.clear();
    // ligne d'évasion qui rougit quand une cible s'échappe
    const flash = Math.max(0, 1 - (now - (this.escapeFlash || -1e9)) / 400);
    if (flash > 0) { const y = toScreen(L, 0, CONFIG.ESCAPE_Y).y; g.fillStyle(0xff4a4a, flash * 0.5).fillRect(L.fx, y - 3 * u, L.fw, 6 * u); }
    for (const b of this.g.blocks) {
      const p = toScreen(L, b.x, b.y);
      g.fillStyle(0x4a4c54, 1).fillRect(p.x, p.y, b.w * s, b.h * s);
      g.fillStyle(0x5d6069, 1).fillRect(p.x, p.y, b.w * s, 3 * u);
    }
    const r = CONFIG.TARGET_R * s;
    for (const t of this.g.targets) {
      const p = toScreen(L, t.x, t.y), k = t.charge / CONFIG.CHARGE;
      const col = k > 0 ? BEAM[t.bounce || 0] : 0xb8bac2;
      const wob = k > 0 ? 1 + 0.08 * Math.sin(now / 30) * k : 1; // tremble pendant la charge
      g.fillStyle(0x1c1d21, 1).fillCircle(p.x, p.y, r * wob);
      g.lineStyle(2.5 * u, col, 1).strokeCircle(p.x, p.y, r * wob);
      if (k > 0) { g.fillStyle(col, 0.85).fillCircle(p.x, p.y, r * 0.8 * k); }
      if (t.y > CONFIG.ESCAPE_Y - 180) g.lineStyle(2 * u, 0xff4a4a, 0.5 + 0.5 * Math.sin(now / 90)).strokeCircle(p.x, p.y, r * 1.25);
    }
    // vies
    for (let i = 0; i < CONFIG.LIVES; i++) {
      const x = L.fx + L.fw / 2 + (i - 1) * 16 * u, y = L.hudY + L.hudH / 2;
      g.fillStyle(i < this.g.lives ? 0xff5fc8 : 0x3a3b41, 1).fillCircle(x, y, 5 * u);
    }
  }

  drawBeam(now) {
    const { L } = this, g = this.gBeam, u = L.u;
    g.clear();
    const m = toScreen(L, CONFIG.MIRROR_X, CONFIG.MIRROR_Y);
    const a = (this.g.aim * Math.PI) / 180;
    const pulse = 1 + 0.15 * Math.sin(now / 45);
    const line = (x1, y1, x2, y2, col) => {
      g.lineStyle(14 * u * pulse, col, 0.12).lineBetween(x1, y1, x2, y2);
      g.lineStyle(6 * u, col, 0.35).lineBetween(x1, y1, x2, y2);
      g.lineStyle(2 * u, 0xffffff, 0.95).lineBetween(x1, y1, x2, y2);
    };
    line(L.fx, m.y, m.x, m.y, BEAM[0]); // le laser arrive du mur gauche
    const segs = this.state === 'title' ? [] : this.g.beam;
    for (const sg of segs) {
      const p1 = toScreen(L, sg.x1, sg.y1), p2 = toScreen(L, sg.x2, sg.y2);
      line(p1.x, p1.y, p2.x, p2.y, BEAM[sg.b]);
      if (sg.b > 0) g.fillStyle(BEAM[sg.b], 0.9).fillCircle(p1.x, p1.y, 5 * u * pulse);
    }
    // le miroir : perpendiculaire à la bissectrice entre le laser entrant (vers la gauche) et le rayon sortant
    const nx = Math.cos(a) - 1, ny = -Math.sin(a), n = Math.hypot(nx, ny) || 1;
    const hx = (-ny / n) * 26 * u, hy = (nx / n) * 26 * u;
    this.gObj.lineStyle(6 * u, 0xe8e8ee, 1).lineBetween(m.x - hx, m.y - hy, m.x + hx, m.y + hy);
    this.gObj.fillStyle(0x55575f, 1).fillCircle(m.x, m.y, 5 * u);
  }
}
