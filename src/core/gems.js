// Les sortes de gemmes : une ligne par sorte. Ajouter une sorte = une ligne ici + son dessin dans art.js.
//   r : rayon ; charge : × temps de charge ; points : × points ; hurts : une évasion coûte une vie ;
//   from : apparaît après N s ; chance : probabilité à chaque apparition (sinon verre).
export const GEMS = {
  glass:  { r: 30, charge: 1,   points: 1, hurts: true,  from: 0,  chance: 0 },
  hard:   { r: 34, charge: 2.5, points: 4, hurts: true,  from: 15, chance: 0.1 },  // gemme dure : 2,5 fois plus longue à briser, vaut ×4
  split:  { r: 30, charge: 1,   points: 1, hurts: true,  from: 25, chance: 0.08 }, // gemme double : se brise en 2 éclats rapides
  shard:  { r: 18, charge: 0.6, points: 1, hurts: true,  from: Infinity, chance: 0 }, // éclat né d'une gemme double
  smoke:  { r: 30, charge: 1,   points: 0, hurts: false, from: 18, chance: 0.08 }, // MALUS gemme fumée : brisée, elle éteint le rayon
  bonus:  { r: 26, charge: 1,   points: 1, hurts: false, from: 10, chance: 0.06 }, // bulle bonus : donne un pouvoir quelques secondes
  gold:   { r: 30, charge: 1,   points: 2, hurts: true,  from: 0,  chance: 0 },    // tirée à part (voir rules.js)
  prism:  { r: 30, charge: 1,   points: 2, hurts: false, from: 0,  chance: 0 },    // tirée à part
};

// Pouvoirs donnés par une bulle bonus (durée de base en s ; l'amélioration « bonus » l'allonge).
export const BONUSES = {
  wide:   { name: 'Rayon large', time: 7 },   // les gemmes se touchent de plus loin
  slow:   { name: 'Ralenti', time: 6 },       // tout tombe 2 fois moins vite
  bounce: { name: '+2 rebonds', time: 8 },    // le rayon rebondit 2 fois de plus
  frost:  { name: 'Miroir froid', time: 8 },  // pas de surchauffe
};

/** Tire la sorte d'une nouvelle gemme ordinaire. */
export function pickKind(t, rng) {
  let x = rng();
  for (const [kind, gm] of Object.entries(GEMS)) {
    if (!gm.chance || t < gm.from) continue;
    if (x < gm.chance) return kind;
    x -= gm.chance;
  }
  return 'glass';
}
