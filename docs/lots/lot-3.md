# Lot 3 — Profils et semaine type

## En bref

On compose maintenant ses journées : des profils (nom, couleur) qui rassemblent des items de la bibliothèque, chacun avec un niveau (minimum ou bonus), un repère et un ordre propres au profil. La semaine type associe un profil (ou « Aucun ») à chaque jour. Un nouveau compte est guidé en 3 étapes depuis Aujourd'hui jusqu'à une journée configurée.

## Ce qui a été fait

- **Règles des profils** (fonctions pures) : positions espacées (10, 20, 30…) avec placement entre voisins et renumérotation quand il n'y a plus de place, profil du jour (§6.1 : exception, sinon semaine type, sinon aucun), compteurs minimum / bonus sans les items archivés, résumés (« 4 items minimum · 1 bonus »), messages de suppression (« Lundi et mardi passeront à « Aucun » »), validation du nom et du repère.
- **Accès aux données** : profils, liens profil ↔ item, semaine type ; mises à jour optimistes avec retour arrière (niveau, repère, ordre, retrait, semaine type).
- **Écran Profils** : liste avec couleur et compteurs, « Nouveau » (nom, couleur, et pour le premier profil « Utiliser ce profil tous les jours »), **semaine type** avec un sélecteur par jour. Nouveau composant partagé `SelectField`.
- **Édition d'un profil** (`/profiles/:id`) : nom et couleur (« Enregistrer »), items du profil avec niveau Minimum / Bonus, repère (enregistré en quittant le champ), Monter / Descendre, Retirer (toast « Annuler »), « Modifier l'item » (formulaire de la bibliothèque, avec le rappel que ça s'applique à tous les profils), suppression du profil avec confirmation nommant les jours concernés.
- **Feuille « Ajouter »** : onglet « Depuis la bibliothèque » (items actifs pas encore dans le profil, ajoutés en bonus, en fin de liste, sans repère) et onglet « Nouvel item » (formulaire du Lot 2 + niveau + repère, crée l'item puis le lien).
- **Démarrage rapide** sur Aujourd'hui tant qu'il manque un item, un profil ou un jour assigné.
- Test SQL supplémentaire : écriture de la semaine type comme le fait l'app (upsert), retour à « Aucun », suppression d'un profil qui libère ses jours, isolation entre utilisateurs.

## À savoir

- **Décisions prises seul** (`docs/decisions.md`) :
  - D-019 : nom / couleur avec « Enregistrer », réglages d'items enregistrés aussitôt, repère en quittant le champ.
  - D-020 : après « Créer », on arrive sur l'édition du profil ; couleur par défaut = première couleur libre ; « tous les jours » coché par défaut pour le premier profil.
  - D-021 : le démarrage rapide reste sur Aujourd'hui tant que la configuration est incomplète.
  - D-022 : semaine type avec le sélecteur natif du téléphone, enregistrée aussitôt.
  - D-023 : un item archivé reste visible (badge « Archivé ») dans l'édition du profil pour pouvoir le retirer, sans compter.
- **Branches** : `feat/lot-3-profiles` part de `feat/lot-2-items` (D-012). Merger le Lot 2, puis le Lot 3.
- **Écarts avec le plan** : aucun. Recherche dans la feuille « Ajouter » (visible sur la maquette) non faite : prévue en v0.3 (B-09).
- **Limites connues** : une renumérotation complète enregistre plusieurs lignes sans transaction (B-11, rare) ; l'ordre des profils eux-mêmes suit leur création (B-10). Aujourd'hui n'affiche pas encore la journée (Lot 4) : une fois configuré, il montre « Ta journée apparaîtra ici ».
- **Nouvelles dépendances** : aucune.

## Tests

- **56 tests ajoutés** (328 au total) + **4 vérifications SQL** (52 au total).
- Couverts : positions (montée, descente, haut, bas, bords, renumérotation sans place ou avec collisions, 30 déplacements successifs sans doublon), profil du jour (exception, semaine type, aucun, autre date), jours concernés et messages, compteurs sans archivés, résumés, noms et repères ; optimisme et retour arrière (ordre, retrait, semaine type) ; écran Profils (liste et compteurs, état vide, premier profil « tous les jours », doublon, nom obligatoire, semaine type et « Aucun », erreur + Réessayer) ; édition (réglages par profil pour un même item, niveau, repère normalisé, ordre conservé côté serveur, retrait + Annuler, ajout depuis la bibliothèque en bonus / fin / sans repère, nouvel item avec niveau et repère, renommer / recolorer, suppression avec jours nommés puis retour à la liste, profil vide, profil introuvable) ; démarrage rapide.
- **Non couvert automatiquement** : rendu visuel, sélecteur natif sur téléphone, durée réelle du démarrage rapide.

## Correction après livraison

- La CI de cette branche était rouge à la livraison (non vérifiée de mon côté) : des tests chargeaient le client Supabase sans `.env.local`, absent en CI. Les tests ont maintenant des réglages factices (`vite.config.ts`), et un test d'effet a été rendu asynchrone. CI verte depuis.

## Recette à faire (sur téléphone + PC)

- [ ] **Deux profils qui partagent un item** : Profils → « Nouveau » → « Semaine » → dans l'édition, « Ajouter » → ajouter 2 items de la bibliothèque, passer l'un en « Minimum » et lui donner un repère (« après le déjeuner »). Créer « Week-end », y ajouter le même item, le laisser en « Bonus » avec un autre repère. → Chaque profil garde ses propres réglages ; la liste des profils affiche les bons compteurs.
- [ ] **Réordonner** : dans un profil, « Descendre » / « Monter » un item → recharger la page (ou rouvrir l'app) → l'ordre est conservé.
- [ ] **Semaine type** : Profils → « Semaine type » → choisir un profil pour chaque jour, et « Aucun » pour un jour → recharger → c'est conservé.
- [ ] **Supprimer un profil assigné** : ouvrir un profil assigné à des jours → « Supprimer ce profil » → la confirmation nomme les jours (« Lundi et mardi passeront à « Aucun » ») → confirmer → retour à la liste, ces jours sont sur « Aucun ».
- [ ] **Démarrage rapide (nouveau compte)** : se connecter avec une adresse jamais utilisée → Aujourd'hui affiche « Bienvenue dans Cairn » et 3 étapes → créer 1 ou 2 items → créer un profil (case « Utiliser ce profil tous les jours » cochée) → y ajouter les items → revenir sur Aujourd'hui : le guide a disparu. Chronométrer : moins de 2 minutes.
- [ ] **Nouvel item depuis un profil** : « Ajouter » → « Nouvel item » → libellé, niveau Minimum, repère → « Créer et ajouter » → l'item est dans le profil et dans la bibliothèque.
- [ ] **Retirer + Annuler** : retirer un item d'un profil → toast « Annuler » → il revient à sa place avec ses réglages.
- [ ] **Checklist transversale §4.4 du plan** (notamment : clavier dans la feuille « Nouvel item », sélecteurs de la semaine type sur téléphone, 360 px).

## Actions manuelles requises de ma part

- Aucune (pas de migration).

## Ajouté au backlog

- B-09 : recherche dans « Depuis la bibliothèque » (v0.3).
- B-10 : réordonner les profils eux-mêmes.
- B-11 : renumérotation sans transaction.

## Preview

Branche `feat/lot-3-profiles` : URL dans Vercel → _Deployments_, ou dans le statut « Vercel » du dernier commit sur GitHub.
