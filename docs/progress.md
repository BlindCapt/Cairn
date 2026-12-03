# Progression

Note de reprise du projet : une nouvelle session doit pouvoir repartir **uniquement avec ce fichier**.
Plan de référence : `docs/mvp-plan.md`. Décisions : `docs/decisions.md`. Backlog : `docs/backlog.md`.
Récapitulatifs de lot : `docs/lots/lot-<n>.md`.

Maquettes : présentes en local dans `docs/mockups/`, mais **hors du dépôt** (`.gitignore`, voir D-001).

## En cours

Lot 4 — Aujourd'hui (tâches, jauge, notes) · branche `feat/lot-4-today` (créée depuis `feat/lot-3-profiles`, D-012) · démarré le 2026-12-01

### Étapes

- [x] 1. Notes partagées (`shared/lib/notes.ts` : copie figée `[{label, value}]`, lecture sûre du JSON, champs vides) et domaine d'Aujourd'hui (`features/today/domain.ts` : vue du jour, séparation minimum / bonus, jauge §6.2).
- [x] 2. Accès aux données et hooks : exception du jour, coches du jour, sessions de blocs du jour ; cocher / décocher / modifier la note de façon optimiste, doublon (unicité) traité comme un succès.
- [x] 3. Composants : jauge « journée minimum » + message de réussite, ligne de tâche (cocher, note affichée, modifier, décocher avec confirmation), feuille de note (« Valider sans note ? »).
- [x] 4. Écran Aujourd'hui : date, pastille du profil, jauge, checklist minimum, « En plus, si ça vient », emplacements des blocs et de « Juste aujourd'hui », états (aucun profil, profil vide, chargement, erreur), passage de minuit.
- [x] 5. Relecture, documentation, récapitulatif `docs/lots/lot-4.md`.

### Critères d'acceptation

- [ ] Le profil prévu pour ce jour de la semaine s'affiche, avec ses tâches minimum et bonus dans le bon ordre et leurs repères.
- [ ] Je coche une tâche simple : la jauge avance immédiatement. Je décoche : elle recule.
- [ ] Je coche une tâche avec note : la feuille s'ouvre, je saisis, je valide, et la note s'affiche sous la tâche. Je la modifie.
- [ ] Toutes les tâches minimum cochées (sans blocs minimum dans le profil) : le message de réussite apparaît.
- [ ] Jour sans profil : un état vide clair avec un lien vers la semaine type.
- [ ] En réglant l'horloge du téléphone, ou en laissant l'app ouverte à minuit : le jour change proprement.

### Prochaine étape précise

Lot 4 livré (récap `docs/lots/lot-4.md`, recette en attente). Démarrer le Lot 5 (Blocs) sur `feat/lot-5-blocks`, créée depuis `feat/lot-4-today` (D-012).

### Points en suspens

- Recettes des Lots 2, 3 et 4 par le propriétaire ; merger dans `main` dans l'ordre.

## Lots terminés

- Lot 4 — Aujourd'hui (tâches, jauge, notes) — livré le 2026-12-01, recette en attente — voir docs/lots/lot-4.md
- Lot 3 — Profils et semaine type — livré le 2026-12-01, recette en attente — voir docs/lots/lot-3.md
- Lot 2 — Items — livré le 2026-12-01, recette en attente — voir docs/lots/lot-2.md
- Lot 1 — Fondations applicatives et shell — terminé le 2026-12-01 — voir docs/lots/lot-1.md
- Lot 0 — Socle — fait avant le 2026-12-01 (connexion, routes protégées, PWA, Vercel).
