// Simulation avant le rendu : stratégies paresseuses contre la bonne. Lancer : node tools/simulate.js [réaction]
import { CONFIG } from '../src/core/config.js';
import { createGame, makeRng, step, castBeam } from '../src/core/rules.js';
import { applyUpgrade } from '../src/core/upgrades.js';

const DT = 1 / 60, MAX_T = 600, GAMES = 60;
const angleTo = (g, x, y) => (Math.atan2(g.cfg.MIRROR_Y - y, x - g.cfg.MIRROR_X) * 180) / Math.PI;
const danger = (g, tg) => 1 + (tg.y / g.cfg.ESCAPE_Y) * 3;

function bestAngle(g, value) {
  let best = g.aim, bestV = -Infinity;
  const byId = new Map(g.targets.map((t) => [t.id, t]));
  for (let a = g.cfg.AIM_MIN; a <= g.cfg.AIM_MAX; a += 1) {
    let v = 0;
    for (const [id, b] of castBeam({ ...g, offUntil: 0 }, a).hits) v += value(b, byId.get(id)) * danger(g, byId.get(id));
    v -= Math.abs(a - g.aim) * 0.002;
    if (v > bestV) { bestV = v; best = a; }
  }
  return best;
}
const gemValue = (b, tg) => (tg.kind === 'smoke' ? -40 : 2 ** b);

const strategies = {
  'Ne rien faire': () => 90,
  'Balayer sans viser': (g) => 90 + 78 * Math.sin(g.t * 2.2),
  'Viser tout droit la plus basse': (g) => {
    const list = g.targets.filter((t) => t.kind !== 'smoke').sort((a, b) => b.y - a.y);
    for (const tg of list) { const a = angleTo(g, tg.x, tg.y); if (castBeam({ ...g, offUntil: 0 }, a).hits.get(tg.id) === 0) return a; }
    return list[0] ? angleTo(g, list[0].x, list[0].y) : 90;
  },
  'Chercher les rebonds': (g) => bestAngle(g, gemValue),
  'Rebonds, mais sauver les basses': (g) => bestAngle(g, (b, tg) => gemValue(b, tg) * (tg.y > 650 && tg.kind !== 'smoke' ? 20 : 1)),
};
// le « laser fixe » de la capture d'Antonin : on essaie plusieurs angles et on garde le meilleur
for (const a of [20, 35, 50, 130, 145, 160]) strategies[`Laser fixe ${a}°`] = () => a;
// frétillement : laser fixe qui bouge de ±4° toutes les 0,2 s pour éviter la surchauffe
for (const a of [20, 160]) strategies[`Frétiller autour de ${a}°`] = (g) => a + (Math.floor(g.t / 0.2) % 2 ? 4 : -4);

function play(name, seed, react) {
  const g = createGame(makeRng(seed), CONFIG);
  let want = 90, next = 0;
  while (!g.over && g.t < MAX_T) {
    if (g.choice) applyUpgrade(g, g.choice[0]);
    if (g.t >= next) { want = strategies[name](g); next = g.t + react; }
    step(g, DT, want);
  }
  return { score: g.score, time: g.t, kills: g.destroyed, heat: g.overheats, smoke: g.smokes };
}

const react = Number(process.argv[2]) || 0.25;
console.log(`${GAMES} parties par stratégie, le robot change d'avis toutes les ${react} s\n`);
console.log('Stratégie                          | Score moyen | Durée  | Gemmes | Surchauffes | Fumées');
for (const name of Object.keys(strategies)) {
  const r = Array.from({ length: GAMES }, (_, i) => play(name, 1000 + i, react));
  const avg = (f) => r.reduce((s, x) => s + f(x), 0) / GAMES;
  console.log(`${name.padEnd(34)} | ${avg((x) => x.score).toFixed(0).padStart(11)} | ${avg((x) => x.time).toFixed(0).padStart(4)} s | ${avg((x) => x.kills).toFixed(0).padStart(6)} | ${avg((x) => x.heat).toFixed(1).padStart(11)} | ${avg((x) => x.smoke).toFixed(1)}`);
}
