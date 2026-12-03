// Scène de jeu : entrées, écrans titre / fin, réactions aux événements. Règles : src/core ; dessin : art.js.
import { CONFIG } from '../core/config.js';
import { createGame, step, makeRng, dailySeed } from '../core/rules.js';
import { computeLayout, toScreen, toWorld } from './layout.js';
import { Juice } from './effects.js';
import { UpgradeView } from './upgradeView.js';
import { applyUpgrade } from '../core/upgrades.js';
import { BONUSES } from '../core/gems.js';
import { FONT, INK, SPECTRUM, spectrumText, drawField, drawBlock, drawTarget, drawBeam, drawLives } from './art.js';
import { VERSION } from '../platform/version.js';
import { loadBest, saveBest } from '../platform/storage.js';
import { unlockAudio, killSound, escapeSound, overSound, setHum, chime, overheatSound, smokeSound, beamBackSound, isMuted, setMuted } from '../platform/audio.js';

const WALL_NAME = { left: 'gauche', right: 'droit', top: 'du haut' };

export class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }

  create() {
    this.state = 'title';
    this.daily = false;
    this.g = createGame(Math.random, CONFIG);
    this.want = 90;
    this.canRestartAt = 0;
    this.shown = 0;
    this.escapeFlash = -1e9;

    this.gField = this.add.graphics().setDepth(0);
    this.gObj = this.add.graphics().setDepth(5);
    this.gBeam = this.add.graphics().setDepth(10);
    this.gHud = this.add.graphics().setDepth(30);
    this.juice = new Juice(this);
    const txt = (depth, style = {}) => this.add.text(0, 0, '', { fontFamily: FONT, fontStyle: '600', color: INK.leadCss, ...style }).setDepth(depth);
    this.tScore = txt(30).setOrigin(0, 0.5);
    this.tMult = txt(30).setOrigin(0, 0.5);
    this.tBest = txt(30, { color: INK.softCss }).setOrigin(1, 0.5);
    this.card = this.add.graphics().setDepth(38);
    this.tTitle = txt(40, { align: 'center' }).setOrigin(0.5);
    this.tBody = txt(40, { align: 'center', color: INK.softCss, lineSpacing: 4 }).setOrigin(0.5);
    this.tTap = txt(40, { color: '#ffffff' }).setOrigin(0.5);
    this.tDaily = txt(40).setOrigin(0.5);
    this.tMute = txt(40, { color: INK.softCss }).setOrigin(1, 0.5);
    this.tHint = txt(15, { align: 'center', stroke: '#eef2f6', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);
    this.tBonus = txt(31, { color: INK.leadCss, lineSpacing: 2 }).setOrigin(0, 0); // bonus actifs et leur temps
    this.upg = new UpgradeView(this);
    this.tVersion = txt(40, { color: INK.softCss }).setOrigin(1, 1).setText(`v${VERSION}`).setAlpha(0.7);

    this.input.on('pointerdown', (p) => this.onDown(p));
    this.input.on('pointermove', (p) => { if (!this.g.choice && !this.paused) this.aimAt(p); });
    // portail : onglet caché → pause, un tap pour reprendre
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.setPaused(true); });
    this.input.keyboard?.on('keydown-SPACE', () => this.onDown(null));
    this.input.keyboard?.on('keydown-D', () => this.onDown(null, true));
    this.input.keyboard?.on('keydown-ONE', () => this.choose(0));
    this.input.keyboard?.on('keydown-TWO', () => this.choose(1));
    this.input.keyboard?.on('keydown-M', () => this.toggleMute());
    const pauseKey = () => { if (this.state === 'play' && !this.g.choice) this.setPaused(!this.paused); };
    this.input.keyboard?.on('keydown-P', pauseKey);
    this.input.keyboard?.on('keydown-ESC', pauseKey);
    window.addEventListener('blur', () => { if (this.state === 'play' && !this.g.choice) this.setPaused(true); });
    this.scale.on('resize', () => this.relayout());
    this.relayout();
    this.showCard();
  }

  relayout() {
    const { width: w, height: h } = this.scale;
    const L = (this.L = computeLayout(w, h, CONFIG));
    const u = L.u, cx = L.fx + L.fw / 2, fs = (px) => `${Math.round(px * u)}px`;
    const cw = L.fw / u; // largeur du terrain en px CSS
    const midY = L.hudY + L.hudH / 2;
    this.tScore.setFontSize(fs(30)).setPosition(L.fx + 2 * u, midY);
    this.tMult.setFontSize(fs(20)).setY(midY);
    this.tBest.setFontSize(fs(15)).setPosition(L.fx + L.fw - 2 * u, midY);
    // carte titre / fin, centrée dans le terrain
    const cardW = Math.min(L.fw * 0.88, 330 * u), cardH = Math.min(L.fh * 0.6, 340 * u);
    this.cardBox = { x: cx - cardW / 2, y: L.fy + L.fh * 0.42 - cardH / 2, w: cardW, h: cardH };
    const B = this.cardBox, big = Math.min(54, cw / 6.5);
    this.tTitle.setFontSize(fs(big)).setPosition(cx, B.y + B.h * 0.16);
    this.tBody.setFontSize(fs(Math.min(17, cw / 19))).setPosition(cx, B.y + B.h * 0.43).setWordWrapWidth(B.w * 0.9);
    this.btnPlay = { x: B.x + B.w * 0.1, y: B.y + B.h * 0.64, w: B.w * 0.8, h: Math.max(44 * u, B.h * 0.13) };
    this.btnDaily = { x: B.x + B.w * 0.1, y: B.y + B.h * 0.82, w: B.w * 0.8, h: Math.max(44 * u, B.h * 0.12) };
    this.tTap.setFontSize(fs(20)).setPosition(cx, this.btnPlay.y + this.btnPlay.h / 2);
    this.tDaily.setFontSize(fs(16)).setPosition(cx, this.btnDaily.y + this.btnDaily.h / 2);
    this.btnMute = { x: B.x + B.w - 92 * u, y: B.y, w: 92 * u, h: 44 * u }; // zone de toucher 44 px, en haut à droite de la carte
    this.tMute.setFontSize(fs(14)).setPosition(B.x + B.w - 12 * u, B.y + 20 * u).setText(isMuted() ? 'Son : non' : 'Son : oui');
    this.tHint.setFontSize(fs(15)).setPosition(cx, L.fy + L.fh * 0.74).setWordWrapWidth(L.fw * 0.86);
    this.tBonus.setFontSize(fs(15)).setPosition(L.fx + 10 * u, L.fy + 12 * u);
    this.upg?.layout();
    this.tVersion.setFontSize(fs(11)).setPosition(w - 6 * u, h - 4 * u);
    this.drawCard();
  }

  // ---------- écrans ----------
  showCard(record = false) {
    const over = this.state === 'over';
    const dayBest = loadBest(this.dayKey());
    if (!over) {
      this.tTitle.setText('Prisme');
      this.tBody.setText('Glisse le doigt : le rayon le suit.\nTiens-le sur une gemme pour la briser.\nChaque rebond double les points.');
      this.tTap.setText('Jouer');
    } else {
      const g = this.g;
      this.tTitle.setText(record ? 'Record !' : this.daily ? 'Partie du jour' : 'Vitre brisée');
      this.tBody.setText(`${g.score.toLocaleString('fr-FR')} points\n${g.destroyed} gemmes, meilleur coup ×${2 ** g.best}, série ×${g.bestMult}\nrecord ${loadBest(this.daily ? this.dayKey() : undefined).toLocaleString('fr-FR')}`);
      this.tTap.setText('Rejouer');
      this.tweens.killTweensOf(this.tHint);
      this.tHint.setAlpha(0);
    }
    this.tDaily.setText(dayBest ? `Partie du jour (record ${dayBest.toLocaleString('fr-FR')})` : 'Partie du jour');
    for (const t of [this.tTitle, this.tBody, this.tTap, this.tDaily, this.tMute, this.card]) t.setVisible(true);
    this.tTitle.setScale(0.5);
    this.tweens.add({ targets: this.tTitle, scale: 1, duration: 420, ease: 'Back.easeOut' });
  }

  drawCard() {
    const B = this.cardBox, u = this.L.u, g = this.card;
    if (!B) return;
    g.clear();
    g.fillStyle(INK.lead, 1).fillRoundedRect(B.x + 4 * u, B.y + 5 * u, B.w, B.h, 8 * u); // ombre de plomb pleine
    g.fillStyle(0xffffff, 1).fillRoundedRect(B.x, B.y, B.w, B.h, 8 * u);
    g.lineStyle(3 * u, INK.lead, 1).strokeRoundedRect(B.x, B.y, B.w, B.h, 8 * u);
    const P = this.btnPlay, D = this.btnDaily;
    g.fillStyle(SPECTRUM[4], 1).fillRoundedRect(P.x, P.y, P.w, P.h, P.h / 2);
    g.lineStyle(3 * u, INK.lead, 1).strokeRoundedRect(P.x, P.y, P.w, P.h, P.h / 2);
    g.lineStyle(2.5 * u, INK.lead, 1).strokeRoundedRect(D.x, D.y, D.w, D.h, D.h / 2);
    // petit prisme décoratif au-dessus du titre : un triangle de verre et ses trois couleurs
    const cx = B.x + B.w / 2, ty = B.y + B.h * 0.035 + 2 * u;
    [SPECTRUM[0], SPECTRUM[2], SPECTRUM[4]].forEach((c, i) => g.fillStyle(c, 1).fillRect(cx - 18 * u + i * 12 * u, ty, 12 * u, 4 * u));
  }

  start(daily) {
    this.upg.hide();
    this.paused = false;
    this.daily = daily;
    this.g = createGame(daily ? makeRng(dailySeed()) : Math.random, CONFIG);
    this.shown = 0;
    this.state = 'play';
    for (const t of [this.tTitle, this.tBody, this.tTap, this.tDaily, this.tMute, this.card]) t.setVisible(false);
    this.tHint.setText('Vise un mur : le rayon rebondit,\net chaque rebond double les points').setAlpha(1);
    this.tweens.add({ targets: this.tHint, alpha: 0, delay: 3500, duration: 800 });
  }

  dayKey() { return `prisme.jour.${dailySeed()}`; }

  // ---------- entrées ----------
  onDown(p, forceDaily = false) {
    unlockAudio();
    if (this.state === 'play' && this.paused) { this.setPaused(false); return; }
    if (p && !this.g.choice) this.aimAt(p); // le tap sur une carte ne fait pas tourner le miroir
    if (this.state === 'play') {
      if (this.g.choice && p) { const id = this.upg.pick(p); if (id) this.choose(this.g.choice.indexOf(id)); }
      return;
    }
    if (this.state === 'over' && this.time.now < this.canRestartAt) return;
    const M = this.btnMute;
    if (p && p.x >= M.x && p.x <= M.x + M.w && p.y >= M.y && p.y <= M.y + M.h) { this.toggleMute(); return; }
    const D = this.btnDaily, onDaily = p && p.x >= D.x && p.x <= D.x + D.w && p.y >= D.y - 4 * this.L.u && p.y <= D.y + D.h + 8 * this.L.u;
    // un tap n'importe où relance le même genre de partie ; le bouton « Partie du jour » lance celle du jour
    this.start(forceDaily || onDaily ? true : this.state === 'over' ? this.daily : false);
  }

  aimAt(p) {
    const w = toWorld(this.L, p.x, p.y);
    const dy = CONFIG.MIRROR_Y - Math.min(w.y, CONFIG.MIRROR_Y - 1);
    this.want = (Math.atan2(dy, w.x - CONFIG.MIRROR_X) * 180) / Math.PI;
  }

  // ---------- boucle ----------
  update(now, delta) {
    const real = Math.min(delta / 1000, 0.05);
    const g = this.g;
    if (this.state === 'play') {
      if (!this.paused) for (const e of step(g, real * this.juice.timeScale(now), this.want)) this.onEvent(e);
      setHum(Math.min(3, g.targets.filter((t) => t.charge > 0).length));
    } else setHum(0);
    this.shown += (g.score - this.shown) * Math.min(1, real * 12);
    this.tScore.setText(Math.round(this.shown).toLocaleString('fr-FR'));
    this.tMult.setText(g.mult > 1 ? `×${g.mult}` : '').setX(this.tScore.x + this.tScore.width + 8 * this.L.u).setColor(spectrumText(g.mult));
    const best = loadBest(this.daily ? this.dayKey() : undefined);
    this.tBest.setText(`${this.daily ? 'jour' : 'record'} ${best.toLocaleString('fr-FR')}`);
    this.juice.update(real);
    this.draw(now);
  }

  draw(now) {
    const { L, g } = this;
    const danger = Math.max(0, 1 - (now - this.escapeFlash) / 450);
    drawField(this.gField, L, CONFIG, g.t < g.hotUntil ? g.hot : null, now, danger);
    this.gObj.clear();
    for (const b of g.blocks) drawBlock(this.gObj, L, b);
    for (const t of g.targets) drawTarget(this.gObj, L, CONFIG, t, now);
    const off = g.t < g.offUntil;
    if (this.wasOff && !off && this.state === 'play') beamBackSound();
    this.wasOff = off;
    drawBeam(this.gBeam, L, CONFIG, this.state === 'title' || g.choice ? [] : g.beam, g.aim, now, g.heat, off);
    this.drawBonuses();
    this.upg.draw();
    this.gHud.clear();
    drawLives(this.gHud, L, L.fx + L.fw / 2 + 20 * L.u, L.hudY + L.hudH / 2, g.lives, Math.max(CONFIG.LIVES, g.lives));
  }

  toggleMute() {
    setMuted(!isMuted());
    this.tMute.setText(isMuted() ? 'Son : non' : 'Son : oui');
    if (!isMuted()) chime(0);
  }

  /** Pause (onglet caché) : rien ne bouge jusqu'au prochain tap. */
  setPaused(on) {
    this.paused = on;
    this.tweens.killTweensOf(this.tHint);
    this.tHint.setText(on ? 'Pause : touche pour reprendre' : '').setAlpha(on ? 1 : 0);
  }

  /** Touche une carte d'amélioration (0 ou 1) et relance le jeu. */
  choose(i) {
    const id = this.g.choice?.[i];
    if (!id) return;
    applyUpgrade(this.g, id);
    this.upg.hide();
    chime(5);
  }

  /** Bonus actifs en haut à gauche de la vitre, avec une barre de temps ; éclair doré quand on en gagne un. */
  drawBonuses() {
    const { L, g } = this, u = L.u, h = this.gHud;
    const act = this.state === 'play' ? Object.entries(g.bonus).filter(([, until]) => until > g.t) : [];
    this.tBonus.setText(act.map(([k]) => BONUSES[k].name).join('\n'));
    if (act.length) h.fillStyle(0xffffff, 0.85).fillRoundedRect(this.tBonus.x - 6 * u, this.tBonus.y - 4 * u, Math.max(this.tBonus.width, 70 * u) + 12 * u, this.tBonus.height + 10 * u, 6 * u)
      .lineStyle(2 * u, INK.lead, 1).strokeRoundedRect(this.tBonus.x - 6 * u, this.tBonus.y - 4 * u, Math.max(this.tBonus.width, 70 * u) + 12 * u, this.tBonus.height + 10 * u, 6 * u);
    act.forEach(([k, until], i) => {
      const left = (until - g.t) / (BONUSES[k].time * g.mods.bonusTime), y = this.tBonus.y + (i + 1) * this.tBonus.height / act.length - 2 * u;
      h.fillStyle(INK.gold, 1).fillRect(this.tBonus.x, y, 70 * u * left, 3 * u);
    });
    const f = Math.max(0, 1 - (this.time.now - (this.flashAt || -1e9)) / 350);
    if (f > 0) h.fillStyle(0xffffff, 0.55 * f).fillRect(L.fx, L.fy, L.fw, L.fh);
  }

  onEvent(e) {
    const L = this.L, mid = (y) => toScreen(L, CONFIG.W / 2, y);
    if (e.type === 'kill') {
      const p = toScreen(L, e.x, e.y), col = e.kind === 'gold' ? INK.gold : e.kind === 'prism' ? INK.amethyst : SPECTRUM[Math.min(5, e.bounce)];
      this.juice.feedback(e.bounce >= 3 ? 'large' : e.bounce >= 1 ? 'medium' : 'small', p.x, p.y, col);
      this.juice.burst(p.x, p.y, INK.blue, 4);
      (this.volley ||= []).push(e);
      killSound(e.bounce, this.volley.length - 1);
    } else if (e.type === 'volley') {
      // un seul texte par instant : le total, posé au milieu des gemmes brisées (plus de pile de « +800 »)
      const v = this.volley || [], top = Math.max(...v.map((k) => k.bounce), 0);
      const x = v.reduce((s, k) => s + k.x, 0) / (v.length || 1), y = v.reduce((s, k) => s + k.y, 0) / (v.length || 1);
      const p = toScreen(L, x, Math.max(y, 90));
      this.juice.pop(p.x, p.y, `+${e.points.toLocaleString('fr-FR')}`, spectrumText(top), 18 + 3 * Math.min(5, top) + (e.count > 1 ? 4 : 0));
      if (e.count > 1) {
        const q = mid(CONFIG.H * 0.3);
        this.juice.pop(q.x, q.y, `Enfilade ×${Math.min(CONFIG.VOLLEY_MAX, 2 ** (e.count - 1))}`, spectrumText(4), 28, 600);
        this.juice.feedback('large', q.x, q.y, SPECTRUM[4]);
      }
      this.volley = [];
    } else if (e.type === 'streak' && e.mult > 1) {
      this.tweens.add({ targets: this.tMult, scale: { from: 1.6, to: 1 }, duration: 260, ease: 'Back.easeOut' });
    } else if (e.type === 'escape') {
      const p = toScreen(L, e.x, CONFIG.ESCAPE_Y);
      this.juice.feedback('medium', p.x, p.y, INK.danger);
      this.juice.trauma = Math.min(1, this.juice.trauma + 0.3);
      this.escapeFlash = this.time.now;
      escapeSound();
      // une vie se brise dans la barre du haut
      const L2 = this.L; this.juice.burst(L2.fx + L2.fw / 2 + 20 * L2.u + (this.g.lives - (Math.max(CONFIG.LIVES, this.g.lives + 1) - 1) / 2) * 18 * L2.u, L2.hudY + L2.hudH / 2, SPECTRUM[2], 10);
    } else if (e.type === 'life') {
      const p = toScreen(L, e.x, e.y);
      this.juice.pop(p.x, p.y - 30 * L.u, '+1 vie', INK.goldCss, 24, 600);
      chime(0);
    } else if (e.type === 'fan') {
      const p = mid(CONFIG.H * 0.42);
      this.juice.pop(p.x, p.y, 'Éventail : 3 rayons', '#6b3fcf', 24, 700);
      this.juice.feedback('large', toScreen(L, e.x, e.y).x, toScreen(L, e.x, e.y).y, INK.amethyst);
      chime(2);
    } else if (e.type === 'hot') {
      const p = mid(CONFIG.H * 0.62);
      this.juice.pop(p.x, p.y, `Mur ${WALL_NAME[e.wall]} doré : rebond ×4`, INK.goldCss, 20, 900);
      chime(1);
    } else if (e.type === 'wave') {
      const p = mid(CONFIG.H * 0.16);
      this.juice.pop(p.x, p.y, 'Une rangée arrive : aligne-les', INK.leadCss, 20, 900);
    } else if (e.type === 'overheat') {
      const m = toScreen(L, CONFIG.MIRROR_X, CONFIG.MIRROR_Y);
      this.juice.burst(m.x, m.y, 0xb7bcc6, 14);
      this.juice.pop(m.x, m.y - 90 * L.u, 'Miroir trop chaud : bouge-le !', INK.dangerCss, 18, 900);
      this.juice.trauma = Math.min(1, this.juice.trauma + 0.25);
      overheatSound();
    } else if (e.type === 'smoke') {
      const p = toScreen(L, e.x, e.y);
      this.juice.burst(p.x, p.y, 0x4a4f5c, 22);
      this.juice.burst(p.x, p.y, 0xb7bcc6, 12);
      this.juice.pop(p.x, p.y, 'Fumée : rayon éteint', INK.leadCss, 20, 700);
      this.juice.trauma = Math.min(1, this.juice.trauma + 0.35);
      smokeSound();
    } else if (e.type === 'bonus') {
      const p = toScreen(L, e.x, e.y);
      this.juice.feedback('large', p.x, p.y, INK.gold);
      this.juice.pop(p.x, p.y, BONUSES[e.key].name, INK.goldCss, 24, 800);
      this.flashAt = this.time.now;
      chime(3);
    } else if (e.type === 'choice') {
      this.upg.show(e.options);
      chime(4);
    } else if (e.type === 'over') {
      this.state = 'over';
      this.canRestartAt = this.time.now + 700; // évite de relancer par un tap involontaire
      const record = saveBest(this.g.score, this.daily ? this.dayKey() : undefined);
      overSound();
      this.showCard(record);
    }
  }
}
