# Décisions

Journal des décisions prises en cours de réalisation qui ne sont pas écrites explicitement dans
`docs/product-spec.md`, `docs/mvp-plan.md` ou `CLAUDE.md`. Une entrée par décision, la plus récente en bas.

Les décisions du §12 de `docs/mvp-plan.md` sont **adoptées** telles qu'elles sont proposées (validées le 2026-12-01).

## D-001 — Maquettes gardées hors du dépôt (2026-12-01, ouverture)

Contexte : les maquettes (`docs/mockups/*.png`) contiennent des exemples qui ressemblent à des données personnelles réelles, et le dépôt est public. · Options envisagées : les commiter ; les garder en local. · Décision : `docs/mockups/` est ajouté au `.gitignore`. Les maquettes restent la référence locale pour les fonctionnalités et les parcours. · Raison : règle « jamais de donnée personnelle dans le dépôt » ; choix validé par le propriétaire. · Réversible : oui (des versions anonymisées pourront être commitées).

## D-002 — Le script de tests SQL est créé dans le Lot 1 (2026-12-01, ouverture)

Contexte : le Lot 1 parle d'intégrer « le script de tests SQL existant » à `supabase/tests/`, mais aucun script n'existe dans le dépôt. · Options envisagées : demander le script ; l'écrire. · Décision : le Lot 1 écrit `supabase/tests/` (stub `auth` + tests de contraintes, RLS, clés composites, `return_overdue_captures`, un seul bloc `running`). · Raison : le plan exige ces tests en CI dès le Lot 1 ; sans impact sur le comportement visible. · Réversible : oui.

## D-003 — Feuilles et dialogues sur le `<dialog>` natif (2026-12-01, Lot 1)

Contexte : la feuille du bas et la confirmation doivent piéger le focus, gérer Échap et rendre le focus. · Options envisagées : composant maison (portail + piège de focus) ; `<dialog>` natif avec `showModal()`. · Décision : `<dialog>` natif, piloté par `useModalDialog` ; focus initial via `data-autofocus`, retour du focus géré explicitement ; un stand-in minimal dans `src/test/setup.ts` car jsdom ne gère pas `showModal()`. · Raison : piège de focus, page inerte et Échap fournis par le navigateur, sans dépendance. · Réversible : oui.

## D-004 — Onglet Semaine retiré de la navigation et de la route (2026-12-01, Lot 1)

Contexte : §12.1, Semaine masqué en v0.1. · Options envisagées : route cachée gardée ; redirection. · Décision : plus de route `/week` en v0.1 (redirection vers Aujourd'hui) ; le dossier `features/week` reste pour la v0.2. · Raison : pas d'écran vide atteignable, pas de cul-de-sac. · Réversible : oui.

## D-005 — Pas de bouton flottant visible avant le Lot 6 (2026-12-01, Lot 1)

Contexte : le Lot 1 demande l'« emplacement » du bouton flottant, branché au Lot 6. · Options envisagées : bouton visible inactif ; place réservée seulement. · Décision : le composant `Fab` existe et la mise en page réserve sa place (marge basse), mais il n'est affiché qu'au Lot 6. · Raison : §3.1, aucun bouton mort. · Réversible : oui.

## D-006 — Bandeau « Hors connexion » dans le shell (2026-12-01, Lot 1)

Contexte : critère « coupure réseau simulée : un message calme apparaît », alors qu'aucun écran du Lot 1 ne charge de données. · Options envisagées : n'afficher l'erreur qu'au chargement des données (Lots 2+) ; bandeau d'état réseau. · Décision : bandeau calme (`role="status"`) tant que `navigator.onLine` est faux, en plus de l'écran « Réessayer » au démarrage hors ligne et des `ErrorState` des écrans. · Raison : rend le critère vérifiable dès le Lot 1 et prévient l'utilisateur avant une saisie qui ne pourrait pas être enregistrée. · Réversible : oui.

## D-007 — Réglages dans `features/settings`, avec une page de vérification des composants (2026-12-01, Lot 1)

Contexte : écran Réglages (§12.9) ; la feuille du bas et le toast doivent être testés sur téléphone alors qu'aucune fonctionnalité ne les utilise encore. · Options envisagées : Réglages dans `app/` ou `auth/` ; page de démonstration cachée par URL (impossible à atteindre dans l'app installée) ; lien depuis Réglages. · Décision : nouvelle fonctionnalité `settings` (`/settings`), et un lien « Vérifier l'affichage des composants » vers `/settings/components`. Rien n'y est enregistré. · Raison : recette possible sur l'app installée. À garder ou retirer au Lot 7 (backlog). · Réversible : oui.

