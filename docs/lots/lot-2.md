# Lot 2 — Items (bibliothèque)

## En bref

L'onglet Items fonctionne : on crée, modifie, archive, restaure et supprime ses tâches et ses blocs. Chaque item a un type (tâche ou bloc), une durée indicative pour les blocs, et une validation simple ou avec une note (1 à 5 champs libres, réordonnables). Les erreurs de saisie s'affichent à côté du champ, et rien de ce qui a été tapé n'est perdu en cas d'échec réseau.

## Ce qui a été fait

- **Règles des items** (fonctions pures, `features/items/domain.ts`) : validation (libellé 1–200, durée > 0, 1 à 5 champs de note de 1–60 caractères), normalisation des espaces, verrouillage du type quand il y a un historique, tri français, libellé en double, résumés (« 1 h 30 · Note : 1 champ »). Utilitaire de pluriel partagé.
- **Accès aux données et hooks** : liste, création, modification, archivage / restauration et suppression optimistes avec retour arrière, usage d'un item (historique, profils concernés).
- **Formulaire d'item** dans une feuille du bas : libellé, Tâche / Bloc, durée en heures + minutes, « Cocher suffit » / « Demander une note », champs de note avec ajout, retrait, Monter / Descendre ; erreurs à côté des champs dès la première tentative, focus sur le premier champ en erreur, avertissement doux si le libellé existe déjà. Prévu pour être repris au Lot 3 (« Nouvel item » depuis un profil). (`83fed51`)
- **Écran Items** : liste des items actifs triés par libellé, avec type, durée et validation ; « Nouvel item » ; un tap ouvre la modification ; « Archiver » (toast « Annuler ») ; « Supprimer définitivement » avec confirmation qui nomme les profils, ou proposition d'archivage si l'item a un historique. (`e481713`)
- **Écran Items archivés** (`/items/archived`, lien en bas de la bibliothèque) : liste et « Restaurer » (toast « Annuler »). (`e481713`)
- `ConfirmDialog` peut désactiver seulement son bouton de confirmation (attente de la vérification de l'historique). (`a3add7d`)

## À savoir

- **Décisions prises seul** (détail dans `docs/decisions.md`) :
  - D-012 : lots enchaînés sans attendre la recette ; chaque branche part de la précédente, `main` ne reçoit un lot qu'après ton « Recette OK ». **Pour merger : Lot 2 d'abord, puis les suivants dans l'ordre.**
  - D-013 : écran dédié aux items archivés, lien affiché seulement s'il y en a.
  - D-014 : créer / enregistrer attendent le serveur (la feuille reste ouverte si ça échoue) ; archiver, restaurer, supprimer sont instantanés avec retour arrière.
  - D-015 : doublon détecté sans casse ni accents, items archivés compris.
  - D-016 : après un changement d'item, tout le cache est rechargé (libellé à jour partout).
  - D-017 : le type reste verrouillé tant que l'historique n'est pas vérifié (ou si la vérification échoue).
  - D-018 : suppression toujours confirmée ; archivage avec « Annuler ».
- **Écarts avec le plan** : aucun.
- **Limites connues** :
  - « Je modifie un libellé, et le changement est visible partout » : à ce stade, seuls Items et la feuille l'affichent ; Profils et Aujourd'hui arrivent aux Lots 3 et 4 et profiteront du rechargement global.
  - La vérification « pas d'historique » avant suppression est faite par l'app, pas par la base (B-07).
  - Aucun historique n'existe encore (il arrive avec Aujourd'hui) : le cas « item avec historique » est couvert par les tests, pas encore vérifiable à la main.
- **Nouvelles dépendances** : aucune.

## Tests

- **65 tests ajoutés** (272 au total).
- Couverts : toutes les règles de validation et leurs limites (200 / 201 caractères, durée 0, 0 / 5 / 6 champs, champ vide ou trop long à son index), normalisation, bloc → tâche qui vide la durée, note → simple qui vide les champs, verrouillage du type, tri français (accents, nombres), doublon (casse, accents, archivés), résumés et pluriels ; archivage et suppression optimistes avec retour arrière ; usage d'un item (historique par tâches ou par blocs, profils) ; formulaire (création d'un bloc de 1 h 30 avec 2 champs, erreurs à côté des champs, focus, saisie conservée en cas d'échec, doublon, 5 champs maximum, Monter / Descendre / Retirer, type verrouillé, champs de note modifiables malgré l'historique) ; écrans (chargement, vide, erreur + Réessayer, liste et indications, archivage + Annuler, échec d'archivage, suppression avec profils nommés, suppression refusée → archivage, archivés + restauration).
- **Non couvert automatiquement** : rendu visuel, clavier mobile dans la feuille, cas « historique » réel en base (pas encore d'historique avant le Lot 4).

## Recette à faire (sur téléphone + PC)

- [ ] **Créer 3 items** (Items → « Créer un item » / « Nouvel item ») :
  - une tâche simple ;
  - une tâche « Demander une note » avec 2 champs (« Ajouter un champ ») ;
  - un bloc de 1 h 30 (Heures 1, Minutes 30) avec 1 champ.
    → La liste les montre triés par libellé : « Tâche · Simple », « Tâche · Note : 2 champs », « Bloc · 1 h 30 · Note : 1 champ ».
- [ ] **Modifier un libellé** : toucher un item, changer le libellé, « Enregistrer » → toast « Modifications enregistrées », la liste est à jour (et après rechargement).
- [ ] **Archiver puis restaurer** : toucher un item → « Archiver » → il disparaît, toast « Annuler » (le tester une fois) ; archiver à nouveau → lien « Items archivés (1) » en bas → « Restaurer » → il revient dans la liste.
- [ ] **Suppression** : toucher un item → « Supprimer définitivement » → confirmation → supprimé. (Le refus pour un item avec historique sera vérifiable dès qu'on pourra cocher, au Lot 4.)
- [ ] **Formulaire invalide** : « Créer » sans libellé, avec une durée de 0 min et un champ de note vide → messages à côté de chaque champ, le focus va sur le libellé, rien n'est effacé ; corriger → les messages disparaissent.
- [ ] **Doublon** : créer un item avec le même nom qu'un autre (casse différente) → avertissement doux, création quand même possible.
- [ ] **Mode avion** pendant « Créer » → message calme dans la feuille, saisie conservée, réessayer une fois le réseau revenu.
- [ ] **Checklist transversale §4.4 du plan**, en particulier le clavier dans la feuille d'item (dernier champ de note visible, bouton « Créer » atteignable).

## Actions manuelles requises de ma part

- Aucune (pas de migration, pas de variable d'environnement).

## Ajouté au backlog

- B-07 : garantir côté base qu'un item avec historique ne peut pas être supprimé (migration).
- B-08 : prévenir avant de fermer une feuille d'item modifiée.

## Preview

Branche `feat/lot-2-items` : URL dans Vercel → _Deployments_, ou dans le statut « Vercel » du dernier commit sur GitHub.
