# Progression

Note de reprise du projet : une nouvelle session doit pouvoir repartir **uniquement avec ce fichier**.
Plan de référence : `docs/mvp-plan.md`. Décisions : `docs/decisions.md`. Backlog : `docs/backlog.md`.
Récapitulatifs de lot : `docs/lots/lot-<n>.md`.

Maquettes : présentes en local dans `docs/mockups/`, mais **hors du dépôt** (`.gitignore`, voir D-001).

## En cours

Lot 3 — Profils et semaine type · branche `feat/lot-3-profiles` (créée depuis `feat/lot-2-items`, D-012) · démarré le 2026-12-01

### Étapes

- [x] 1. Domaine des profils (`features/profiles/domain.ts`) : positions espacées (ajout, montée, descente, renumérotation), profil du jour (§6.1), compteurs minimum / bonus, résumés, jours de la semaine, validation du nom et du repère.
- [x] 2. Accès aux données et hooks : profils, liens profil ↔ item, semaine type (mises à jour optimistes).
- [x] 3. Écran Profils : liste (couleur, compteurs), création (nom, couleur, « Utiliser ce profil tous les jours » pour le premier), semaine type (7 jours, profil ou « Aucun »), 4 états. Composant `SelectField` partagé.
- [x] 4. Écran d'édition d'un profil : nom et couleur, items du profil (niveau, repère, Monter / Descendre, Retirer avec « Annuler », Modifier l'item), suppression du profil avec les jours concernés.
- [x] 5. Feuille « Ajouter » : depuis la bibliothèque (en bonus, en fin, sans repère) et « Nouvel item » (formulaire du Lot 2 + niveau + repère).
- [x] 6. Démarrage rapide (3 étapes) sur Aujourd'hui tant que la configuration est incomplète.
- [x] 7. Relecture, documentation, récapitulatif `docs/lots/lot-3.md`.

### Critères d'acceptation

- [ ] Je crée 2 profils qui partagent au moins un item, avec des niveaux et repères différents dans chacun.
- [ ] Je réordonne les items d'un profil, et l'ordre est conservé après rechargement.
- [ ] J'assigne un profil à chaque jour, et « Aucun » à un jour.
- [ ] Je supprime un profil assigné à un jour : confirmation explicite, puis ce jour passe à « Aucun ».
- [ ] Nouveau compte : le démarrage rapide me mène à une journée configurée en moins de 2 minutes.

### Prochaine étape précise

Lot 3 livré (récap `docs/lots/lot-3.md`, recette en attente). Démarrer le Lot 4 (Aujourd'hui : tâches, jauge, notes) sur `feat/lot-4-today`, créée depuis `feat/lot-3-profiles` (D-012).

### Points en suspens

- Recettes des Lots 2 et 3 par le propriétaire ; merger dans `main` dans l'ordre (Lot 2, puis Lot 3).

## Lots terminés

- Lot 3 — Profils et semaine type — livré le 2026-12-01, recette en attente — voir docs/lots/lot-3.md
- Lot 2 — Items — livré le 2026-12-01, recette en attente — voir docs/lots/lot-2.md
- Lot 1 — Fondations applicatives et shell — terminé le 2026-12-01 — voir docs/lots/lot-1.md
- Lot 0 — Socle — fait avant le 2026-12-01 (connexion, routes protégées, PWA, Vercel).
