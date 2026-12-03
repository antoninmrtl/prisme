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

  SPAWN_START: 1.5, SPAWN_END: 0.6, // s entre deux cibles, de la 1re seconde à RAMP secondes
  SPEED_START: 50, SPEED_END: 120,  // vitesse de chute des cibles
  DRIFT: 40,                         // dérive latérale max
  RAMP: 120,                         // s pour passer de START à END

  BLOCK_EVERY: 3.5,           // s entre deux barres grises (elles arrêtent le rayon)
  BLOCK_W: 170, BLOCK_H: 26,
  BLOCK_FROM: 6,              // première barre après 6 s
};
