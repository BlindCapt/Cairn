# Lot 6 — Capture et « Juste aujourd'hui »

## En bref

On note une idée en 2 secondes depuis n'importe quel écran principal (bouton + flottant), ou directement depuis le raccourci « Capture rapide » de l'icône Android. Dans l'onglet Capture, chaque ligne sort par l'une des 3 sorties : Aujourd'hui, une date, ou Traité (avec « Annuler »). Les tâches du jour apparaissent dans « Juste aujourd'hui » sur Aujourd'hui, où on les coche ; une tâche prévue et non faite revient en tête de la Capture, jamais reportée automatiquement.

## Ce qui a été fait

- **Règles de la Capture** (`features/capture/domain.ts`) : validation du texte (vide refusé, 500 caractères max), transitions §6.5, tri (revenues d'abord, puis les plus récentes), « Prévues » groupées par date, raccourcis de date, « Juste aujourd'hui » (prévues aujourd'hui + faites depuis minuit, heure locale), dates passées refusées.
- **Données** : une liste par jour (à trier, prévues, faites aujourd'hui), création qui attend le serveur (texte conservé en cas d'échec), changements optimistes avec retour arrière, suppression ; la Capture se recharge quand des tâches non faites sont revenues (ouverture ou changement de jour).
- **Capture rapide** : bouton + sur Aujourd'hui, Profils et Items ; feuille avec le champ actif, « Ajouter » (Entrée sur PC), toast « Ajouté à la Capture », case « Ajouter une autre », compteur de caractères ; raccourci PWA `/capture?quick=1`.
- **Onglet Capture** : champ d'ajout, liste « À trier · n », actions Aujourd'hui / Choisir une date / Traité (+ Annuler) / « … » (Modifier, Supprimer avec confirmation), section « Prévues » repliée (changer la date, remettre dans la Capture, modifier, supprimer), compteur dans l'onglet de navigation.
- **« Juste aujourd'hui »** dans Aujourd'hui (aussi un jour sans profil) : cocher / décocher, « Retirer d'aujourd'hui » (+ Annuler) ; non compté dans la jauge.

## À savoir

- **Décisions prises seul** (`docs/decisions.md`) :
  - D-031 : une tâche faite perd sa date prévue (règle du schéma) et reste visible grâce à son heure de fin, jusqu'à minuit.
  - D-032 : replanifier une tâche revenue efface « revenue » ; « Annuler » après « Traité » restaure exactement l'état précédent.
  - D-033 : « … » ouvre une feuille d'actions ; « Retirer d'aujourd'hui » est un bouton direct. Copier, badge « revenue » et raccourcis clavier : v0.2 / v0.3 (comme prévu).
  - D-034 : bouton flottant affiché par le shell selon l'écran ; compteur « Capture · n ».
- **Branches** : `feat/lot-6-capture` part de `feat/lot-5-blocks` (D-012). Ordre de merge : 2, 3, 4, 5, 6.
- **Écarts avec le plan** : aucun.
- **Limites connues** : pas d'écran des captures traitées (B-16) ; le sélecteur de date accepte aujourd'hui mais les raccourcis commencent à demain (B-17).
- **Nouvelles dépendances** : aucune.

## Tests

- **43 tests ajoutés** (492 au total). Les tests SQL de `return_overdue_captures` (dont « une tâche faite ne revient pas ») étaient déjà en place depuis le Lot 1.
- Couverts : validation du texte, chaque transition §6.5, tri de la Capture, « Prévues », tâche prévue à J+3 remise à J+1 (plus de date), « Juste aujourd'hui » autour de minuit (UTC / heure locale), raccourcis et dates passées ; optimisme et retour arrière, « Annuler » qui ramène une ligne disparue de la liste, création échouée sans perte ; capture rapide (focus, bouton désactivé si vide, Entrée, « Ajouter une autre », compteur, hors ligne avec texte conservé) ; écran Capture (ordre, ajout, Aujourd'hui, Demain → « Prévues », date passée refusée, Traité + Annuler à sa place, modifier, supprimer, remettre dans la Capture, `?quick=1`, erreur + Réessayer) ; « Juste aujourd'hui » (masqué si vide, cocher / décocher, retirer + Annuler, échec, tâche du lendemain) ; Aujourd'hui sans profil ; bouton flottant présent sur Aujourd'hui, absent sur Capture ; rechargement après retour des tâches non faites.
- **Non couvert automatiquement** : le raccourci d'icône Android lui-même, le sélecteur de date du téléphone.

## Recette à faire (sur téléphone + PC)

- [ ] **Capture en moins de 3 s** : depuis Aujourd'hui, Profils et Items → bouton + → taper → « Ajouter » (ou Entrée sur PC) → toast « Ajouté à la Capture ». Essayer « Ajouter une autre ».
- [ ] **Raccourci Android** : appui long sur l'icône de Cairn → « Capture rapide » → la saisie s'ouvre directement. (Si le raccourci n'apparaît pas, réinstaller l'app : Android lit les raccourcis à l'installation.)
- [ ] **→ Aujourd'hui** : dans Capture, « Aujourd'hui » sur une ligne → elle apparaît dans « Juste aujourd'hui » sur Aujourd'hui → la cocher (elle reste visible, cochée).
- [ ] **→ Demain** : « Choisir une date » → « Demain » → elle apparaît dans « Prévues » (à déplier) ; le lendemain, elle est dans « Juste aujourd'hui ».
- [ ] **Retour d'une tâche non faite** : laisser une tâche de « Juste aujourd'hui » non cochée → le lendemain, elle est en tête de la Capture.
- [ ] **Traité puis Annuler** → la ligne revient à sa place.
- [ ] **Mode avion** : ajouter une capture → message clair, le texte est toujours dans le champ ; réseau revenu → « Ajouter » fonctionne.
- [ ] **Compteur** : l'onglet affiche « Capture · n » quand il reste des lignes à trier.
- [ ] **Checklist transversale §4.4 du plan** (clavier dans la feuille de capture rapide, 360 px).

## Actions manuelles requises de ma part

- Aucune.

## Ajouté au backlog

- B-16 : retrouver les captures traitées.
- B-17 : raccourci « Aujourd'hui » dans la feuille de date.

## Preview

Branche `feat/lot-6-capture` : URL dans Vercel → _Deployments_, ou dans le statut « Vercel » du dernier commit sur GitHub.
