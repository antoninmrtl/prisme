# PRISME — brief du prototype 3

QUESTION :   Chercher un rebond sur les murs (risqué, ×2 par rebond) au lieu de viser tout droit est-il une vraie décision amusante ?
VERBE :      Glisser le doigt : le rayon part du miroir vers le doigt.
JETABLE :    oui. Seules les règles (`src/core/`) pourraient resservir.
TEMPS :      une session de construction, puis 10 parties d'Antonin.

## Règles testées
- Un laser arrive du mur gauche sur un miroir en bas au centre. Le rayon renvoyé part vers le doigt (miroir limité à 720°/s).
- Le rayon rebondit sur les 4 murs (4 rebonds max), traverse les cibles et s'arrête sur les barres grises.
- Une cible tenue 0,3 s dans le rayon est détruite : 10 × 2^rebonds (10, 20, 40, 80, 160).
- Plusieurs cibles détruites au même instant (enfilade) : le total est encore doublé par cible en plus.
- Cibles et barres tombent de plus en plus vite. Une cible qui passe la ligne rouge coûte une vie ; 3 vies.

## Simulation avant le rendu (`node tools/simulate.js`, 100 parties par stratégie, robot qui change d'avis toutes les 0,25 s)
| Stratégie | Score moyen | Durée | Cibles |
|---|---|---|---|
| Ne rien faire | 59 | 27 s | 6 |
| Balayer sans viser | 509 | 30 s | 8 |
| Viser tout droit la plus basse | 1 356 | 89 s | 74 |
| Chercher les rebonds | 24 049 | 146 s | 154 |
| Rebonds, mais sauver les basses | 34 411 | 184 s | 218 |

Résultat : chercher les rebonds rapporte **×18 à ×25** et fait aussi tenir plus longtemps. Même écart avec un robot plus lent (0,5 s : 1 677 contre 26 923).
À surveiller : le robot parfait fait surtout des rebonds ×16 (4 rebonds). Un humain trouvera-t-il ces angles ? Si c'est trop dur, baisser `MAX_BOUNCE` ou monter `TARGET_R` dans `src/core/config.js`.

## Signaux
GARDER SI :
- sans explication, Antonin essaie un rebond dans ses 3 premières parties ;
- il est content quand un rayon coloré à 3-4 rebonds détruit une cible ;
- il relance une partie pour battre son record.
JETER SI :
- il vise toujours tout droit (le rebond est trop dur à trouver) ;
- le doigt cache le rayon sur iPhone ;
- l'écran est illisible quand le rayon fait 4 rebonds au milieu des cibles.
RÉGLER SI : une seule valeur gêne → une ligne de `src/core/config.js`.

## Game feel (skill `game-feel` de claude-kit)
Couleur du rayon par rebond (blanc, cyan, violet, rose, or), halo qui pulse, cibles qui tremblent et se remplissent pendant la charge, éclats, « +40 » qui saute, secousse qui monte avec le nombre de rebonds, arrêt sur image pour les gros coups, ligne rouge qui clignote et secousse quand une cible s'échappe, notes qui montent avec les rebonds, bourdonnement du rayon.

## Vérifications faites (2026-12-03)
- Partie complète pilotée par script : destructions, enfilades, évasions, fin, record, rejouer. Aucune erreur console, aucune requête hors du jeu.
- Mise en page à 320×568, 390×844 et 1280×720 : aucun texte hors du terrain ni de l'écran.
- Pas encore testé au doigt sur un vrai iPhone.

## Résultat
RÉSULTAT : (à remplir après les 10 parties d'Antonin)
