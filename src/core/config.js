// Tous les réglages de PRISME. Une valeur gêne → on change une ligne ici, puis `node tools/simulate.js`.
export const CONFIG = {
  W: 600, H: 1000,            // terrain logique (unités du monde)
  MIRROR_X: 300, MIRROR_Y: 945, // le miroir, en bas au centre ; le laser arrive du mur gauche
  AIM_MIN: 8, AIM_MAX: 172,   // angles permis (degrés, 90 = tout droit vers le haut)
  TURN: 720,                  // vitesse max du miroir (degrés/s) : même limite pour le joueur et les robots
  MAX_BOUNCE: 4,              // rebonds sur les murs avant que le rayon s'éteigne
  BEAM_LEN: 3200,             // longueur totale du rayon

  TARGET_R: 30,               // rayon d'une cible
  CHARGE: 0.3,                // s de rayon continu pour détruire une cible
  BASE_POINTS: 10,            // × 2^rebonds : 10, 20, 40, 80, 160
  ESCAPE_Y: 880,              // une cible qui passe cette ligne s'échappe : une vie en moins
  LIVES: 3,

  SPAWN_START: 1.2, SPAWN_END: 0.5,  // s entre deux cibles, de la 1re seconde à RAMP secondes
  SPEED_START: 50, SPEED_END: 140,  // vitesse de chute des cibles
  DRIFT: 40,                         // dérive latérale max
  RAMP: 120,                         // s pour passer de START à END

  BLOCK_EVERY: 3.5,           // s entre deux barres grises (elles arrêtent le rayon)
  BLOCK_W: 170, BLOCK_H: 26,
  BLOCK_FROM: 6,              // première barre après 6 s

  // Série : chaque destruction avec rebond, moins de STREAK_GAP s après la précédente, monte le multiplicateur
  STREAK_GAP: 2.5, STREAK_MAX: 5,
  // Mur brillant : un mur (gauche, droite ou haut) brille ; un rebond dessus compte double (1 fois par rayon)
  HOT_EVERY: 15, HOT_FOR: 8, HOT_FROM: 10,
  // Cible dorée : détruite avec 2 rebonds ou plus, elle rend une vie
  GOLD_CHANCE: 1 / 14, GOLD_GAP: 30, GOLD_SLOW: 0.7, LIVES_MAX: 4, GOLD_MIN_BOUNCE: 2,
  // Cristal-prisme : détruit, il ouvre le rayon en éventail de 3 branches
  PRISM_EVERY: 30, PRISM_FROM: 20, FAN_FOR: 5, FAN_SPREAD: 14,
  // Banc : une ligne de cibles arrive d'un coup
  WAVE_EVERY: 25, WAVE_FROM: 30, WAVE_N: 5, WAVE_GAP: 100, WAVE_SLOW: 0.75,

  // Surchauffe : un miroir qui ne bouge pas de plus de HEAT_DEG pendant HEAT_START s chauffe ;
  // plein au bout de HEAT_TIME s de plus → le rayon s'éteint OVERHEAT_OFF s. (Empêche le « laser fixe ».)
  // « Immobile » = le miroir reste dans une fourchette de HEAT_DEG degrés (fourchette qui se resserre de
  // HEAT_SHRINK °/s) : un frétillement de quelques degrés compte comme immobile. Pas de chauffe avant HEAT_FROM s.
  HEAT_DEG: 15, HEAT_SHRINK: 10, HEAT_FROM: 15, HEAT_START: 3, HEAT_TIME: 2.5, HEAT_COOL: 0.7, OVERHEAT_OFF: 1.6,
  SMOKE_OFF: 1.4,             // gemme fumée brisée : rayon éteint 1,4 s et série perdue
  SHARD_SPEED: 170,           // vitesse des éclats d'une gemme double
  WIDE_EXTRA: 22, BONUS_BOUNCE: 2, SLOW: 0.5, // effets des bonus
  VOLLEY_MAX: 8,              // plafond du bonus d'enfilade (sinon les scores explosent)
  UPGRADE_FROM: 20, UPGRADE_EVERY: 30,        // choix d'une amélioration
};
