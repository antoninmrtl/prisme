// Simulation avant le rendu : la stratégie paresseuse (viser tout droit) contre la bonne (chercher les rebonds).
// Lancer : node tools/simulate.js
import { CONFIG } from '../src/core/config.js';
import { createGame, makeRng, step, castBeam } from '../src/core/rules.js';

const DT = 1 / 60, MAX_T = 600, GAMES = 100;
const angleTo = (g, x, y) => (Math.atan2(g.cfg.MIRROR_Y - y, x - g.cfg.MIRROR_X) * 180) / Math.PI;
const danger = (g, tg) => 1 + tg.y / g.cfg.ESCAPE_Y * 3; // plus la cible est basse, plus elle presse

// Chaque robot choisit un angle toutes les REACT secondes (réaction humaine).
const strategies = {
  'Ne rien faire': () => 90,
  'Balayer sans viser': (g) => 90 + 78 * Math.sin(g.t * 2.2),
  'Viser tout droit la plus basse': (g) => {
    const list = [...g.targets].sort((a, b) => b.y - a.y);
    for (const tg of list) { const a = angleTo(g, tg.x, tg.y); if (castBeam(g, a).hits.get(tg.id) === 0) return a; }
    return list[0] ? angleTo(g, list[0].x, list[0].y) : 90;
  },
  'Chercher les rebonds': (g) => bestAngle(g, (b) => 2 ** b),
  'Rebonds, mais sauver les basses': (g) => bestAngle(g, (b, tg) => 2 ** b * (tg.y > 650 ? 20 : 1)),
};

function bestAngle(g, value) {
  let best = g.aim, bestV = -1;
  const byId = new Map(g.targets.map((t) => [t.id, t]));
  for (let a = g.cfg.AIM_MIN; a <= g.cfg.AIM_MAX; a += 1) {
    let v = 0;
    for (const [id, b] of castBeam(g, a).hits) v += value(b, byId.get(id)) * danger(g, byId.get(id));
    v -= Math.abs(a - g.aim) * 0.002; // à valeur égale, ne pas tourner pour rien
    if (v > bestV) { bestV = v; best = a; }
  }
  return best;
}

function play(name, seed, react) {
  const g = createGame(makeRng(seed), CONFIG);
  let want = 90, next = 0, volleys = 0, lives = 0;
  const bounces = [0, 0, 0, 0, 0, 0];
  while (!g.over && g.t < MAX_T) {
    if (g.t >= next) { want = strategies[name](g); next = g.t + react; }
    for (const e of step(g, DT, want)) { if (e.type === 'kill') bounces[e.bounce]++; if (e.type === 'life') lives++; if (e.type === 'volley' && e.count > 1) volleys++; }
  }
  return { score: g.score, time: g.t, kills: g.destroyed, bounces, volleys, lives, mult: g.bestMult };
}

const react = Number(process.argv[2]) || 0.25;
console.log(`${GAMES} parties par stratégie, le robot change d'avis toutes les ${react} s\n`);
console.log('Stratégie                          | Score moyen | Durée  | Cibles | Puissance 0..5         | Enfil. | Vies+ | Série max');
for (const name of Object.keys(strategies)) {
  const r = Array.from({ length: GAMES }, (_, i) => play(name, 1000 + i, react));
  const avg = (f) => r.reduce((s, x) => s + f(x), 0) / GAMES;
  const b = [0, 1, 2, 3, 4, 5].map((i) => avg((x) => x.bounces[i]).toFixed(0)).join('/');
  console.log(`${name.padEnd(34)} | ${avg((x) => x.score).toFixed(0).padStart(11)} | ${avg((x) => x.time).toFixed(0).padStart(4)} s | ${avg((x) => x.kills).toFixed(0).padStart(6)} | ${b.padEnd(22)} | ${avg((x) => x.volleys).toFixed(1).padStart(6)} | ${avg((x) => x.lives).toFixed(1).padStart(5)} | ${avg((x) => x.mult).toFixed(1)}`);
}
