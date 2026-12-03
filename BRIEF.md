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

## v0.2 (2026-12-03) : 6 fonctionnalités d'un testeur d'idées + visuel
Le testeur d'idées (agent Sonnet) a proposé 10 idées ; codées : ses 6 premières.
| Fonctionnalité | Règle |
|---|---|
| Série | chaque gemme brisée avec rebond, moins de 2,5 s après la précédente : multiplicateur +1 (×5 max). Un tir tout droit le remet à ×1, une évasion le divise par 2 |
| Mur doré | toutes les 15 s, un mur (gauche, droit ou haut) devient doré 8 s : un rebond dessus compte double (×4) |
| Gemme dorée | 1 sur 14 (au plus une par 30 s), plus lente : brisée avec 2 rebonds ou plus, elle rend une vie (4 max) |
| Partie du jour | même suite de gemmes pour tout le monde ce jour-là (graine AAAAMMJJ), record du jour séparé |
| Rangée | toutes les 25 s (après 30 s), 5 gemmes alignées tombent ensemble, plus lentement |
| Cristal-prisme | toutes les 30 s, un triangle violet : brisé, il ouvre le rayon en éventail de 3 branches pendant 5 s |

Simulation refaite, avec la difficulté qui monte plus vite (apparitions 0,42 s, vitesse 140, en 100 s) pour garder des parties de 1 à 3 min :
| Stratégie | Score moyen | Durée |
|---|---|---|
| Ne rien faire | 403 | 26 s |
| Balayer sans viser | 1 475 | 29 s |
| Viser tout droit | 5 375 | 74 s |
| Chercher les rebonds | 208 903 | 115 s |
| Rebonds + sauver les basses | 256 066 | 131 s |
Les rebonds gagnent toujours (×40). Visuel : voir `DA.md` (vitrail en plein jour, rayon en ruban de verre serti de plomb).
Vérifié : les 6 fonctionnalités se déclenchent dans une partie scriptée, la Partie du jour est identique d'une partie à l'autre, carte titre/fin et boutons de 44 px dans l'écran à 320×568, 390×844 et 1280×720, aucune erreur. Le rendu en mouvement n'a pas pu être capturé (aperçu en arrière-plan) : à regarder en jouant.

## v0.3 (2026-12-03) : contre le « laser fixe » + contenu
Problème vu par Antonin : un laser immobile en zigzag balaie toute la vitre, plus besoin de jouer.
- **Surchauffe** : un miroir qui ne bouge pas de plus de 6° pendant 1,2 s chauffe (il rougit, jauge autour) ; 1,8 s plus tard le rayon s'éteint 1,6 s.
- **Gemme fumée (malus)** : brisée, elle éteint le rayon 1,4 s et casse la série. Un laser fixe finit toujours par en toucher.
- **Gemme dure** (double sertissage) : 2,5 fois plus longue à briser, vaut ×4. **Gemme double** (fêlée) : se brise en 2 éclats rapides.
- **Bulle bonus** (étoile dorée) : Rayon large, Ralenti, +2 rebonds ou Miroir froid, quelques secondes (affichés en haut à gauche avec une barre).
- **Améliorations** : à 25 s puis toutes les 30 s, le jeu s'arrête et propose 2 cartes parmi 7 (Rayon vif, Rebond de plus, Vitre neuve, Longue série, Bonus tenaces, Miroir d'argent, Mur doré long).
- **Animations** : gemmes qui apparaissent d'un saut, rais de soleil qui glissent sur la vitre, miroir qui rougit et clignote, éclair doré pour un bonus, vie qui se brise dans la barre, cartes qui glissent.
- Code rangé : `core/beam.js` (rayon), `core/gems.js` (une ligne par gemme), `core/upgrades.js`, `scenes/upgradeView.js`.

Simulation (60 parties, robot qui prend toujours la 1re carte) :
| Stratégie | Score moyen | Durée |
|---|---|---|
| Laser fixe (meilleur angle, 160°) | 19 211 | 44 s |
| Viser tout droit | 3 712 | 58 s |
| Chercher les rebonds | 510 164 | 132 s |
| Rebonds + sauver les basses | 599 090 | 142 s |
Le laser fixe meurt en ~40 s avec 25 à 300 fois moins de points.

## v0.4 (2026-12-03) : corrections du testeur critique (Sonnet, 7/10)
1. Début trop dur → vitesse de départ 40 (au lieu de 50), apparitions 1,7 s, 1re amélioration à 20 s.
2. Surchauffe contournable en frétillant de 7° → « immobile » = moins de 25° parcourus sur ~1,5 s.
3. Partie du jour qui divergeait après le 1er bonus → deux hasards : apparitions (même pour tous) et bonus/cartes.
4. « Vitre neuve » proposée avec les vies pleines → plus proposée dans ce cas.
5. Le tap sur une carte faisait tourner le miroir → plus maintenant.
6. Bonus actifs peu lisibles → 15 px dans un cartouche blanc.
7. Pendant le choix, le rayon disparaît (on voit que le jeu est arrêté).
8. Onglet caché → pause, un tap pour reprendre.

Simulation (60 parties) : ne rien faire 31 s ; balayer 35 s ; tout droit 3 424 pts en 61 s ; laser fixe au mieux 13 654 pts en 45 s ; frétiller 11 000 à 24 000 pts en ~50 s ; rebonds 984 000 à 1 024 000 pts en 162-169 s.
À surveiller : viser tout droit lentement fait chauffer le miroir (6,6 surchauffes par partie) ; si Antonin trouve ça injuste, monter HEAT_START.

## v0.5 (2026-12-03) : 2e testeur critique (Sonnet, 7/10, les 8 corrections v0.4 confirmées)
- Surchauffe qui punissait le débutant → pas de chauffe avant 15 s ; chauffe après 3 s immobile, rayon éteint 2,5 s plus tard.
- Frétillement → « immobile » = rester dans une fourchette de 15° (qui se resserre de 10°/s) : frétiller chauffe aussi.
- Scores délirants (jusqu'à 1 million) → enfilade plafonnée à ×8.
- Son : bouton « Son : oui/non » sur la carte (touche M), retenu d'une partie à l'autre ; pause avec P ou Échap, et quand la fenêtre perd le focus.
- Sons distincts : surchauffe (sifflement), fumée (coup sourd), rayon qui se rallume (petite montée).
- PC 16:9 : côtés en vitrail décoratif pâle, cartes d'amélioration plus larges et plus lisibles.
- Début plus vivant : apparitions 1,2 s, vitesse 50. Carte de fin : « meilleur coup ×16 ». Plus de ×5 qui reste affiché à la fin.
Pas fait : objectif du jour, partage (idées du testeur pour la rejouabilité).

Simulation (60 parties) : ne rien faire 25 s ; tout droit 4 690 pts en 56 s ; laser fixe ou frétillement au mieux ~30 000 pts en ~45 s ; rebonds 344 000 à 1 051 000 pts en 109-158 s.

## Résultat
RÉSULTAT : (à remplir après les 10 parties d'Antonin)
