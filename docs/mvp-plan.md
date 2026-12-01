# Cairn — Plan de réalisation du MVP (v0.1)

> Document de référence pour réaliser la v0.1 de bout en bout.
> À lire avec `docs/product-spec.md` (le _quoi_ et le _pourquoi_), `supabase/migrations/` (les données) et `CLAUDE.md` (les conventions).
> Ce plan décrit le _comment_ et le _dans quel ordre_ : lots ordonnés, règles métier détaillées, cas limites, niveau de finition attendu, tests, risques et gestion des imprévus.

---

## Sommaire

1. [Comment utiliser ce document](#1-comment-utiliser-ce-document)
2. [Périmètre de la v0.1](#2-périmètre-de-la-v01)
3. [Niveau de finition attendu](#3-niveau-de-finition-attendu)
4. [Stratégie de tests](#4-stratégie-de-tests)
5. [Décisions techniques transverses](#5-décisions-techniques-transverses)
6. [Règles métier de référence](#6-règles-métier-de-référence)
7. [Lots ordonnés](#7-lots-ordonnés)
8. [Risques techniques et parades](#8-risques-techniques-et-parades)
9. [Gestion des imprévus](#9-gestion-des-imprévus)
10. [Workflow par lot](#10-workflow-par-lot)
11. [Estimation](#11-estimation)
12. [Décisions à valider avant de démarrer](#12-décisions-à-valider-avant-de-démarrer)

---

## 1. Comment utiliser ce document

- **Un lot = une branche = une ou plusieurs sessions Claude Code = un merge.** On ne commence pas un lot tant que le précédent n'est pas terminé au sens de la _Definition of Done_ (§3.6).
- Chaque lot décrit : son objectif, ses dépendances, les fonctionnalités, les règles métier, les cas limites, les tests attendus et les **critères d'acceptation**. La recette sur téléphone se fait avec ces critères.
- L'ordre est pensé pour que **chaque lot produise quelque chose d'utilisable** et que les données nécessaires au lot suivant existent déjà.
- Toute idée nouvelle pendant un lot va dans `docs/backlog.md`, pas dans le lot en cours (§9.1).
- L'avancement se suit dans `docs/progress.md` : lot en cours, dernière étape faite, prochaine étape précise. C'est la « note de reprise » du projet lui-même.

---

## 2. Périmètre de la v0.1

### 2.1 Inclus

| Domaine     | Contenu                                                                                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Socle       | Connexion par lien magique, routes protégées, PWA installable, déploiement Vercel. **Fait.**                                                                        |
| Shell       | Navigation (4 onglets visibles, voir §12), kit de composants UI, états de chargement / vide / erreur, toasts, déconnexion.                                          |
| Items       | Bibliothèque : créer, modifier, archiver, restaurer. Tâche ou bloc, durée indicative, validation simple ou avec note (champs libres).                               |
| Profils     | Créer, renommer, colorer, supprimer. Composer un profil à partir de la bibliothèque (ou en créant un item), régler niveau, ordre et repère. Semaine type.           |
| Aujourd'hui | Résolution du profil du jour, jauge « journée minimum », checklist minimum, bonus, notes à la validation, section « Juste aujourd'hui ».                            |
| Blocs       | Carrousel, démarrer / pause / reprendre / terminer, chrono, note en terminant, dernière note affichée, correction du temps, réouverture.                            |
| Capture     | Bouton flottant + feuille, onglet Capture, 3 sorties (Aujourd'hui / date / traité), liste des tâches prévues, retour automatique des tâches non faites, annulation. |
| Qualité     | CI GitHub Actions, tests unitaires / composants / base de données, recette mobile, accessibilité de base.                                                           |

### 2.2 Exclus de la v0.1 (ne pas implémenter, même « vite fait »)

- Écran Semaine, stats, export IA → v0.2. **Mais toutes les données nécessaires sont enregistrées dès la v0.1.**
- Exceptions par date et changement de profil depuis la pastille → v0.2. La table existe déjà, et la résolution du profil du jour la prend déjà en compte (§6.1).
- Badge et bandeau « revenue d'hier » → v0.2. En v0.1, la tâche revient simplement en tête de la Capture.
- Mises en page PC dédiées, recherche / filtres dans Items, raccourcis clavier, glisser-déposer → v0.3.
- Mode hors ligne, thème sombre, animations élaborées, notifications push, multi-langue → plus tard.

---

## 3. Niveau de finition attendu

La v0.1 doit être **un outil fiable qu'on utilise tous les jours sans frustration**. Pas une démo, pas non plus un produit léché au pixel près. La règle : **fonctionnellement complet et robuste, visuellement sobre et cohérent.**

### 3.1 Fonctionnel — exigé

- Chaque parcours va jusqu'au bout. Aucun bouton mort, aucun cul-de-sac, aucun écran sans moyen d'en sortir.
- **Aucune perte de donnée silencieuse.** Si une écriture échoue, l'utilisateur le voit et peut réessayer. Ce qu'il a saisi n'est pas effacé.
- Les actions destructives (supprimer un profil, décocher une tâche qui a une note, supprimer une capture) demandent une confirmation, **ou** proposent « Annuler » dans un toast pendant ~5 s. On préfère l'annulation pour les actions fréquentes et la confirmation pour les actions rares et lourdes.
- Les données sont identiques sur téléphone et PC après un rafraîchissement (retour au premier plan = rechargement).

### 3.2 Réactivité — exigé

- Un tap donne un retour visuel **immédiat** (< 100 ms) : mise à jour optimiste, avec retour arrière et message en cas d'échec.
- Les listes s'affichent sans saut de mise en page : squelettes légers ou réservation de place pendant le chargement.
- Le chrono ne « saute » pas et reste juste après une mise en veille du téléphone (§6.4).

### 3.3 États d'écran — exigés partout

Chaque écran gère explicitement 4 états :

1. **Chargement** : squelette ou indicateur discret, jamais d'écran blanc.
2. **Vide** : un message utile, avec l'action suivante (« Aucun item. Crée ton premier item »).
3. **Erreur** : un message calme en français, et un bouton « Réessayer ». Pas de rouge vif (règle « pas de pression ») : on utilise la couleur d'avertissement des tokens.
4. **Normal.**

### 3.4 Interface — exigé

- **Tokens uniquement** pour couleurs, typo, espacements, arrondis et ombres. Aucune valeur en dur dans un composant.
- Cohérence : les mêmes composants pour les mêmes usages (un seul bouton primaire, une seule feuille du bas, une seule boîte de confirmation).
- Fonctionne de **360 px** (petit Android) à un écran de bureau. Sur PC, la colonne de contenu est centrée avec une largeur max (~720 px). Pas de mise en page PC dédiée en v0.1.
- Zones tactiles ≥ 44 × 44 px. Les zones « sûres » du téléphone sont respectées (encoche, barre de geste).
- Le clavier mobile ne masque jamais le champ en cours de saisie, surtout dans les feuilles du bas (§8, risque R9).
- Textes en français, avec pluriels corrects (« 1 item », « 2 items »). Dates au format français (« mardi 1 décembre »).
- Animations : seulement des transitions simples (ouverture d'une feuille, apparition d'un toast), et elles respectent `prefers-reduced-motion`.

### 3.5 Accessibilité — exigé (niveau de base)

- Vrais `<button>`, `<a>`, `<input>` avec `<label>`. Aucun `div` cliquable.
- Focus visible au clavier sur tous les éléments interactifs. Le focus est piégé dans les feuilles et dialogues, puis rendu à l'élément d'origine à la fermeture.
- Contraste ≥ 4,5:1 pour le texte (3:1 pour les gros textes et les icônes informatives).
- Boutons icône avec `aria-label`. État des cases (`aria-pressed` ou `checkbox`) et de la jauge (`role="progressbar"` avec valeurs) annoncés.
- Le chrono n'est **pas** annoncé chaque seconde par les lecteurs d'écran.
- L'information ne passe jamais par la couleur seule (exemple : le statut d'un bloc est écrit, pas seulement coloré).

### 3.6 Definition of Done (pour chaque lot)

Un lot est terminé quand **toutes** ces cases sont cochées :

- [ ] Toutes les fonctionnalités et règles du lot sont implémentées.
- [ ] Tous les critères d'acceptation du lot passent en recette **sur le téléphone** (app installée) **et** sur PC.
- [ ] `npm run lint`, `typecheck`, `test` et `build` passent. La CI est verte.
- [ ] Tests ajoutés selon §4 (logique métier, composants clés, SQL si le schéma change).
- [ ] Les 4 états d'écran (§3.3) sont gérés pour chaque nouvel écran.
- [ ] Aucune valeur de style en dur, aucun `console.log` restant, aucun `any` non justifié.
- [ ] Les nouveaux textes sont en français, relus, sans faute.
- [ ] `docs/progress.md` est mis à jour. Les écarts avec ce plan sont notés.
- [ ] La preview Vercel a été testée, puis la branche est mergée sur `main`.

### 3.7 Ce qui n'est PAS attendu en v0.1

Pixel-perfect par rapport aux maquettes · thème sombre · animations soignées · optimisation fine des performances · mises en page PC spécifiques · couverture de tests à 100 % · tests E2E automatisés.

---

## 4. Stratégie de tests

### 4.1 Principe

On teste en priorité **ce qui peut casser silencieusement et coûter des données ou de la confiance** : calculs de dates, résolution du profil, jauge, chrono, transitions de la Capture, sécurité (RLS). L'affichage simple se vérifie en recette.

### 4.2 Les niveaux

| Niveau                        | Outil                                       | Quoi                                                                                                                                                                                            | Exigence                                                                                                                                                                             |
| ----------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Unitaire (logique métier)** | Vitest                                      | Fonctions pures dans `features/*/domain.ts` et `shared/lib/` : dates, résolution du profil, jauge, tri, calcul du chrono, transitions de statut, validation des formulaires.                    | **Obligatoire.** Viser ≥ 90 % de couverture sur les fichiers `domain.ts` et `shared/lib/`. Chaque règle de §6 a au moins un test, et chaque cas limite listé dans un lot a son test. |
| **Composants**                | Vitest + Testing Library                    | Formulaires (validation, erreurs), feuille de note, carte de bloc (états et actions), item de checklist, flux de la Capture. On simule la couche d'accès aux données, pas Supabase directement. | **Obligatoire** pour les composants avec de la logique d'interaction. Pas pour les composants purement visuels.                                                                      |
| **Base de données**           | Postgres local (Docker, en CI) + script SQL | Contraintes, RLS (un utilisateur ne voit et ne modifie pas les lignes d'un autre), clés composites, `return_overdue_captures`, un seul bloc `running`.                                          | **Obligatoire.** Un fichier `supabase/tests/*.sql` qui s'exécute en CI. À enrichir à chaque nouvelle migration.                                                                      |
| **Recette manuelle**          | Téléphone (app installée) + PC              | Les critères d'acceptation du lot, et une checklist transversale (§4.4).                                                                                                                        | **Obligatoire** avant chaque merge.                                                                                                                                                  |
| **E2E automatisés**           | Playwright                                  | —                                                                                                                                                                                               | **Hors v0.1.** Le lien magique complique l'automatisation. À prévoir en v0.3, avec un utilisateur de test et une connexion par mot de passe réservée aux tests.                      |

### 4.3 Règles de test

- Les tests de dates tournent en fuseau `Europe/Paris`, avec des cas **autour de minuit** et **autour des changements d'heure** (dernier dimanche de mars et d'octobre).
- On **simule l'horloge** (`vi.useFakeTimers` / `vi.setSystemTime`) pour tout ce qui dépend de l'heure. Aucun test ne dépend de l'heure réelle.
- Un bug trouvé en recette = **d'abord un test qui le reproduit**, ensuite la correction.
- Pas de test qui appelle le vrai Supabase depuis Vitest.

### 4.4 Checklist de recette transversale (à refaire à chaque lot)

- [ ] App installée : ouverture, navigation entre tous les onglets, retour arrière Android cohérent.
- [ ] Rotation et petit écran (360 px) : rien ne déborde.
- [ ] Clavier ouvert dans une feuille : le champ reste visible, et le bouton de validation est atteignable.
- [ ] Mode avion pendant une action : message clair, rien de perdu, l'action peut être relancée.
- [ ] Même compte ouvert sur PC et téléphone : une modification sur l'un apparaît sur l'autre au retour au premier plan.
- [ ] Navigation au clavier sur PC : tout est atteignable et le focus est visible.
- [ ] Après un nouveau déploiement : l'app installée récupère la nouvelle version (§8, R7).

### 4.5 CI (à mettre en place dans le Lot 1)

GitHub Actions, à chaque push et pull request : `npm ci` → `lint` → `typecheck` → `test` → `build`, puis tests SQL dans un conteneur `postgres:16` (stub `auth` + migrations + `supabase/tests/*.sql`). Les previews Vercel servent à la recette.

---

## 5. Décisions techniques transverses

À mettre en place dans le Lot 1, puis à respecter dans tous les lots.

### 5.1 Accès aux données

- **TanStack Query** pour le cache serveur : chargement, cache par clé, **mises à jour optimistes avec retour arrière**, rechargement au retour au premier plan (`refetchOnWindowFocus`) et à la reconnexion. _(Nouvelle dépendance : à valider, §12.)_
- Une couche `features/<feature>/api.ts` par fonctionnalité. **Seuls** ces fichiers appellent `supabase`. Les composants utilisent des hooks (`useItems`, `useToday`…).
- Les types viennent de `src/types/database.ts`, généré par `npm run db:types` après **chaque** migration.
- Les erreurs Supabase sont converties en messages français par une seule fonction partagée.

### 5.2 Logique métier

- Toute règle de §6 vit dans des **fonctions pures** (`features/<feature>/domain.ts`), sans React ni Supabase, et testée unitairement.
- Les composants restent fins : ils affichent et délèguent.

### 5.3 Dates et temps

- Le « jour » est une chaîne `YYYY-MM-DD` en **date locale**, produite par `toLocalISODate()`. On ne fait jamais `toISOString().slice(0, 10)`.
- Jour de la semaine : ISO (1 = lundi … 7 = dimanche), comme dans `week_schedule`.
- Les horodatages (`resumed_at`, `checked_at`…) sont en `timestamptz`, générés côté serveur quand c'est possible (`now()`).
- **Changement de jour avec l'app ouverte** : un hook `useToday()` surveille la date locale (à chaque minute et au retour au premier plan). Quand elle change, il invalide les requêtes du jour et appelle `return_overdue_captures`.

### 5.4 Composants UI partagés (`shared/ui/`)

`Button` (primaire, secondaire, discret, danger doux) · `IconButton` · `TextField` / `TextArea` · `NumberField` / `DurationField` (heures + minutes) · `Checkbox` (grande zone tactile) · `SegmentedControl` · `Chip` · `Card` · `BottomSheet` (accessible, gère le clavier) · `ConfirmDialog` · `Toast` (avec action « Annuler ») · `Fab` · `ProgressBar` · `EmptyState` · `ErrorState` · `Skeleton` · `ColorPicker` (palette fixe issue des tokens).

### 5.5 Ordre d'affichage

- Les colonnes `position` utilisent des entiers espacés (10, 20, 30…). Déplacer un élément = lui donner une valeur entre ses voisins. Quand il n'y a plus d'écart, on renumérote toute la liste.
- En v0.1, on réordonne avec des boutons **« Monter » / « Descendre »** (accessibles et fiables sur mobile). Le glisser-déposer viendra en v0.3.

### 5.6 Synchronisation entre appareils

- Pas de temps réel (Supabase Realtime) en v0.1 : on recharge au retour au premier plan, ça suffit pour un usage perso.
- La base reste **la source de vérité** pour les états critiques (bloc en cours, tâche cochée). En cas de conflit, on recharge et on affiche un message neutre.

### 5.7 Évolutions du schéma

- `0001_init.sql` est **figé** : il est déjà appliqué en production. Toute modification passe par une nouvelle migration `000N_description.sql`, appliquée dans le SQL Editor de Supabase, versionnée, accompagnée de ses tests SQL et suivie d'une régénération des types.
- Aucune modification de schéma n'est prévue pour la v0.1. Si un lot en a besoin, c'est un **imprévu à traiter selon §9.3**.

---

## 6. Règles métier de référence

### 6.1 Profil du jour

```
profil(date) =
  exception(date)                   si une ligne profile_overrides existe pour cette date
  sinon semaine_type(jour ISO de date)   si une ligne week_schedule existe
  sinon aucun
```

- **Aucun profil** : Aujourd'hui affiche un état vide qui explique comment assigner un profil à ce jour (lien vers Profils). La Capture et « Juste aujourd'hui » restent utilisables.
- Les items **archivés** sont ignorés même s'ils sont encore liés au profil.

### 6.2 Jauge « journée minimum »

```
éléments_minimum = items du profil du jour avec level = 'minimum' (tâches ET blocs, non archivés)
total = nombre d'éléments_minimum
faits = tâches minimum cochées aujourd'hui (item_checks)
      + blocs minimum avec une session 'done' aujourd'hui (block_sessions)
```

- `total = 0` : pas de jauge. On affiche seulement les sections présentes.
- `faits = total > 0` : message « Journée minimum réussie. Le reste est en bonus. » Pas de confettis, pas de rouge si ce n'est pas fait.
- Les bonus et les tâches ponctuelles **ne comptent pas** dans la jauge.

### 6.3 Tâches et notes

- Cocher une tâche **sans note** crée une ligne `item_checks`. Décocher la supprime.
- Cocher une tâche **avec note** ouvre une feuille avec un champ par intitulé. « Valider » crée la ligne avec `note = [{label, value}, …]`. « Annuler » ne coche rien. Les champs peuvent être laissés vides, sauf si tous sont vides : on demande alors confirmation (« Valider sans note ? »).
- Une tâche cochée avec une note affiche sa note en dessous. On peut la **modifier**.
- Décocher une tâche qui a une note : confirmation, car la note sera perdue.
- Les intitulés sont copiés au moment de la validation. Si l'item change ensuite ses champs, l'historique ne bouge pas.

### 6.4 Blocs et chrono

- La session est **une par bloc et par jour** (`unique (user_id, item_id, day)`). Elle est créée au premier « Démarrer ». Avant, le bloc est « à faire » sans ligne en base.
- Temps affiché = `elapsed_seconds + (status = 'running' ? maintenant − resumed_at : 0)`. Il est **toujours recalculé à partir des horodatages**, jamais en ajoutant des secondes, pour rester juste après une veille ou entre deux appareils.
- **Démarrer** : `status = running`, `resumed_at = now()`, `started_at` rempli si vide.
- **Pause** : `elapsed_seconds += now − resumed_at`, `resumed_at = null`, `status = paused`.
- **Reprendre** : comme démarrer.
- **Démarrer un bloc alors qu'un autre tourne** : confirmation (« X est en cours, il sera mis en pause »), puis pause de l'autre et démarrage de celui-ci, **dans cet ordre**. Si la base refuse (contrainte « un seul running », par exemple démarré entre-temps depuis un autre appareil), on recharge et on affiche un message.
- **Terminer** : ouvre une feuille avec :
  - le temps total, **modifiable** (pour corriger un oubli d'arrêt), par pas de 5 min, ≥ 0 ;
  - les champs de note, si l'item en a.
    Pendant la saisie, le chrono continue. « Valider » enregistre `status = done`, le `elapsed_seconds` final (éventuellement corrigé), `resumed_at = null`, `ended_at = now()` et la note. « Annuler » ne change rien.
- **Rouvrir** un bloc fait (le jour même) : `status = paused`, la note est conservée et modifiable à la prochaine fin.
- **Dernière note** affichée sur la carte : la note de la session `done` la plus récente de ce bloc, avec `day` < aujourd'hui, ou aujourd'hui si le bloc vient d'être fait. Avec sa date (« Hier », « Lun. 30 nov. »).
- **Bloc encore en cours d'un jour précédent** (oubli, ou passage de minuit) : bandeau en haut d'Aujourd'hui, « Un bloc d'hier est toujours en cours : [Terminer] ». La session appartient à son jour de départ. Terminer ouvre la même feuille, avec le temps modifiable.
- Ordre du carrousel : blocs non faits dans l'ordre du profil, puis blocs faits. Celui en cours est mis en avant et le carrousel se cale dessus.

### 6.5 Capture et tâches ponctuelles

| Action                                  | Effet en base                                                                                                                             |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Nouvelle capture                        | `status = inbox`                                                                                                                          |
| → Aujourd'hui                           | `status = planned`, `planned_date = aujourd'hui`                                                                                          |
| → Date                                  | `status = planned`, `planned_date = date choisie` (≥ aujourd'hui. Les dates passées sont interdites dans le sélecteur.)                   |
| → Traité                                | `status = archived` + toast « Annuler »                                                                                                   |
| Cocher dans « Juste aujourd'hui »       | `status = done`, `done_at = now()`                                                                                                        |
| Décocher                                | `status = planned`, `done_at = null`                                                                                                      |
| Retirer d'aujourd'hui                   | retour à `inbox` (changement d'avis)                                                                                                      |
| Supprimer                               | suppression définitive, avec confirmation (pour les doublons ou les fautes)                                                               |
| Ouverture de l'app / changement de jour | `return_overdue_captures(aujourd'hui)` : les tâches `planned` avant aujourd'hui et non faites repassent en `inbox` avec `returned = true` |

- Ordre dans la Capture : d'abord les tâches **revenues** (les plus anciennes d'abord), puis les nouvelles (les plus récentes d'abord).
- Section **« Prévues »** (repliée par défaut) dans l'onglet Capture : les tâches `planned` à venir, groupées par date. On peut les modifier, changer leur date ou les remettre en `inbox`. _(Ajout proposé, §12.)_
- Le texte d'une capture est modifiable tant qu'elle n'est pas archivée.

---

## 7. Lots ordonnés

### Lot 0 — Socle ✅ (fait)

Dépôt, setup Vite + React + TS, architecture, tokens, schéma + RLS, connexion par lien magique, routes protégées, PWA, Vercel, app installée.
**Reste à faire en ouverture du Lot 1** : ajouter `docs/product-spec.md`, `docs/mockups/*.png`, ce plan (`docs/mvp-plan.md`), `docs/progress.md` et `docs/backlog.md`, puis les référencer dans `CLAUDE.md`.

---

### Lot 1 — Fondations applicatives et shell

**Objectif** : tout ce dont les lots suivants ont besoin, pour ne plus y revenir.
**Dépendances** : Lot 0.

**Fonctionnalités**

1. **CI GitHub Actions** (§4.5), y compris le job SQL. Le script de tests SQL existant est intégré à `supabase/tests/`.
2. **TanStack Query** : provider, client configuré (rechargement au focus, nombre de tentatives raisonnable), conventions de clés de requête documentées.
3. **Couche d'erreurs** : traduction des erreurs Supabase et réseau en français, composant `ErrorState`, toasts globaux, `ErrorBoundary` de l'app avec un bouton « Recharger ».
4. **Kit UI** (§5.4), chaque composant avec un test de comportement s'il a de la logique (feuille, dialogue, toast avec annulation).
5. **Shell** : en-tête minimal (titre de l'écran), **barre de navigation du bas** (Aujourd'hui · Capture · Profils · Items ; Semaine masqué en v0.1), mise en page centrée et limitée en largeur sur PC, zones sûres, emplacement du **bouton flottant** (branché au Lot 6).
6. **Réglages** : un petit écran accessible depuis l'en-tête (icône), avec l'adresse email du compte, « Se déconnecter » (déplacé depuis le layout) et la version de l'app.
7. **Hook `useToday()`** et utilitaires de date français (format long, « Hier », « Demain »), avec leurs tests (§4.3).
8. **`docs/progress.md`** et **`docs/backlog.md`**.

**Cas limites**

- Session expirée pendant l'utilisation : retour propre à `/login`, sans écran cassé.
- Hors ligne au démarrage : écran d'erreur calme avec « Réessayer ».

**Tests** : utilitaires de date (minuit, changement d'heure), traduction des erreurs, composants `BottomSheet`, `ConfirmDialog`, `Toast`.

**Critères d'acceptation**

- [ ] La CI tourne et est verte sur `main`, y compris les tests SQL.
- [ ] Les 4 onglets s'affichent avec un état vide propre. La navigation fonctionne, et le retour Android aussi.
- [ ] Une feuille du bas s'ouvre, gère le clavier et se ferme (bouton, geste, Échap sur PC). Le focus revient à l'élément d'origine.
- [ ] Un toast avec « Annuler » fonctionne.
- [ ] La déconnexion se fait depuis Réglages.
- [ ] Coupure réseau simulée : un message d'erreur calme apparaît et l'app ne plante pas.

---

### Lot 2 — Items (bibliothèque)

**Objectif** : pouvoir créer toutes ses briques.
**Dépendances** : Lot 1.

**Fonctionnalités**

1. **Liste des items** (onglet Items) : actifs, triés par libellé. Pour chacun : type (badge Tâche / Bloc), durée si c'est un bloc, validation (« Simple » ou « Note : n champ(s) »). Lien en bas vers les **items archivés**.
2. **Créer un item** (feuille ou page) :
   - libellé (obligatoire, 1–200 caractères, espaces en trop supprimés) ;
   - type : Tâche / Bloc (`SegmentedControl`) ;
   - durée indicative, seulement pour un bloc, facultative, en heures + minutes, > 0 ;
   - validation : « Cocher suffit » / « Demander une note ». Avec note : liste d'intitulés de champs (au moins 1, au plus 5, 1–60 caractères chacun), ajout, suppression, réordonnement.
3. **Modifier un item** : même formulaire, prérempli.
4. **Archiver / restaurer** : l'archivage cache l'item de la bibliothèque et d'Aujourd'hui (§6.1), mais conserve son historique et ses liens aux profils.
5. **Supprimer définitivement** : seulement si l'item n'a **aucun historique** (ni `item_checks`, ni `block_sessions`). Sinon, on propose l'archivage. Confirmation qui indique les profils concernés.

**Règles et cas limites**

- **Changer le type** d'un item qui a déjà un historique : interdit, avec un message (« Cet item a déjà un historique. Crée un nouvel item pour changer de type »). Sans historique : autorisé. Passer de bloc à tâche vide la durée.
- Modifier les champs de note d'un item avec historique : autorisé. L'historique garde sa copie figée.
- Libellé en double : autorisé (pas de contrainte), mais un avertissement doux s'affiche à la création.
- Passer de « note » à « simple » vide `note_fields`.

**Tests** : validation du formulaire (fonction pure), règles de changement de type, conversion de la durée (h/min ↔ minutes), composant formulaire (création d'un bloc avec 2 champs de note, erreurs affichées).

**Critères d'acceptation**

- [ ] Je crée une tâche simple, une tâche avec 2 champs de note et un bloc de 1h30 avec 1 champ. Ils apparaissent dans la liste avec les bonnes indications.
- [ ] Je modifie un libellé, et le changement est visible partout.
- [ ] J'archive un item : il disparaît de la liste et apparaît dans « Archivés ». Je le restaure.
- [ ] Je ne peux pas supprimer un item qui a un historique. On me propose l'archivage.
- [ ] Formulaire invalide : les erreurs sont claires et placées à côté du champ concerné, et la saisie n'est pas perdue.

---

### Lot 3 — Profils et semaine type

**Objectif** : composer ses journées.
**Dépendances** : Lot 2.

**Fonctionnalités**

1. **Liste des profils** : nom, pastille de couleur, nombre d'items minimum et bonus. Créer, renommer, changer la couleur (palette fixe), supprimer (avec confirmation indiquant les jours de la semaine type concernés).
2. **Éditer un profil** :
   - liste des items du profil dans l'ordre, chacun avec son type, son **niveau** (Minimum / Bonus), son **repère** (texte libre, ≤ 80 caractères, facultatif), « Monter » / « Descendre » et « Retirer du profil » ;
   - **Ajouter** : feuille avec deux onglets. « Depuis la bibliothèque » propose les items actifs pas encore dans le profil ; « Ajouter » les place en **bonus**, en fin de liste, sans repère. « Nouvel item » reprend le formulaire du Lot 2 avec en plus niveau et repère, et crée l'item puis le lien.
   - lien « Modifier l'item » vers le formulaire de la bibliothèque, avec un rappel que la modification s'applique à tous les profils.
3. **Semaine type** : 7 lignes (lundi → dimanche), chacune avec un sélecteur de profil ou « Aucun ».
4. **Démarrage rapide** (premier lancement, quand il n'y a ni item ni profil) : un état vide guidé en 3 étapes (créer des items, créer un profil, l'assigner aux jours). Un raccourci « Utiliser ce profil tous les jours » est proposé à la création du premier profil.

**Règles et cas limites**

- Supprimer un profil supprime ses liens et ses lignes de semaine type (cascade) : la confirmation doit le dire.
- Retirer un item d'un profil ne touche pas à l'item ni à son historique.
- Un profil vide est autorisé. Aujourd'hui affichera alors un état vide adapté.
- Nom de profil en double : autorisé, avec un avertissement doux.
- Réordonnement : §5.5, avec renumérotation si besoin.

**Tests** : calcul des positions (insertion, montée, descente, renumérotation), résolution du profil du jour (§6.1) avec exception, semaine type et aucun, composant d'édition (ajout depuis la bibliothèque, changement de niveau).

**Critères d'acceptation**

- [ ] Je crée 2 profils qui partagent au moins un item, avec des niveaux et repères différents dans chacun.
- [ ] Je réordonne les items d'un profil, et l'ordre est conservé après rechargement.
- [ ] J'assigne un profil à chaque jour, et « Aucun » à un jour.
- [ ] Je supprime un profil assigné à un jour : confirmation explicite, puis ce jour passe à « Aucun ».
- [ ] Nouveau compte : le démarrage rapide me mène à une journée configurée en moins de 2 minutes.

---

### Lot 4 — Aujourd'hui (tâches, jauge, notes)

**Objectif** : l'écran principal, utilisable chaque jour pour les tâches.
**Dépendances** : Lot 3.

**Fonctionnalités**

1. **En-tête** : date complète en français, pastille du profil du jour (nom et couleur, non cliquable en v0.1), lien vers Réglages.
2. **Jauge « journée minimum »** (§6.2) et message de réussite.
3. **Checklist minimum** puis **section bonus** (« En plus, si ça vient »), dans l'ordre du profil, avec le repère affiché sous le libellé. Seules les **tâches** y figurent (les blocs sont au Lot 5, mais les blocs minimum comptent déjà dans le total de la jauge).
4. **Cocher / décocher**, avec ou sans note (§6.3) : feuille de note, affichage et modification de la note, confirmation au décochage.
5. **Emplacements prévus** pour le carrousel de blocs (Lot 5) et « Juste aujourd'hui » (Lot 6), invisibles s'ils sont vides.
6. **États** : aucun profil ce jour, profil vide, chargement, erreur.

**Cas limites**

- **Minuit, app ouverte** : l'écran passe au nouveau jour (§5.3). Les cases du nouveau jour sont vides.
- Cocher sur deux appareils : la contrainte unique empêche les doublons. Une erreur d'unicité est traitée comme un succès, et on recharge.
- Un item archivé pendant la journée disparaît d'Aujourd'hui, mais sa validation reste dans l'historique.
- Une jauge qui atteint le total puis redescend (décochage) : le message de réussite disparaît, sans autre réaction.

**Tests** : calcul de la jauge (avec blocs minimum, bonus exclus, total = 0), séparation minimum / bonus, construction de la note (copie figée, champs vides, confirmation), composant item de checklist (cocher, note, décocher avec confirmation), comportement de `useToday` au passage de minuit (horloge simulée).

**Critères d'acceptation**

- [ ] Le profil prévu pour ce jour de la semaine s'affiche, avec ses tâches minimum et bonus dans le bon ordre et leurs repères.
- [ ] Je coche une tâche simple : la jauge avance immédiatement. Je décoche : elle recule.
- [ ] Je coche une tâche avec note : la feuille s'ouvre, je saisis, je valide, et la note s'affiche sous la tâche. Je la modifie.
- [ ] Toutes les tâches minimum cochées (sans blocs minimum dans le profil) : le message de réussite apparaît.
- [ ] Jour sans profil : un état vide clair avec un lien vers la semaine type.
- [ ] En réglant l'horloge du téléphone, ou en laissant l'app ouverte à minuit : le jour change proprement.

---

### Lot 5 — Blocs

**Objectif** : démarrer, suivre et clore ses sessions, avec la note de reprise.
**Dépendances** : Lot 4.

**Fonctionnalités**

1. **Carrousel des blocs** du profil du jour (§6.4), en haut d'Aujourd'hui : défilement horizontal avec accroche, points d'indication, accessible au clavier (boutons précédent / suivant sur PC).
2. **Carte de bloc** : libellé, niveau, durée indicative, statut écrit (« À faire », « En cours », « En pause », « Fait »), chrono, dernière note avec sa date, et les actions selon l'état.
3. **Démarrer / Pause / Reprendre** avec mise à jour optimiste et calcul du chrono à partir des horodatages.
4. **Conflit « un seul en cours »** : confirmation, puis bascule (§6.4).
5. **Terminer** : feuille avec le temps modifiable et les champs de note. Validation → « Fait ».
6. **Rouvrir** un bloc fait du jour.
7. **Bandeau « bloc d'un jour précédent encore en cours »**.
8. Les blocs minimum faits comptent dans la jauge (déjà prévue au Lot 4).

**Cas limites**

- **Téléphone en veille ou onglet en arrière-plan** pendant 40 min : au retour, le chrono affiche le bon temps (calcul, pas accumulation).
- **Bloc démarré sur le téléphone, terminé sur le PC** : le PC affiche le bon état et le bon temps après rechargement.
- **Bloc oublié toute la nuit** : bandeau le lendemain, puis temps corrigé à la fin.
- **Double-tap rapide sur Démarrer** : une seule session (bouton désactivé pendant l'écriture, et contrainte unique en base).
- **Échec réseau pendant une pause** : retour à l'état précédent et message. L'utilisateur ne doit jamais croire qu'un bloc est en pause alors qu'il tourne encore en base.
- Temps corrigé à 0 : autorisé (bloc commencé par erreur).

**Tests** : fonctions de transition (démarrer, pause, reprendre, terminer, rouvrir), calcul du temps écoulé (y compris des heures de veille), recherche de la « dernière note », tri du carrousel, conversion du temps corrigé, carte de bloc dans chaque état, flux de conflit, test SQL « un seul running » (déjà présent, à garder).

**Critères d'acceptation**

- [ ] Je démarre un bloc : le chrono tourne. Je verrouille le téléphone 5 minutes : au retour, le temps est juste.
- [ ] Pause, puis reprise : le temps cumulé est conservé.
- [ ] Je démarre un 2e bloc : confirmation, puis le 1er est en pause et le 2e tourne.
- [ ] Je termine un bloc avec note : je corrige le temps, je saisis « Où j'en suis » et je valide. Le bloc passe en « Fait », en fin de carrousel, et compte dans la jauge s'il est minimum.
- [ ] Le lendemain, la carte du bloc affiche la note de la veille, avec « Hier ».
- [ ] Bloc laissé en cours avant minuit : le bandeau apparaît le lendemain et je peux le terminer.
- [ ] Démarré sur le téléphone, je le vois en cours sur le PC avec le bon temps.

---

### Lot 6 — Capture et « Juste aujourd'hui »

**Objectif** : ne plus rien oublier.
**Dépendances** : Lot 4 (section dans Aujourd'hui). Peut se faire en parallèle du Lot 5 si besoin.

**Fonctionnalités**

1. **Bouton flottant +** sur Aujourd'hui, Profils et Items (pas sur Capture, qui a son propre champ). Il ouvre la **feuille de capture rapide** : champ avec le focus automatique, « Ajouter » (Entrée sur PC), puis la feuille se ferme avec un toast « Ajouté à la Capture ». Une case « Ajouter une autre » garde la feuille ouverte pour enchaîner.
2. **Raccourci PWA** `/capture?quick=1` : ouvre directement la feuille.
3. **Onglet Capture** : champ d'ajout en haut, liste `inbox` (ordre §6.5) et compteur dans l'onglet de navigation.
4. **Actions par ligne** : Aujourd'hui · Choisir une date (Demain, raccourcis des prochains jours, sélecteur de date) · Traité (toast « Annuler ») · menu « … » avec Modifier et Supprimer.
5. **Section « Prévues »** (repliée) : tâches à venir groupées par date, avec changement de date, retour dans la Capture, modification et suppression. _(§12)_
6. **« Juste aujourd'hui »** dans Aujourd'hui : tâches `planned` du jour. Cocher → `done`, décocher → `planned`. Menu : « Retirer d'aujourd'hui » (retour dans la Capture). Les tâches faites restent visibles, cochées, jusqu'à la fin du jour.
7. **Retour des tâches non faites** à l'ouverture et au changement de jour (déjà branché au Lot 0, à vérifier avec `useToday`). En v0.1, sans badge : elles arrivent simplement en tête de la Capture.

**Cas limites**

- Capture vide (espaces seulement) : refusée, le bouton reste désactivé.
- Texte très long (> 500 caractères) : limite visible avec un compteur.
- Date choisie = aujourd'hui : même effet que « Aujourd'hui ».
- « Annuler » après Traité : la ligne revient à sa position.
- Capture ajoutée hors ligne : erreur claire et **texte conservé dans le champ** pour réessayer. Rien n'est perdu.
- Une tâche prévue à J+3 puis remise dans la Capture à J+1 : plus de date prévue, statut `inbox`.

**Tests** : chaque transition de §6.5 (fonctions pures), tri de la Capture, regroupement des « Prévues » par date, validation du texte, feuille de capture rapide (focus, Entrée, « Ajouter une autre »), annulation de Traité, test SQL de `return_overdue_captures` (déjà présent, à étendre aux tâches `done` qui ne doivent **pas** revenir).

**Critères d'acceptation**

- [ ] Depuis n'importe quel écran principal, je capture une idée en moins de 3 secondes.
- [ ] Le raccourci « Capture rapide » de l'icône Android ouvre directement la saisie.
- [ ] J'envoie une capture vers Aujourd'hui : elle apparaît dans « Juste aujourd'hui ». Je la coche.
- [ ] J'envoie une capture à demain : elle apparaît dans « Prévues ». Le lendemain, elle est dans « Juste aujourd'hui ».
- [ ] Une tâche prévue hier et non faite est revenue en tête de la Capture.
- [ ] Traité, puis Annuler : la ligne revient.
- [ ] En mode avion, j'essaie d'ajouter une capture : message clair, et le texte est toujours là.

---

### Lot 7 — Finition, PWA et sortie de la v0.1

**Objectif** : passer de « ça marche » à « je l'utilise tous les jours sans y penser ».
**Dépendances** : Lots 1 à 6.

**Fonctionnalités**

1. **Mise à jour de l'app** : quand une nouvelle version est déployée, l'app installée la récupère. Choisir entre une mise à jour silencieuse au prochain lancement ou un toast « Nouvelle version disponible, [Recharger] », **sans jamais recharger pendant une saisie**.
2. **Passe accessibilité** (§3.5) sur tous les écrans, au clavier et avec le lecteur d'écran Android (TalkBack) sur les parcours principaux.
3. **Passe responsive** : 360 px, 412 px, tablette, PC 1280 px et plus.
4. **Passe textes** : relecture de tous les messages, pluriels, cohérence du vocabulaire (« item », « bloc », « tâche », « capture »).
5. **Passe performance de base** : pas de requête en double au chargement d'Aujourd'hui (regrouper ce qui peut l'être), pas de re-rendu toutes les secondes en dehors de la carte du bloc en cours.
6. **Session de chasse aux bugs** : une heure à utiliser l'app « mal » (taps rapides, réseau coupé, deux appareils, retour arrière dans les feuilles, rotation).
7. **README** à jour (captures d'écran de la v0.1, installation), **tag `v0.1.0`**, notes de version.

**Critères d'acceptation**

- [ ] Toute la checklist de recette transversale (§4.4) passe.
- [ ] Aucun bug bloquant ou de perte de données ouvert. Les autres sont dans `backlog.md`.
- [ ] Un nouveau déploiement est récupéré par l'app installée, sans perte de saisie.
- [ ] Le tag `v0.1.0` est posé.

---

### Lot 8 — Rodage (1 semaine d'usage réel)

**Objectif** : valider l'outil dans la vraie vie avant d'attaquer la v0.2.

- Utiliser Cairn **tous les jours pendant une semaine**, en remplacement du papier.
- Chaque friction est notée… **dans la Capture de Cairn** (puis reportée dans `backlog.md`).
- En fin de semaine : tri du backlog en 3 colonnes (correctif v0.1.x / v0.2 / plus tard), petite version corrective si nécessaire, puis on démarre la v0.2.
- Les données de cette semaine serviront de jeu réel pour concevoir l'écran Semaine.

---

## 8. Risques techniques et parades

| #   | Risque                                                                                     | Impact                                         | Parade                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | **Dates et fuseaux** : jour calculé en UTC, décalage autour de minuit, changement d'heure. | Mauvais jour, coches sur la mauvaise date.     | `toLocalISODate()` partout, date du jour passée au serveur, tests en Europe/Paris autour de minuit et des changements d'heure, `useToday()`. |
| R2  | **Chrono faux** après une veille ou entre appareils.                                       | Stats fausses, perte de confiance.             | Calcul à partir de `resumed_at` et `elapsed_seconds`. Jamais de compteur cumulé côté client. Temps modifiable à la fin.                      |
| R3  | **Conflits entre deux appareils** (bloc démarré des deux côtés, double coche).             | Erreurs ou doublons.                           | Contraintes uniques en base, erreurs d'unicité traitées comme « déjà fait » puis rechargement, rechargement au focus.                        |
| R4  | **Mises à jour optimistes mal annulées.**                                                  | L'écran ment sur l'état réel.                  | Retour arrière systématique avec TanStack Query, et test de l'échec pour chaque mutation critique.                                           |
| R5  | **Erreur de RLS** sur une future table.                                                    | Fuite de données entre comptes (dépôt public). | Règle dans `CLAUDE.md` : toute table a `user_id` + RLS. Tests SQL en CI qui vérifient l'isolation.                                           |
| R6  | **Projet Supabase mis en pause** après 7 jours d'inactivité.                               | App inutilisable.                              | L'usage quotidien l'évite. Sinon, restauration depuis le tableau de bord (les données sont conservées). Noter la procédure dans le README.   |
| R7  | **PWA bloquée sur une vieille version** (cache du service worker).                         | Correctifs invisibles.                         | `autoUpdate`, stratégie du Lot 7, numéro de version visible dans Réglages pour vérifier.                                                     |
| R8  | **Limite d'envoi d'emails** de Supabase.                                                   | Connexion impossible pendant un moment.        | Session longue (pas de déconnexion inutile). Si ça bloque : SMTP gratuit (par exemple Resend) branché dans Supabase.                         |
| R9  | **Clavier Android qui masque les champs** dans les feuilles du bas.                        | Saisie pénible.                                | `BottomSheet` basée sur `visualViewport` / `dvh`, testée sur téléphone dès le Lot 1.                                                         |
| R10 | **Suppression d'items ou de profils avec historique.**                                     | Perte de l'historique des stats.               | Archivage au lieu de suppression dès qu'il y a un historique. Cascades expliquées dans les confirmations.                                    |
| R11 | **Réordonnement** : collisions de positions.                                               | Ordre incohérent.                              | Positions espacées et renumérotation (§5.5), avec tests.                                                                                     |
| R12 | **Dérive de Claude Code** (hors périmètre, styles en dur, nouvelles dépendances).          | Dette, incohérence.                            | Prompt par lot qui cite ce plan, `CLAUDE.md` strict, petits commits, relecture du diff avant merge, refus de toute dépendance non validée.   |
| R13 | **Taille du bundle** (~540 kB).                                                            | Premier chargement lent sur mobile.            | Acceptable en v0.1 (l'app est en cache ensuite). Découpage par page en v0.3.                                                                 |
| R14 | **Schéma insuffisant** découvert en cours de lot.                                          | Blocage.                                       | Nouvelle migration selon §5.7, sans jamais modifier `0001`. Traité comme un imprévu (§9.3).                                                  |

---

## 9. Gestion des imprévus

### 9.1 Nouvelles idées (le piège principal)

- Toute idée pendant un lot → **une ligne dans `docs/backlog.md`** (ou dans la Capture de Cairn), puis on revient au lot.
- On n'ajoute rien à un lot en cours, sauf si sans ça, le lot ne peut pas atteindre ses critères d'acceptation.
- Le backlog est trié **entre deux lots**, jamais pendant.

### 9.2 Bugs

| Gravité      | Définition                                              | Traitement                                                                                 |
| ------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **Bloquant** | Perte de données, app inutilisable, faille de sécurité. | On arrête tout et on corrige, avec un test qui le reproduit, puis un déploiement immédiat. |
| **Gênant**   | Un parcours est pénible mais faisable.                  | Corrigé dans le lot en cours s'il le concerne, sinon dans le lot suivant.                  |
| **Mineur**   | Visuel ou texte.                                        | Backlog, traité au Lot 7 ou plus tard.                                                     |

### 9.3 Problème technique imprévu (schéma, limite d'une librairie, comportement Android)

1. **Timebox** : 1 heure maximum à chercher seul ou avec Claude Code.
2. Si ce n'est pas résolu : on note le problème précisément dans `progress.md`, on cherche **une solution plus simple** qui respecte les critères d'acceptation (quitte à repousser une partie au backlog), et on en discute avant de forcer.
3. Toute décision de contournement est notée dans `docs/architecture.md`.

### 9.4 Lot plus long que prévu

- Au-delà de 1,5 fois l'estimation : on s'arrête et on découpe. Qu'est-ce qui est indispensable pour les critères d'acceptation ? Le reste devient un lot « bis » ou part au backlog.
- **On ne sacrifie jamais les tests ni la gestion des erreurs** pour tenir un délai. On sacrifie du périmètre.

### 9.5 Interruptions (semaines chargées, baisse d'envie, priorités ailleurs)

- Le projet est conçu pour être **mis en pause sans coût** : chaque session se termine par une mise à jour de `docs/progress.md` (dernière étape faite, **prochaine étape précise**, problèmes en cours).
- Reprise : relire `progress.md`, relancer `npm install` et les tests, vérifier que la preview Vercel fonctionne, puis reprendre l'étape notée.
- Une branche en cours depuis plus d'une semaine est rebasée sur `main` avant de continuer.
- Les autres projets prioritaires passent avant : Cairn se code sur le temps prévu pour lui, jamais à la place d'autre chose.

### 9.6 Session Claude Code qui part dans le mauvais sens

- Commits locaux par étape, donc on peut toujours revenir en arrière (`git reset --hard <commit>` ou `git revert`).
- Si un diff touche des fichiers hors du périmètre du lot : on refuse et on relance avec un prompt plus précis.
- Le prompt de chaque lot rappelle : « lis `docs/mvp-plan.md` §X, respecte `CLAUDE.md`, ne fais que le lot X ».

---

## 10. Workflow par lot

1. **Préparer** : relire le lot dans ce plan, mettre `progress.md` à jour (« Lot X démarré »).
2. **Branche** : `git switch -c feat/lot-X-nom`.
3. **Prompt Claude Code** (gabarit) :
   > Lis `CLAUDE.md`, `docs/product-spec.md` et `docs/mvp-plan.md` (§3, §4, §5, §6 et **Lot X**). Réalise uniquement le Lot X, en respectant ses règles, ses cas limites et ses tests. Fais des commits locaux par étape, ne pousse pas. Termine par un résumé : ce qui est fait, les écarts avec le plan, les points à vérifier en recette, et la liste des critères d'acceptation avec leur statut selon toi.
4. **Relire** le diff (périmètre, styles en dur, dépendances, tests présents).
5. **Pousser** la branche → preview Vercel.
6. **Recette** sur le téléphone (app installée pointée sur la preview si besoin, ou après merge) et sur PC : les critères d'acceptation et la checklist §4.4.
7. **Corriger**, puis recette à nouveau.
8. **Merger** sur `main` (déploiement de production) et mettre à jour `progress.md` (« Lot X terminé », prochaine étape).

---

## 11. Estimation

En **après-midis de travail** (~2 à 3 h, avec Claude Code). Ce sont des ordres de grandeur : la marge de §9.4 s'applique.

| Lot                         | Estimation                                  |
| --------------------------- | ------------------------------------------- |
| 1 — Fondations et shell     | 2 à 3                                       |
| 2 — Items                   | 1 à 2                                       |
| 3 — Profils et semaine type | 2                                           |
| 4 — Aujourd'hui             | 2                                           |
| 5 — Blocs                   | 2 à 3                                       |
| 6 — Capture                 | 2                                           |
| 7 — Finition et sortie      | 1 à 2                                       |
| **Total développement**     | **≈ 12 à 16 après-midis**                   |
| 8 — Rodage                  | 1 semaine d'usage, plus 1 après-midi de tri |

---

## 12. Décisions à valider avant de démarrer

Ce plan prend quelques décisions qui n'avaient pas encore été tranchées. À confirmer (ou modifier) avant le Lot 1 :

1. **Onglet Semaine masqué en v0.1** : 4 onglets visibles, Semaine apparaît en v0.2. (Alternative : un onglet présent avec un état « Bientôt ».)
2. **TanStack Query** comme seule nouvelle dépendance structurante, pour le cache, les mises à jour optimistes et le rechargement au focus.
3. **Temps modifiable à la fin d'un bloc**, pour corriger un oubli d'arrêt.
4. **Réouverture** d'un bloc fait le jour même.
5. **Section « Prévues »** dans la Capture, pour voir et modifier les tâches à venir.
6. **Réordonnement par boutons Monter / Descendre** en v0.1 (glisser-déposer en v0.3).
7. **Archivage** des items qui ont un historique, au lieu de la suppression. Pas de changement de type une fois qu'un historique existe.
8. **Démarrage rapide** guidé pour un nouveau compte.
9. **Écran Réglages** minimal (compte, déconnexion, version).
10. **Tests E2E automatisés repoussés en v0.3.** En v0.1, la recette manuelle structurée les remplace.