## D-008 — Palette des couleurs de données en TypeScript (2026-12-01, Lot 1)

Contexte : `ColorPicker` (palette fixe issue des tokens) ; or la base stocke la couleur d'un profil en hexadécimal. · Options envisagées : variables CSS lues à l'exécution ; constante TypeScript. · Décision : `src/shared/styles/palette.ts` (8 couleurs nommées, sans rouge, contraste ≥ 3:1 vérifié par test ; la première est la valeur par défaut de la base). · Raison : la valeur enregistrée doit être un hexadécimal connu du code. · Réversible : oui.

## D-009 — Version et numéro de build dans Réglages (2026-12-01, Lot 1)

Contexte : §12.9 (version de l'app) et risque R7 (PWA bloquée sur une vieille version). · Décision : « 0.0.0 · build abc1234 », avec la version de `package.json` et le commit fourni par Vercel (`VERCEL_GIT_COMMIT_SHA`), injectés au build. · Raison : vérifier d'un coup d'œil que l'app installée a récupéré le dernier déploiement. · Réversible : oui.

## D-010 — Démarrage hors ligne : écran « Réessayer » au lieu de la page de connexion (2026-12-01, Lot 1)

Contexte : hors ligne avec un jeton expiré, supabase-js renvoie une erreur réseau et une session nulle, alors que la session est toujours stockée. L'app renvoyait vers `/login`. · Décision : `AuthProvider` ignore `INITIAL_SESSION`, lit l'état initial via `getSession()` et, sur erreur réseau, expose `startupError` ; la garde affiche un écran calme avec « Réessayer » (relancé seul à l'événement `online`). · Raison : cas limite du Lot 1 ; ne jamais faire croire à une déconnexion. · Réversible : oui.

## D-011 — Clavier mobile : `interactive-widget=resizes-content` + `visualViewport` (2026-12-01, Lot 1)

Contexte : risque R9 (clavier Android qui masque les champs des feuilles). · Décision : la balise viewport demande à Chrome Android de redimensionner la mise en page ; la feuille suit aussi `visualViewport` (autres navigateurs), fait défiler le champ actif et garde ses actions dans un pied fixe. · Raison : solution sans dépendance ; à confirmer en recette sur téléphone. · Réversible : oui.

## D-012 — Lots enchaînés sans attendre la recette (2026-12-01, après le Lot 1)

Contexte : après la recette du Lot 1, le propriétaire demande d'enchaîner directement sur le lot suivant quand rien ne bloque, la recette se faisant à partir des récapitulatifs. · Options envisagées : merger chaque lot dans `main` sans recette ; empiler les branches. · Décision : chaque branche de lot part de la précédente (`feat/lot-3-…` depuis `feat/lot-2-…`) et est poussée pour sa preview ; `main` (production) ne reçoit un lot qu'après le « Recette OK » du propriétaire, dans l'ordre. Les questions bloquantes (§5.2) arrêtent toujours l'exécution. · Raison : respecter la règle « jamais de push sur `main` sans feu vert de recette » tout en avançant. · Réversible : oui.

## D-013 — Items archivés sur un écran dédié (2026-12-01, Lot 2)

Contexte : « lien en bas vers les items archivés ». · Décision : écran `/items/archived` (titre « Items archivés », bouton Retour), lien « Items archivés (n) » en bas de la bibliothèque, affiché seulement s'il y en a au moins un. Restauration par un bouton « Restaurer » avec toast « Annuler ». · Raison : pas de lien vers un écran vide, retour Android naturel. · Réversible : oui.

## D-014 — Création et modification attendent le serveur, archivage et suppression sont optimistes (2026-12-01, Lot 2)

Contexte : §3.2 (retour immédiat) et §3.1 (la saisie n'est jamais perdue). · Décision : dans la feuille, « Créer » / « Enregistrer » passent en attente (bouton désactivé) et la feuille ne se ferme qu'en cas de succès ; en cas d'échec, message calme dans la feuille, saisie conservée. Archiver, restaurer et supprimer mettent la liste à jour tout de suite, avec retour arrière et message en cas d'échec. · Raison : une saisie de formulaire ne doit jamais disparaître sur un échec ; les actions d'un tap doivent être instantanées. · Réversible : oui.

## D-015 — Libellé en double : comparaison sans casse ni accents, archivés inclus (2026-12-01, Lot 2)

Contexte : « avertissement doux à la création ». · Décision : « Écriture » et « ecriture » sont considérés comme le même libellé ; les items archivés comptent (le message précise « (archivé) ») ; aucun avertissement en modification. La création reste possible. · Raison : éviter de recréer par erreur un item archivé. · Réversible : oui.

## D-016 — Après un changement d'item, tout le cache est rechargé (2026-12-01, Lot 2)

Contexte : « je modifie un libellé, et le changement est visible partout ». · Décision : après création, modification, archivage ou suppression d'un item, toutes les requêtes sont invalidées. · Raison : les profils et Aujourd'hui (lots suivants) affichent les items ; c'est simple et sûr pour un usage perso. · Réversible : oui (invalidations ciblées plus tard si besoin).

## D-017 — Le type reste verrouillé tant que l'historique n'est pas connu (2026-12-01, Lot 2)

Contexte : changement de type interdit si l'item a un historique. · Décision : en modification, le choix Tâche / Bloc est désactivé pendant la vérification de l'historique, et aussi si elle échoue (message explicite) ; l'enregistrement réimpose le type d'origine dans ce cas. Le libellé est normalisé (espaces en début, fin et en double supprimés), ainsi que les intitulés des champs de note. · Raison : ne jamais changer le type d'un item avec historique, même hors ligne. · Réversible : oui.

## D-018 — Suppression définitive toujours confirmée (2026-12-01, Lot 2)

Contexte : §3.1 (confirmation pour les actions rares et lourdes, « Annuler » pour les fréquentes). · Décision : supprimer passe par une confirmation qui nomme les profils concernés (ou propose d'archiver si l'item a un historique) ; archiver et restaurer utilisent un toast « Annuler ». · Raison : la suppression est irréversible, l'archivage ne l'est pas. · Réversible : oui.

## D-019 — Édition d'un profil : nom et couleur avec « Enregistrer », réglages d'items enregistrés aussitôt (2026-12-01, Lot 3)

Contexte : la maquette d'édition montre un bouton « Enregistrer », et le plan demande des retours immédiats. · Décision : écran `/profiles/:id`. Le nom et la couleur s'enregistrent avec « Enregistrer » (désactivé tant que rien ne change). Niveau, ordre et retrait s'enregistrent aussitôt (optimiste, avec retour arrière) ; le repère s'enregistre en quittant le champ (ou Entrée). Retirer un item propose « Annuler » ; supprimer le profil demande une confirmation qui nomme les jours concernés. · Raison : un formulaire pour ce qui se tape, un tap pour ce qui se règle. · Réversible : oui.

## D-020 — Création d'un profil puis ouverture de son édition (2026-12-01, Lot 3)

Contexte : « Créer » un profil, puis le composer. · Décision : « Nouveau » ouvre une feuille (nom, couleur — la première couleur de la palette non utilisée —, et pour le premier profil seulement, « Utiliser ce profil tous les jours » coché par défaut), puis ouvre l'écran d'édition du profil créé. · Raison : démarrage rapide en moins de 2 minutes. · Réversible : oui.

## D-021 — Démarrage rapide sur Aujourd'hui tant que la configuration est incomplète (2026-12-01, Lot 3)

Contexte : « un état vide guidé en 3 étapes » au premier lancement. · Décision : Aujourd'hui affiche le guide (items, profil, semaine type) tant qu'il manque un item actif, un profil ou un jour assigné ; chaque étape a un statut écrit (« Fait » / « À faire ») et seule l'étape suivante a un lien. · Raison : Aujourd'hui est l'écran d'accueil ; le guide reste utile entre deux étapes. · Réversible : oui.

## D-022 — Semaine type avec le sélecteur natif (2026-12-01, Lot 3)

Contexte : 7 lignes avec un sélecteur de profil ou « Aucun ». · Décision : `SelectField` (select natif, composant partagé), enregistrement immédiat et optimiste ; « Aucun » supprime la ligne de `week_schedule`. Une pastille de la couleur du profil accompagne chaque jour (le nom reste écrit). · Raison : le sélecteur du téléphone est le plus accessible. · Réversible : oui.

## D-023 — Items archivés visibles dans l'édition d'un profil (2026-12-01, Lot 3)

Contexte : un item archivé reste lié à ses profils, mais est ignoré dans Aujourd'hui (§6.1). · Décision : il reste affiché dans l'édition du profil avec un badge « Archivé » et une explication, pour pouvoir le retirer ; il ne compte pas dans les compteurs ni dans la liste « Depuis la bibliothèque ». · Raison : pas de lien invisible. · Réversible : oui.

## D-024 — « Valider sans note » enregistre la coche sans note (2026-12-01, Lot 4)

Contexte : §6.3, si tous les champs sont vides on demande « Valider sans note ? ». · Décision : confirmer enregistre la coche avec `note = null` ; la tâche cochée propose ensuite « Ajouter une note ». Décocher une tâche dont la note est vide ne demande pas de confirmation (rien ne serait perdu). · Raison : pas de note vide stockée, aucune perte possible. · Réversible : oui.

## D-025 — Une coche avec note attend le serveur, une coche simple est instantanée (2026-12-01, Lot 4)

Contexte : §3.1 (rien de saisi n'est perdu) et §3.2 (retour immédiat). · Décision : cocher / décocher une tâche simple met à jour l'écran et la jauge tout de suite (retour arrière et message en cas d'échec). Valider une note (à la coche ou en modification) garde la feuille ouverte jusqu'à la réponse du serveur ; en cas d'échec, message dans la feuille et note conservée. Une coche déjà faite depuis un autre appareil (unicité) compte comme un succès, puis les coches du jour sont rechargées. · Raison : un tap doit être instantané ; un texte saisi ne doit jamais disparaître. · Réversible : oui.

## D-026 — En-tête d'Aujourd'hui (2026-12-01, Lot 4)

Contexte : « date complète, pastille du profil (non cliquable en v0.1), lien vers Réglages ». · Décision : le titre « Aujourd'hui » et le lien Réglages restent dans l'en-tête du shell ; la date (« Mardi 1 décembre ») et la pastille (couleur + nom, annoncée « Profil du jour : … ») sont en haut de l'écran. · Raison : un seul en-tête cohérent dans toute l'app. · Réversible : oui.

## D-027 — Horodatages des blocs écrits par l'app, écritures conditionnelles (2026-12-01, Lot 5)

Contexte : §5.3 demande des horodatages serveur « quand c'est possible » ; sans fonction Postgres (donc sans migration), l'API ne peut pas écrire `now()` dans une mise à jour. · Options envisagées : nouvelle migration avec des fonctions `start_block` / `pause_block` ; horodatages de l'appareil. · Décision : l'app écrit l'heure de l'appareil (`resumed_at`, `started_at`, `ended_at`) ; le temps reste toujours recalculé depuis ces horodatages. Chaque écriture n'est appliquée que si la session est encore dans l'état affiché (même statut, même `resumed_at`) : sinon c'est un conflit (« Ce bloc a changé sur un autre appareil »), l'écran se recharge. · Raison : pas de migration en v0.1 (§5.7) ; l'écart d'horloge entre téléphones synchronisés est de quelques secondes. Évolution possible : B-13. · Réversible : oui.

## D-028 — Bascule d'un bloc à l'autre et double tap (2026-12-01, Lot 5)

Contexte : un seul bloc en cours ; double tap rapide sur « Démarrer ». · Décision : les actions d'un bloc attendent de savoir si un autre bloc tourne (y compris d'un jour précédent) ; la bascule demande confirmation, puis met l'autre en pause et démarre celui-ci, dans cet ordre (deux écritures). Un garde synchrone ignore un second tap pendant une écriture, et les boutons sont désactivés ; la base refuse de toute façon un doublon. · Raison : critères et cas limites du Lot 5. · Réversible : oui.

## D-029 — Feuille « Terminer » d'un bloc (2026-12-01, Lot 5)

Contexte : §6.4. · Décision : le temps suit le chrono tant qu'il n'est pas corrigé ; « − 5 min » / « + 5 min » le fixent (jamais sous 0). Les champs de note sont facultatifs : tous vides = pas de note, sans confirmation (contrairement aux tâches, la validation porte d'abord sur le temps). Un bloc rouvert garde sa note, préremplie avec ses intitulés figés. La feuille attend le serveur et garde la saisie en cas d'échec. « Rouvrir » n'est proposé que pour un bloc fait aujourd'hui. · Réversible : oui.

## D-030 — Carrousel à toutes les largeurs (2026-12-01, Lot 5)

Contexte : la maquette PC montre une grille ; les mises en page PC dédiées sont en v0.3 (§2.2). · Décision : carrousel partout (une carte et le début de la suivante sur téléphone, deux cartes à partir de 768 px), avec points et boutons précédent / suivant. · Réversible : oui.

## D-031 — Tâche ponctuelle faite : visible jusqu'au soir grâce à `done_at` (2026-12-01, Lot 6)

Contexte : le schéma impose `planned_date` nulle hors du statut `planned`, mais une tâche faite doit rester visible, cochée, dans « Juste aujourd'hui » jusqu'à la fin du jour. · Décision : cocher passe la tâche en `done` (date prévue effacée, `done_at` = maintenant) ; « Juste aujourd'hui » montre les tâches prévues aujourd'hui et celles faites depuis minuit (heure locale). Décocher la remet `planned` pour aujourd'hui. · Raison : respecte le schéma sans migration. · Réversible : oui.

## D-032 — Replanifier une tâche revenue efface « revenue » (2026-12-01, Lot 6)

Contexte : `returned` sert au badge « Revenue d'hier » (v0.2). · Décision : envoyer une capture vers Aujourd'hui ou une date remet `returned` à faux (la décision consciente a été prise) ; « Annuler » après « Traité » restaure exactement l'état précédent (statut, date, `returned`), donc la ligne revient à sa place. · Réversible : oui.

## D-033 — Actions de la Capture (2026-12-01, Lot 6)

Contexte : « Aujourd'hui · Choisir une date · Traité · menu « … » avec Modifier et Supprimer » ; « Retirer d'aujourd'hui » dans un menu de « Juste aujourd'hui ». · Décision : le menu « … » ouvre une feuille d'actions (Modifier, Supprimer avec confirmation) ; « Choisir une date » ouvre une feuille (Demain, 5 jours suivants, sélecteur de date natif limité à partir d'aujourd'hui) ; dans « Juste aujourd'hui », « Retirer d'aujourd'hui » est un bouton direct sur la ligne, avec « Annuler » dans le toast. « Copier le texte », le badge « revenue » et les raccourcis clavier de la maquette restent pour la v0.2 / v0.3. · Raison : une seule feuille du bas pour tout, moins de taps. · Réversible : oui.

## D-034 — Bouton flottant et compteur (2026-12-01, Lot 6)

Contexte : bouton + sur Aujourd'hui, Profils et Items ; compteur dans l'onglet Capture. · Décision : le bouton est affiché par le shell selon les routes (`fab` dans le `handle`), la feuille de capture rapide est commune ; l'onglet affiche « Capture · 5 » (annoncé « Capture, 5 à trier »). · Réversible : oui.

## D-035 — Mise à jour de l'app installée : « Recharger » proposé, jamais imposé (2026-12-01, Lot 7)

Contexte : Lot 7, choisir entre mise à jour silencieuse au prochain lancement et toast « Nouvelle version disponible », sans jamais recharger pendant une saisie. · Décision : service worker en mode `prompt` ; un bandeau « Nouvelle version disponible » propose « Recharger » ou « Plus tard » ; l'app vérifie les mises à jour toutes les heures et au retour au premier plan. Sans action, la nouvelle version s'applique au prochain redémarrage complet de l'app. · Raison : aucune saisie interrompue ; la version visible dans Réglages permet de vérifier. Note : l'app déjà installée (Lot 1, mode `autoUpdate`) passera à ce mode au premier redémarrage complet après le déploiement. · Réversible : oui.

## D-036 — Page « Vérifier l'affichage des composants » conservée ; cache vidé à la déconnexion (2026-12-01, Lot 7)

Contexte : B-02 (garder ou retirer la page de vérification) et chasse aux bugs. · Décision : la page reste dans Réglages (utile pour les recettes des versions suivantes, rien n'y est enregistré). À la déconnexion, tout le cache de données est vidé, pour qu'un autre compte sur le même appareil ne voie jamais les données précédentes. · Réversible : oui.
