# Progression

Note de reprise du projet : une nouvelle session doit pouvoir repartir **uniquement avec ce fichier**.
Plan de référence : `docs/mvp-plan.md`. Décisions : `docs/decisions.md`. Backlog : `docs/backlog.md`.
Récapitulatifs de lot : `docs/lots/lot-<n>.md`.

Maquettes : présentes en local dans `docs/mockups/`, mais **hors du dépôt** (`.gitignore`, voir D-001).

## En cours

Lot 5 — Blocs · branche `feat/lot-5-blocks` (créée depuis `feat/lot-4-today`, D-012) · démarré le 2026-12-01

### Étapes

- [x] 1. Domaine des blocs (`features/blocks/domain.ts`) : temps écoulé calculé depuis les horodatages, format du chrono, statuts, transitions (démarrer, pause, reprendre, terminer, rouvrir), tri du carrousel, dernière note, temps corrigé (pas de 5 min, ≥ 0), bloc d'un jour précédent encore en cours.
- [x] 2. Accès aux données et hooks : sessions du jour, bloc en cours (tous jours), dernières notes ; mutations optimistes avec mises à jour conditionnelles (conflits entre appareils détectés), bascule « un seul en cours » (pause puis démarrage).
- [x] 3. Carte de bloc et feuille « Terminer » (temps modifiable, champs de note, chrono qui continue) ; hook `useNow`.
- [x] 4. Carrousel dans Aujourd'hui (défilement avec accroche, points, précédent / suivant, calé sur le bloc en cours), confirmation de bascule, bandeau « bloc d'un jour précédent encore en cours », jauge avec les blocs faits.
- [x] 5. Relecture, documentation, récapitulatif `docs/lots/lot-5.md`.

### Critères d'acceptation

- [ ] Je démarre un bloc : le chrono tourne. Je verrouille le téléphone 5 minutes : au retour, le temps est juste.
- [ ] Pause, puis reprise : le temps cumulé est conservé.
- [ ] Je démarre un 2e bloc : confirmation, puis le 1er est en pause et le 2e tourne.
- [ ] Je termine un bloc avec note : je corrige le temps, je saisis « Où j'en suis » et je valide. Le bloc passe en « Fait », en fin de carrousel, et compte dans la jauge s'il est minimum.
- [ ] Le lendemain, la carte du bloc affiche la note de la veille, avec « Hier ».
- [ ] Bloc laissé en cours avant minuit : le bandeau apparaît le lendemain et je peux le terminer.
- [ ] Démarré sur le téléphone, je le vois en cours sur le PC avec le bon temps.

### Prochaine étape précise

Lot 5 livré (récap `docs/lots/lot-5.md`, recette en attente). Démarrer le Lot 6 (Capture et « Juste aujourd'hui ») sur `feat/lot-6-capture`, créée depuis `feat/lot-5-blocks` (D-012).

### Points en suspens

- Recettes des Lots 2 à 5 par le propriétaire ; merger dans `main` dans l'ordre.

## Lots terminés

- Lot 5 — Blocs — livré le 2026-12-01, recette en attente — voir docs/lots/lot-5.md
- Lot 4 — Aujourd'hui (tâches, jauge, notes) — livré le 2026-12-01, recette en attente — voir docs/lots/lot-4.md
- Lot 3 — Profils et semaine type — livré le 2026-12-01, recette en attente — voir docs/lots/lot-3.md
- Lot 2 — Items — livré le 2026-12-01, recette en attente — voir docs/lots/lot-2.md
- Lot 1 — Fondations applicatives et shell — terminé le 2026-12-01 — voir docs/lots/lot-1.md
- Lot 0 — Socle — fait avant le 2026-12-01 (connexion, routes protégées, PWA, Vercel).
