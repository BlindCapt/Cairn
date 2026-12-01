# Progression

Note de reprise du projet : une nouvelle session doit pouvoir repartir **uniquement avec ce fichier**.
Plan de référence : `docs/mvp-plan.md`. Décisions : `docs/decisions.md`. Backlog : `docs/backlog.md`.
Récapitulatifs de lot : `docs/lots/lot-<n>.md`.

Maquettes : présentes en local dans `docs/mockups/`, mais **hors du dépôt** (`.gitignore`, voir D-001).

## En cours

Lot 7 — Finition, PWA et sortie de la v0.1 · branche `feat/lot-7-release` (créée depuis `feat/lot-6-capture`, D-012) · démarré le 2026-12-01

### Étapes

- [x] 1. Mise à jour de l'app : service worker en mode « prompt », vérification régulière, toast « Nouvelle version disponible » avec « Recharger » (jamais de rechargement automatique pendant une saisie) ; version `0.1.0`.
- [x] 2. Passe accessibilité et animations : `prefers-reduced-motion` pour les défilements, relecture des rôles et libellés.
- [x] 3. Passe textes : relecture de tous les messages, pluriels, vocabulaire (item, bloc, tâche, capture).
- [ ] 4. Passe performance et chasse aux bugs (relecture des parcours, requêtes en double, re-rendus).
- [ ] 5. README à jour, notes de version `v0.1.0`, récapitulatif `docs/lots/lot-7.md`.
- [ ] 6. Après les recettes des Lots 2 à 7 et leur merge dans `main` : tag `v0.1.0`.

### Critères d'acceptation

- [ ] Toute la checklist de recette transversale (§4.4) passe.
- [ ] Aucun bug bloquant ou de perte de données ouvert. Les autres sont dans `backlog.md`.
- [ ] Un nouveau déploiement est récupéré par l'app installée, sans perte de saisie.
- [ ] Le tag `v0.1.0` est posé.

### Prochaine étape précise

Étape 4 : passe performance et chasse aux bugs (relire les parcours Aujourd'hui / Capture / Blocs, requêtes en double). Puis étape 5 : README à jour, `docs/release-notes/v0.1.0.md`, récapitulatif `docs/lots/lot-7.md` (noter : passage du service worker de `autoUpdate` à `prompt`, la 1re mise à jour s'appliquera au prochain redémarrage complet de l'app installée). Étapes 1 à 3 faites et commitées (relecture des textes : rien à corriger).

### Points en suspens

- Recettes des Lots 2 à 7 par le propriétaire ; merger dans `main` dans l'ordre ; puis tag `v0.1.0`.

## Lots terminés

- Lot 6 — Capture et « Juste aujourd'hui » — livré le 2026-12-01, recette en attente — voir docs/lots/lot-6.md
- Lot 5 — Blocs — livré le 2026-12-01, recette en attente — voir docs/lots/lot-5.md
- Lot 4 — Aujourd'hui (tâches, jauge, notes) — livré le 2026-12-01, recette en attente — voir docs/lots/lot-4.md
- Lot 3 — Profils et semaine type — livré le 2026-12-01, recette en attente — voir docs/lots/lot-3.md
- Lot 2 — Items — livré le 2026-12-01, recette en attente — voir docs/lots/lot-2.md
- Lot 1 — Fondations applicatives et shell — terminé le 2026-12-01 — voir docs/lots/lot-1.md
- Lot 0 — Socle — fait avant le 2026-12-01 (connexion, routes protégées, PWA, Vercel).
