# Backlog

Idées, améliorations, bugs mineurs et dette repérés pendant un lot, mais qui n'en font pas partie.
Ils ne sont **pas** traités pendant le lot en cours. Le backlog est trié entre deux lots (§9.1 du plan).

Gravité proposée (§9.2 du plan) : **bloquant** · **gênant** · **mineur** · **idée**.

| #    | Origine           | Description                                                                                                                                                                                                                                                               | Gravité proposée |
| ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| B-01 | Lot 1, 2026-12-01 | Retour Android avec une feuille ouverte : Chrome Android récent transmet le geste retour au `<dialog>` modal (événement `cancel`, la feuille se ferme sans changer d'écran). À confirmer en recette ; sinon, ajouter une entrée d'historique à l'ouverture d'une feuille. | à vérifier       |
| B-02 | Lot 1, 2026-12-01 | Page « Vérifier l'affichage des composants » (`/settings/components`) : décider au Lot 7 si on la garde (utile pour la recette) ou si on la retire.                                                                                                                       | mineur           |
| B-03 | Lot 1, 2026-12-01 | `package.json` est en version `0.0.0` : passer à `0.1.0` avec le tag du Lot 7.                                                                                                                                                                                            | mineur           |
| B-04 | Lot 1, 2026-12-01 | `npm audit` : 5 alertes (1 critique, 4 modérées) dans l'outillage de build (`vite-plugin-pwa` → `workbox-build`, `glob`, `minimatch`, `cross-spawn`), rien dans le code livré au navigateur. À revoir avec une mise à jour de `vite-plugin-pwa`.                          | mineur           |
| B-05 | Lot 1, 2026-12-01 | Prettier n'est pas vérifié en CI (`prettier --check`), et plusieurs fichiers Markdown de `docs/` ne sont pas formatés.                                                                                                                                                    | idée             |
| B-06 | Lot 1, 2026-12-01 | Maquettes : en produire des versions anonymisées pour pouvoir les commiter (voir D-001).                                                                                                                                                                                  | idée             |
