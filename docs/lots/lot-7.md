# Lot 7 — Finition, PWA et sortie de la v0.1

## En bref

La v0.1 est prête à sortir. L'app installée récupère les nouvelles versions sans jamais se recharger pendant une saisie : un bandeau propose « Recharger ». Une passe de relecture a corrigé deux défauts : après une déconnexion, les données en cache sont maintenant oubliées, et les toasts ne chevauchent plus le bouton +. Le README et les notes de version sont à jour. Le tag `v0.1.0` sera posé après tes recettes et le merge des Lots 2 à 7 dans `main`.

## Ce qui a été fait

- **Mise à jour de l'app** : service worker en mode « prompt », vérification toutes les heures et au retour au premier plan, bandeau « Nouvelle version disponible » avec « Recharger » / « Plus tard ». Version `0.1.0` (visible dans Réglages).
- **Accessibilité** : le carrousel défile sans animation si le téléphone demande de réduire les animations ; relecture des rôles, titres et libellés (rien d'autre à corriger).
- **Textes** : relecture de tous les messages (pluriels, vocabulaire item / bloc / tâche / capture) : rien à corriger.
- **Performance** : vérifié que l'ouverture d'Aujourd'hui ne lance pas deux fois la même requête (les écrans partagent le cache) et que seul le bloc en cours (et la feuille « Terminer ») se redessine chaque seconde.
- **Chasse aux bugs** (relecture des parcours) :
  - le cache de données est vidé à la déconnexion (un autre compte sur le même appareil pouvait brièvement voir les données précédentes) ;
  - les toasts s'affichent au-dessus du bouton + sur petit écran.
- **README** (fonctionnalités de la v0.1) et **notes de version** `docs/release-notes/v0.1.0.md`.

## À savoir

- **Décisions prises seul** : D-035 (mise à jour proposée, jamais imposée), D-036 (page de vérification des composants conservée, cache vidé à la déconnexion).
- **Passage au nouveau mode de mise à jour** : l'app déjà installée (mode automatique du Lot 1) passera au nouveau mode au premier redémarrage complet après le déploiement (fermer l'app depuis les applications récentes, puis la rouvrir). Ensuite, les versions suivantes seront proposées avec « Recharger ».
- **Captures d'écran du README** : non ajoutées. Je ne peux pas faire de captures sans outil de navigateur (il faudrait une nouvelle dépendance). À faire à la main si tu le souhaites.
- **Ce qui ne peut être fait que par toi** : la lecture par TalkBack, les essais à 360 / 412 px, tablette et PC 1280 px, et l'heure à « utiliser l'app mal » sur deux appareils. Ils sont dans la recette ci-dessous.
- **Branches** : `feat/lot-7-release` part de `feat/lot-6-capture` (D-012). Ordre de merge : 2, 3, 4, 5, 6, 7, puis tag `v0.1.0`.
- **Backlog** : B-02 et B-03 traités. Aucun bug bloquant ni de perte de données ouvert à ma connaissance.
- **Nouvelles dépendances** : aucune (`workbox-window` est déjà fourni par `vite-plugin-pwa`).

## Tests

- **7 tests ajoutés** (499 au total) : bandeau de mise à jour (absent, « Recharger », « Plus tard », vérification horaire et au retour), animations réduites, cache oublié à la déconnexion (le test échoue sans le correctif).
- **Non couvert automatiquement** : vraie mise à jour d'une app installée, TalkBack, rendu réel aux différentes tailles.

## Recette à faire (sur téléphone + PC)

- [ ] **Checklist transversale §4.4 du plan**, en entier :
  - app installée : ouverture, tous les onglets, retour Android ;
  - rotation et petit écran (360 px) : rien ne déborde ;
  - clavier ouvert dans une feuille : le champ reste visible, le bouton de validation est atteignable ;
  - mode avion pendant une action : message clair, rien de perdu, l'action peut être relancée ;
  - même compte sur PC et téléphone : un changement sur l'un apparaît sur l'autre au retour au premier plan ;
  - navigation au clavier sur PC : tout est atteignable, le focus est visible ;
  - après un nouveau déploiement : l'app installée récupère la nouvelle version.
- [ ] **Mise à jour sans perte de saisie** : ouvrir une feuille (capture ou note) et commencer à taper ; pendant ce temps, déployer une nouvelle version (merge d'un commit) ; revenir dans l'app → le bandeau « Nouvelle version disponible » apparaît, la saisie est intacte ; « Recharger » → la version dans Réglages a changé. (La toute première fois, voir « Passage au nouveau mode » ci-dessus.)
- [ ] **TalkBack** sur les parcours principaux : cocher une tâche, démarrer / terminer un bloc, capturer.
- [ ] **Tailles** : 360 px, 412 px, tablette, PC 1280 px et plus.
- [ ] **Une heure à utiliser l'app « mal »** : taps rapides, réseau coupé, deux appareils, retour arrière dans les feuilles (B-01), rotation. Toute friction va dans la Capture, puis dans `docs/backlog.md`.
- [ ] **Déconnexion** puis connexion avec un autre compte sur le même appareil → aucune donnée du premier compte n'apparaît.
- [ ] Après tes « Recette OK » des Lots 2 à 7 : je merge dans l'ordre, je vérifie la CI sur `main`, puis je pose le tag `v0.1.0` avec ces notes de version.

## Actions manuelles requises de ma part

- Aucune.

## Ajouté au backlog

- Rien de nouveau.

## Preview

Branche `feat/lot-7-release` : URL dans Vercel → _Deployments_, ou dans le statut « Vercel » du dernier commit sur GitHub.
