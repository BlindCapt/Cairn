# Progression

Note de reprise du projet : une nouvelle session doit pouvoir repartir **uniquement avec ce fichier**.
Plan de référence : `docs/mvp-plan.md`. Décisions : `docs/decisions.md`. Backlog : `docs/backlog.md`.
Récapitulatifs de lot : `docs/lots/lot-<n>.md`.

Maquettes : présentes en local dans `docs/mockups/`, mais **hors du dépôt** (`.gitignore`, voir D-001).

## En cours

Lot 2 — Items (bibliothèque) · branche `feat/lot-2-items` · démarré le 2026-12-01

### Étapes

- [ ] 1. Domaine des items (`features/items/domain.ts`) : validation du formulaire, normalisation (libellé, durée, champs de note), règles de changement de type, tri, résumés affichés, libellé en double ; utilitaire de pluriel partagé.
- [ ] 2. Accès aux données (`api.ts`) et hooks TanStack Query (`hooks.ts`) : liste, création, modification, archivage / restauration optimistes, suppression, usage d'un item (historique, profils).
- [ ] 3. Formulaire d'item (feuille) : libellé, type, durée, validation simple / avec note, champs de note (ajout, suppression, Monter / Descendre), erreurs à côté des champs, avertissement de doublon.
- [ ] 4. Écran Items : liste des actifs, création, modification, archivage (toast « Annuler »), suppression définitive ou proposition d'archivage, 4 états.
- [ ] 5. Écran Items archivés (`/items/archived`) : liste, restauration, 4 états.
- [ ] 6. Relecture, documentation, récapitulatif `docs/lots/lot-2.md`.

### Critères d'acceptation

- [ ] Je crée une tâche simple, une tâche avec 2 champs de note et un bloc de 1h30 avec 1 champ. Ils apparaissent dans la liste avec les bonnes indications.
- [ ] Je modifie un libellé, et le changement est visible partout.
- [ ] J'archive un item : il disparaît de la liste et apparaît dans « Archivés ». Je le restaure.
- [ ] Je ne peux pas supprimer un item qui a un historique. On me propose l'archivage.
- [ ] Formulaire invalide : les erreurs sont claires et placées à côté du champ concerné, et la saisie n'est pas perdue.

### Prochaine étape précise

Étape 1 : écrire `src/features/items/domain.ts` et ses tests, plus `src/shared/lib/plural.ts`.

### Points en suspens

- Recette du Lot 2 à faire par le propriétaire (lots enchaînés sans attendre, voir D-012).

## Lots terminés

- Lot 1 — Fondations applicatives et shell — terminé le 2026-12-01 — voir docs/lots/lot-1.md
- Lot 0 — Socle — fait avant le 2026-12-01 (connexion, routes protégées, PWA, Vercel).
