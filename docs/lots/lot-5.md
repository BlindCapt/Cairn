# Lot 5 — Blocs

## En bref

Les blocs du profil du jour apparaissent en haut d'Aujourd'hui, dans un carrousel. On les démarre, met en pause, reprend et termine ; le chrono est toujours juste, même après une mise en veille ou d'un appareil à l'autre, car il est recalculé à partir des heures enregistrées. En terminant, on peut corriger le temps et saisir sa note de reprise, qui s'affiche sur la carte les jours suivants (« Hier »). Un seul bloc tourne à la fois, et un bloc oublié la veille est signalé par un bandeau.

## Ce qui a été fait

- **Règles des blocs** (`features/blocks/domain.ts`) : temps écoulé = temps enregistré + (maintenant − reprise) si en cours, format du chrono, statuts écrits (« À faire », « En cours », « En pause », « Fait »), transitions (démarrer, pause, reprendre, terminer, rouvrir), correction du temps par pas de 5 min jusqu'à 0, tri du carrousel, dernière note, bloc d'un jour précédent encore en cours.
- **Données** : sessions du jour (désormais partagées avec la jauge d'Aujourd'hui), session en cours (tous jours), dernières notes ; actions optimistes avec retour arrière ; écritures conditionnelles qui détectent un changement fait sur un autre appareil, un double démarrage ou un second bloc en cours (message calme, écran rechargé).
- **Carte de bloc** : niveau, durée indicative, statut, chrono en direct (non annoncé chaque seconde aux lecteurs d'écran), temps total une fois fait, dernière note avec sa date, actions selon l'état. Hook partagé `useNow`.
- **Feuille « Terminer »** : temps qui continue de tourner, « − 5 min » / « + 5 min », champs de note, note conservée d'un bloc rouvert ; la saisie reste en cas d'échec.
- **Carrousel** en haut d'Aujourd'hui : défilement avec accroche, points, boutons précédent / suivant, calé sur le bloc en cours ; blocs non faits dans l'ordre du profil, puis blocs faits.
- **Bascule** « un seul en cours » : confirmation (« « X » est en cours — il sera mis en pause »), puis pause de l'autre et démarrage de celui-ci, dans cet ordre.
- **Bandeau** « Un bloc d'hier est toujours en cours : « X » » avec « Terminer » (même feuille, temps à corriger) ; la session reste sur son jour de départ.
- **Jauge** : un bloc minimum fait compte aussitôt.
- Correctif transverse reporté sur les branches des Lots 2 à 4 : le retour automatique du réseau au démarrage hors ligne pouvait être manqué (et rendait un test intermittent).

## À savoir

- **Décisions prises seul** (`docs/decisions.md`) :
  - D-027 : horodatages écrits par l'appareil (pas de migration en v0.1) et écritures conditionnelles contre les conflits entre appareils.
  - D-028 : les actions attendent de connaître le bloc en cours ; garde contre le double tap.
  - D-029 : feuille « Terminer » (temps qui suit le chrono jusqu'à correction, note facultative sans confirmation, « Rouvrir » seulement le jour même).
  - D-030 : carrousel à toutes les largeurs (la grille PC de la maquette est prévue en v0.3).
- **Branches** : `feat/lot-5-blocks` part de `feat/lot-4-today` (D-012). Ordre de merge : 2, 3, 4, 5.
- **Écarts avec le plan** : aucun. Horodatages côté appareil plutôt que serveur (D-027, sans migration).
- **Limites connues** : écart d'horloge entre appareils (quelques secondes, B-13) ; bascule en deux écritures (B-14) ; un bloc resté en cours depuis la veille et présent aujourd'hui (B-15).
- **Nouvelles dépendances** : aucune.

## Tests

- **68 tests ajoutés** (449 au total).
- Couverts : temps écoulé (veille de 40 min et de 9 h, pause, horloge en retard), formats, statuts, transitions et cumul pause / reprise, temps corrigé à 0, tri, dernière note (jours, sans note, autre bloc, futur, aujourd'hui une fois fait), sessions d'un jour précédent ; écritures conditionnelles et conflits (changement ailleurs, autre bloc en cours, double création) ; optimisme et retour arrière (une pause qui échoue ne s'affiche jamais) ; ordre « pause puis démarrage » ; carte (chrono en direct, après veille, pause, fait, dernière note « Hier », boutons désactivés) ; feuille (chrono qui continue, pas de 5 min, 0, note conservée, échec) ; carrousel (ordre, démarrage, bascule et annulation, pause / reprise, fin avec note puis passage en fin, rouvrir, « Hier », conflit, échec réseau, double tap) ; bandeau (fin d'un bloc d'hier) ; Aujourd'hui (bloc minimum fait compté dans la jauge).
- **Non couvert automatiquement** : vraie mise en veille du téléphone, deux appareils réels, défilement tactile et accroche du carrousel.

## Recette à faire (sur téléphone + PC)

Prérequis : un profil du jour avec 2 blocs (dont un minimum avec un champ de note « Où j'en suis »).

- [ ] **Démarrer** un bloc → le chrono tourne. Verrouiller le téléphone 5 minutes → au retour, le temps a avancé d'environ 5 minutes.
- [ ] **Pause** puis **Reprendre** → le temps cumulé est conservé (le temps de pause ne compte pas).
- [ ] **Deuxième bloc** : « Démarrer » sur l'autre → confirmation → le 1er passe « En pause », le 2e « En cours ».
- [ ] **Terminer avec note** : « Terminer » → « − 5 min » une ou deux fois → saisir « Où j'en suis » → « Valider » → le bloc passe « Fait », en fin de carrousel, et la jauge avance s'il est minimum.
- [ ] **Le lendemain** : la carte du bloc affiche « Dernière note · Hier » avec la note.
- [ ] **Bloc oublié** : laisser un bloc en cours avant minuit → le lendemain, le bandeau « Un bloc d'hier est toujours en cours » apparaît → « Terminer » → corriger le temps → « Valider ».
- [ ] **Deux appareils** : démarrer sur le téléphone → ouvrir le PC (ou revenir sur l'onglet) → le bloc est « En cours » avec le bon temps. Mettre en pause sur le PC → revenir sur le téléphone → « En pause ».
- [ ] **Mode avion** : « Pause » → message, le bloc reste « En cours » (jamais une fausse pause).
- [ ] **Rouvrir** un bloc fait aujourd'hui → « En pause », sa note est reprise à la prochaine fin.
- [ ] **Checklist transversale §4.4 du plan** (carrousel à 360 px, points et boutons au clavier sur PC).

## Actions manuelles requises de ma part

- Aucune (pas de migration).

## Ajouté au backlog

- B-13 : horodatages serveur et bascule atomique (migration).
- B-14 : bascule en deux écritures.
- B-15 : bloc resté en cours depuis la veille et présent aujourd'hui.

## Preview

Branche `feat/lot-5-blocks` : URL dans Vercel → _Deployments_, ou dans le statut « Vercel » du dernier commit sur GitHub.
