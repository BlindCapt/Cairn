# Progression

Note de reprise du projet : une nouvelle session doit pouvoir repartir **uniquement avec ce fichier**.
Plan de référence : `docs/mvp-plan.md`. Décisions : `docs/decisions.md`. Backlog : `docs/backlog.md`.
Récapitulatifs de lot : `docs/lots/lot-<n>.md`.

Maquettes : présentes en local dans `docs/mockups/`, mais **hors du dépôt** (`.gitignore`, voir D-001).

## En cours

Lot 1 — Fondations applicatives et shell · branche `feat/lot-1-foundations` · démarré le 2026-12-01

### Étapes

- [x] 1. CI GitHub Actions (`npm ci` → lint → typecheck → test → build) + tests SQL dans `postgres:16` (stub `auth`, migrations, `supabase/tests/*.sql`).
- [x] 2. TanStack Query : dépendance, `QueryClient` (rechargement au focus et à la reconnexion, tentatives limitées), provider, conventions de clés documentées.
- [x] 3. Couche d'erreurs : traduction des erreurs Supabase / réseau en français (`shared/lib/errors.ts`), `ErrorBoundary` de l'app avec « Recharger ».
- [x] 4. Kit UI simple : `Button`, `IconButton`, icônes, `TextField`, `TextArea`, `NumberField`, `DurationField`, `Checkbox`, `SegmentedControl`, `Chip`, `Card`, `ProgressBar`, `EmptyState`, `ErrorState`, `Skeleton`, `ColorPicker`, `Fab`.
- [x] 5. Kit UI interactif : `BottomSheet` (clavier, geste, Échap, focus), `ConfirmDialog`, `Toast` + provider (action « Annuler »).
- [x] 6. Utilitaires de date français (format long, « Hier », « Demain ») et hook `useToday()` (minute + retour au premier plan, invalidation, retour des captures).
- [x] 7. Shell : en-tête (titre de l'écran + Réglages), barre du bas à 4 onglets (Semaine masqué), zones sûres, emplacement du bouton flottant, états vides des 4 onglets.
- [x] 8. Écran Réglages : email du compte, « Se déconnecter » (déplacé depuis le layout), version de l'app.
- [x] 9. Cas limites : session expirée → retour propre à `/login` ; hors ligne au démarrage → écran calme avec « Réessayer ».
- [x] 10. Documentation (`architecture.md`, `CLAUDE.md`), relecture du lot, récapitulatif `docs/lots/lot-1.md`.

### Critères d'acceptation

Statut à la livraison (2026-12-01) : tous implémentés, en attente de la recette sur téléphone et PC.

- [ ] La CI tourne et est verte sur `main`, y compris les tests SQL. → verte sur la branche ; à confirmer sur `main` après le merge.
- [ ] Les 4 onglets s'affichent avec un état vide propre. La navigation fonctionne, et le retour Android aussi. → tests `router.test.tsx` ; retour Android en recette.
- [ ] Une feuille du bas s'ouvre, gère le clavier et se ferme (bouton, geste, Échap sur PC). Le focus revient à l'élément d'origine. → tests `overlays.test.tsx` ; clavier et geste en recette (Réglages → Vérifier l'affichage des composants).
- [ ] Un toast avec « Annuler » fonctionne. → tests `overlays.test.tsx` ; recette via la même page.
- [ ] La déconnexion se fait depuis Réglages. → test `router.test.tsx`.
- [ ] Coupure réseau simulée : un message d'erreur calme apparaît et l'app ne plante pas. → tests `router.test.tsx` (bandeau, démarrage hors ligne) ; mode avion en recette.

### Prochaine étape précise

Attendre le retour de recette du Lot 1 (récap : `docs/lots/lot-1.md`). « Recette OK » → merger `feat/lot-1-foundations` dans `main` (merge simple), pousser `main`, vérifier la CI sur `main`, noter le lot terminé, puis démarrer le Lot 2 (Items). Retours → les classer (bloquant / gênant / mineur), corriger sur la même branche avec un test d'abord.

### Points en suspens

- Recette du Lot 1 à faire par le propriétaire (téléphone + PC).
- Vérifier que la preview Vercel a les variables `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` et que Supabase accepte les URL de preview comme redirection du lien magique.

## Lots terminés

- Lot 0 — Socle — fait avant le 2026-12-01 (connexion, routes protégées, PWA, Vercel).
