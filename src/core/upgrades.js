// Améliorations proposées pendant la partie : le jeu s'arrête, 2 cartes, le joueur en touche une.
// Chaque amélioration change g.mods ; elles se cumulent (max = nombre de prises possibles).
export const UPGRADES = [
  { id: 'charge', name: 'Rayon vif', desc: 'Les gemmes se brisent 20 % plus vite', max: 3, apply: (g) => { g.mods.charge *= 0.8; } },
  { id: 'bounce', name: 'Rebond de plus', desc: 'Le rayon rebondit une fois de plus', max: 2, apply: (g) => { g.mods.maxBounce += 1; } },
  { id: 'life', name: 'Vitre neuve', desc: 'Une vie en plus', max: 9, apply: (g) => { g.lives = Math.min(g.cfg.LIVES_MAX + 1, g.lives + 1); } },
  { id: 'streak', name: 'Longue série', desc: 'Série jusqu\'à ×7, et 1 s de plus pour l\'entretenir', max: 1, apply: (g) => { g.mods.streakMax += 2; g.mods.streakGap += 1; } },
  { id: 'bonus', name: 'Bonus tenaces', desc: 'Les bonus durent 50 % plus longtemps', max: 2, apply: (g) => { g.mods.bonusTime *= 1.5; } },
  { id: 'cool', name: 'Miroir d\'argent', desc: 'Le miroir chauffe 2 fois moins vite', max: 1, apply: (g) => { g.mods.heat *= 0.5; } },
  { id: 'gold', name: 'Mur doré long', desc: 'Le mur doré brille 2 fois plus longtemps', max: 1, apply: (g) => { g.mods.hotFor *= 2; } },
];

/** Deux améliorations au hasard parmi celles qui ne sont pas au maximum. */
export function offerUpgrades(g) {
  const pool = UPGRADES.filter((u) => (g.taken[u.id] || 0) < u.max && !(u.id === 'life' && g.lives >= g.cfg.LIVES_MAX));
  const out = [];
  while (out.length < 2 && pool.length) out.push(pool.splice(Math.floor(g.luck() * pool.length), 1)[0].id);
  return out;
}

export function applyUpgrade(g, id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u) return;
  u.apply(g);
  g.taken[id] = (g.taken[id] || 0) + 1;
  g.choice = null;
}
