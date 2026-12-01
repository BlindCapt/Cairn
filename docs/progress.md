# Progression

Note de reprise du projet : une nouvelle session doit pouvoir repartir **uniquement avec ce fichier**.
Plan de référence : `docs/mvp-plan.md`. Décisions : `docs/decisions.md`. Backlog : `docs/backlog.md`.
Récapitulatifs de lot : `docs/lots/lot-<n>.md`.

Maquettes : présentes en local dans `docs/mockups/`, mais **hors du dépôt** (`.gitignore`, voir D-001).

## En cours

Lot 6 — Capture et « Juste aujourd'hui » · branche `feat/lot-6-capture` (créée depuis `feat/lot-5-blocks`, D-012) · démarré le 2026-12-01

### Étapes

- [x] 1. Domaine de la Capture (`features/capture/domain.ts`) : validation du texte, transitions §6.5, tri de la Capture, regroupement des « Prévues », raccourcis de date, tâches de « Juste aujourd'hui ».
- [x] 2. Accès aux données et hooks : captures actives, faites aujourd'hui, création, planification, traité / annuler, cocher / décocher, retirer d'aujourd'hui, modifier, supprimer ; rechargement après le retour des tâches non faites.
- [x] 3. Feuille de capture rapide + bouton flottant (Aujourd'hui, Profils, Items) + raccourci `/capture?quick=1`.
- [x] 4. Écran Capture : champ d'ajout, liste à trier, actions par ligne (Aujourd'hui, Choisir une date, Traité + Annuler, Modifier, Supprimer), section « Prévues » repliée, compteur dans l'onglet.
- [x] 5. « Juste aujourd'hui » dans Aujourd'hui (cocher, décocher, retirer d'aujourd'hui), visible aussi sans profil.
- [x] 6. Relecture, documentation, récapitulatif `docs/lots/lot-6.md`.

### Critères d'acceptation

- [ ] Depuis n'importe quel écran principal, je capture une idée en moins de 3 secondes.
- [ ] Le raccourci « Capture rapide » de l'icône Android ouvre directement la saisie.
- [ ] J'envoie une capture vers Aujourd'hui : elle apparaît dans « Juste aujourd'hui ». Je la coche.
- [ ] J'envoie une capture à demain : elle apparaît dans « Prévues ». Le lendemain, elle est dans « Juste aujourd'hui ».
- [ ] Une tâche prévue hier et non faite est revenue en tête de la Capture.
- [ ] Traité, puis Annuler : la ligne revient.
- [ ] En mode avion, j'essaie d'ajouter une capture : message clair, et le texte est toujours là.

### Prochaine étape précise

Lot 6 livré (récap `docs/lots/lot-6.md`, recette en attente). Démarrer le Lot 7 (Finition, PWA, sortie v0.1) sur `feat/lot-7-release`, créée depuis `feat/lot-6-capture` (D-012). Le tag `v0.1.0` ne sera posé qu'après les recettes et le merge des Lots 2 à 7 dans `main`.

### Points en suspens

- Recettes des Lots 2 à 6 par le propriétaire ; merger dans `main` dans l'ordre.

## Lots terminés

- Lot 6 — Capture et « Juste aujourd'hui » — livré le 2026-12-01, recette en attente — voir docs/lots/lot-6.md
- Lot 5 — Blocs — livré le 2026-12-01, recette en attente — voir docs/lots/lot-5.md
- Lot 4 — Aujourd'hui (tâches, jauge, notes) — livré le 2026-12-01, recette en attente — voir docs/lots/lot-4.md
- Lot 3 — Profils et semaine type — livré le 2026-12-01, recette en attente — voir docs/lots/lot-3.md
- Lot 2 — Items — livré le 2026-12-01, recette en attente — voir docs/lots/lot-2.md
- Lot 1 — Fondations applicatives et shell — terminé le 2026-12-01 — voir docs/lots/lot-1.md
- Lot 0 — Socle — fait avant le 2026-12-01 (connexion, routes protégées, PWA, Vercel).
