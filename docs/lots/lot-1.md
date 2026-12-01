# Lot 1 — Fondations applicatives et shell

## En bref

L'app a maintenant sa vraie structure : un en-tête avec le titre de l'écran, une barre du bas à 4 onglets (Aujourd'hui · Capture · Profils · Items) avec des états vides propres, et un écran Réglages (compte, déconnexion, version). Les briques dont les lots suivants ont besoin sont prêtes : kit de composants (feuille du bas, confirmation, toast « Annuler », champs…), gestion calme des erreurs et du hors ligne, dates en français, changement de jour, cache de données et CI avec tests de la base.

## Ce qui a été fait

- **CI GitHub Actions** : lint, typecheck, tests, build, plus les tests SQL dans Postgres 16 (RLS, contraintes, clés composites, un seul bloc en cours, `return_overdue_captures`, 48 vérifications). `npm run test:sql` les lance en local avec Docker. (`182dbd2`)
- **Traduction des erreurs** Supabase / réseau en messages français calmes. (`5a7aac7`)
- **TanStack Query** : rechargement au retour au premier plan et à la reconnexion, nouvelles tentatives limitées aux erreurs réseau, jamais de réécriture silencieuse, déconnexion locale si la session n'est plus valide. (`8896c55`)
- **Kit UI** : `Button`, `IconButton`, icônes, `TextField`, `TextArea`, `NumberField`, `DurationField` (h + min), `Checkbox`, `SegmentedControl`, `Chip`, `Card`, `ProgressBar`, `EmptyState`, `ErrorState`, `Skeleton`, `ColorPicker`, `Fab`. (`e90684f`)
- **Feuille du bas, confirmation, toast** : `<dialog>` natif (focus piégé puis rendu, Échap), fermeture par bouton, Échap, tap à l'extérieur ou glissement vers le bas, prise en compte du clavier ; toast unique avec « Annuler », 5 s, en pause au survol ou au focus. (`a634f71`, correctif `b8cb763`)
- **Écran de plantage** calme avec « Recharger » (`ErrorBoundary` + erreurs de route). (`f0edcfa`)
- **Dates en français** (« mardi 1 décembre », « Hier », « Demain », « Lun. 30 nov. ») et **`useToday()`** : détecte le changement de jour (chaque minute et au retour au premier plan), recharge les données et relance le retour des captures non faites. (`3d3c419`)
- **Shell** : en-tête (titre + Réglages), barre du bas à 4 onglets (Semaine masqué jusqu'à la v0.2), zones sûres, place réservée au bouton flottant, états vides. **Réglages** : email, « Se déconnecter » (déplacé depuis le haut de page), version + numéro de build. (`8fe6cd5`)
- **Cas limites** : session expirée → retour propre à `/login` ; hors ligne au démarrage → écran calme « Réessayer » (relancé seul au retour du réseau) au lieu de la page de connexion ; bandeau « Hors connexion » pendant l'utilisation. (`91f5b53`)
- **Page « Vérifier l'affichage des composants »** (Réglages) pour tester la feuille, le clavier, le toast et les champs sur le téléphone. Rien n'y est enregistré. (`7d2f134`)
- Fichiers de suivi : `docs/progress.md`, `docs/decisions.md`, `docs/backlog.md`, `docs/lots/`.

## À savoir

- **Décisions prises seul** (détail dans `docs/decisions.md`) :
  - D-001 : maquettes gardées hors du dépôt (données personnelles), choix validé par toi.
  - D-002 : le « script de tests SQL existant » n'existait pas, il a été écrit.
  - D-003 : feuilles et dialogues sur le `<dialog>` natif, sans dépendance.
  - D-004 : la route `/week` redirige vers Aujourd'hui jusqu'à la v0.2.
  - D-005 : pas de bouton flottant visible avant le Lot 6 (il serait un bouton mort) ; sa place est réservée.
  - D-006 : bandeau « Hors connexion » dans le shell, pour que le critère réseau soit vérifiable dès maintenant.
  - D-007 : nouvelle fonctionnalité `settings` + page de vérification des composants (à garder ou retirer au Lot 7).
  - D-008 : palette des couleurs de profil en TypeScript (la base stocke l'hexadécimal), 8 couleurs sans rouge.
  - D-009 : version affichée avec le numéro de build Vercel, pour vérifier les mises à jour de l'app installée (R7).
  - D-010 : au démarrage hors ligne, la session n'est jamais considérée comme perdue.
  - D-011 : clavier mobile géré par `interactive-widget=resizes-content` + `visualViewport`.
- **Écarts avec le plan** : aucun sur le périmètre. Ajouts au service des critères : bandeau hors connexion et page de vérification des composants.
- **Limites connues** :
  - Le piège du focus et l'affichage au-dessus du clavier reposent sur le navigateur : vérifiables seulement sur appareil (jsdom ne les simule pas).
  - Le retour Android avec une feuille ouverte est à vérifier (B-01).
  - La version affichée est `0.0.0` jusqu'au Lot 7 (B-03).
- **Dette technique** : `features/week` reste dans le code sans route (pour la v0.2). Alertes `npm audit` dans l'outillage de build uniquement (B-04).
- **Nouvelles dépendances** : `@tanstack/react-query` (prévue au §12). Aucune autre.
- `package-lock.json` : le commit de doc sur `main` contient la mise à jour du champ `engines` faite par `npm install` (alignement sur `package.json`).

## Tests

- **174 tests ajoutés** (207 au total, 16 fichiers) + **48 vérifications SQL** (4 fichiers).
- Couverts : traduction des erreurs (réseau, session, permissions, contraintes), client de requêtes (tentatives, déconnexion sur session expirée), durées h/min, dates (minuit, changements d'heure de mars et d'octobre, « Hier » à travers un changement d'année), `useToday` (minuit app ouverte, retour au premier plan, nuit de 25 h), retour des captures (une fois par jour, relance au changement de jour et après un échec), kit UI (formulaires, accessibilité des champs, palette et contrastes), feuille du bas (bouton, Échap, tap extérieur, glissement, retour du focus, scroll bloqué), confirmation, toasts (Annuler, durée, pause au focus, toast enchaîné), écran de plantage, routes (4 onglets, titres, Réglages, retour, Semaine masqué, déconnexion), session expirée, démarrage hors ligne, bandeau hors connexion.
- SQL : isolation RLS entre deux utilisateurs sur les 8 tables, accès anonyme refusé, clés composites, contraintes métier, un seul bloc `running`, `return_overdue_captures` (tâches faites, archivées, futures et d'un autre utilisateur jamais touchées).
- **Couverture** : non mesurée (il faudrait ajouter `@vitest/coverage-v8`, nouvelle dépendance) ; chaque fonction de `shared/lib` a ses tests.
- **Non couvert automatiquement** : piège du focus réel, clavier mobile, geste sur écran tactile, retour Android, rendu visuel et contrastes réels, PWA installée.

## Recette à faire (sur téléphone + PC)

- [ ] **CI** : onglet _Actions_ du dépôt GitHub, le dernier run de `feat/lot-1-foundations` est vert (jobs « Lint, typecheck, test, build » et « Database tests »). Après le merge, je vérifie qu'il est vert sur `main`.
- [ ] **4 onglets** : ouvrir chaque onglet → un titre en haut, un message d'état vide clair, l'onglet actif en couleur dans la barre du bas. Passer d'un onglet à l'autre, puis utiliser le **retour Android** : on revient à l'onglet précédent, puis on quitte l'app depuis Aujourd'hui.
- [ ] **Feuille du bas** : Réglages (icône en haut à droite) → « Vérifier l'affichage des composants » → « Ouvrir une feuille ».
  - Le premier champ a le focus et le clavier s'ouvre ; toucher le **dernier champ** : il reste visible au-dessus du clavier, et « Valider » reste atteignable.
  - Fermer avec la croix, puis en **glissant la poignée vers le bas**, puis en touchant la zone sombre, puis (sur PC) avec **Échap**.
  - Sur PC au clavier : Tab reste dans la feuille ; après fermeture, le focus revient sur « Ouvrir une feuille ».
  - Tester aussi le **retour Android** avec la feuille ouverte et me dire ce qui se passe (B-01).
- [ ] **Toast** : même page → « Afficher un toast » → « Annuler » → un second toast « Annulé : rien n'a changé ». Sans toucher : le toast disparaît après ~5 s.
- [ ] **Confirmation** : « Ouvrir une confirmation » → « Annuler » a le focus ; Annuler / Supprimer / Échap fonctionnent.
- [ ] **Déconnexion** : Réglages → l'email du compte s'affiche → « Se déconnecter » → page de connexion.
- [ ] **Coupure réseau** :
  - App ouverte, passer en **mode avion** → bandeau « Hors connexion… » en haut, l'app reste utilisable ; réseau rétabli → le bandeau disparaît.
  - Démarrage hors ligne : fermer l'app, mode avion, la rouvrir. Soit elle s'ouvre normalement avec le bandeau (session encore valide), soit un écran calme « Impossible d'ouvrir Cairn pour l'instant » avec « Réessayer » s'affiche ; dans les deux cas, **jamais** la page de connexion. Réseau rétabli → l'app s'ouvre seule.
- [ ] **Version** : Réglages → « Version de l'app » affiche `0.0.0 · build xxxxxxx` (le début du dernier commit de la branche).
- [ ] **Checklist transversale §4.4 du plan** : app installée (ouverture, navigation, retour Android) · rotation et petit écran 360 px sans débordement · clavier dans une feuille · mode avion · même compte sur PC et téléphone (rien à synchroniser encore à ce lot) · navigation au clavier sur PC avec focus visible · après un nouveau déploiement, la version affichée dans Réglages change.

## Actions manuelles requises de ma part

- **Vercel (Preview)** : vérifier que `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont aussi définies pour l'environnement _Preview_ (sinon la preview affiche « Cairn a rencontré un problème »).
- **Supabase → Authentication → URL Configuration** : pour se connecter sur la preview, ajouter son URL (ou `https://cairn-*.vercel.app/**`, selon ton nom de projet) aux _Redirect URLs_. Sinon, le lien magique renvoie vers la production. Alternative : faire la recette après le merge, sur la production.
- Aucune migration SQL à exécuter.

## Ajouté au backlog

- B-01 : retour Android avec une feuille ouverte (à vérifier en recette).
- B-02 : garder ou retirer la page de vérification des composants (Lot 7).
- B-03 : passer la version à `0.1.0` au Lot 7.
- B-04 : alertes `npm audit` dans l'outillage de build.
- B-05 : vérifier Prettier en CI, formater les Markdown de `docs/`.
- B-06 : maquettes anonymisées pour le dépôt.

## Preview

Branche `feat/lot-1-foundations` : l'URL de preview est dans Vercel → _Deployments_ (dernier déploiement de la branche), ou dans le statut « Vercel » du dernier commit sur GitHub.
