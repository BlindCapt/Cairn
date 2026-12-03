# Lot 4 — Aujourd'hui (tâches, jauge, notes)

## En bref

L'écran Aujourd'hui affiche la journée : la date, le profil du jour, la jauge « journée minimum » (blocs inclus), la checklist minimum puis « En plus, si ça vient », avec les repères sous chaque tâche. On coche et décoche en un tap, la jauge suit tout de suite ; un item qui demande une note ouvre une feuille, la note s'affiche ensuite sous la tâche et reste modifiable. À minuit, l'écran passe proprement au nouveau jour.

## Ce qui a été fait

- **Notes** (`shared/lib/notes.ts`) : copie figée `[{label, value}]`, lecture sûre du JSON, détection d'une note vide.
- **Règles d'Aujourd'hui** (`features/today/domain.ts`) : profil du jour (§6.1), tâches minimum / bonus dans l'ordre du profil, blocs mis à part, items archivés ignorés, jauge §6.2 (tâches minimum cochées + blocs minimum « faits » ; bonus jamais comptés ; pas de jauge si aucun minimum).
- **Données** : exception du jour, coches et sessions de blocs du jour (clés par date) ; cocher / décocher / modifier la note de façon optimiste ; « déjà coché » depuis un autre appareil traité comme un succès, puis rechargement.
- **Composants** : jauge avec message « Journée minimum réussie. Le reste est en bonus. », ligne de tâche (case avec repère, note affichée, « Modifier la note » / « Ajouter une note », confirmation avant de décocher une tâche qui a une note), feuille de note (« Valider sans note ? » si tout est vide).
- **Écran Aujourd'hui** : date et pastille du profil, jauge, checklist minimum, bonus, emplacements prévus pour les blocs (Lot 5) et « Juste aujourd'hui » (Lot 6), états « pas de profil aujourd'hui » (lien vers la semaine type), « profil vide » (lien vers le profil), chargement, erreur ; le démarrage rapide du Lot 3 reste affiché tant que la configuration est incomplète.

## À savoir

- **Décisions prises seul** (`docs/decisions.md`) :
  - D-024 : « Valider sans note » enregistre la coche sans note ; on peut ajouter une note ensuite. Décocher une tâche à la note vide ne demande pas de confirmation.
  - D-025 : coche simple instantanée ; une note attend le serveur et n'est jamais perdue (la feuille reste ouverte en cas d'échec).
  - D-026 : la date et la pastille sont en haut de l'écran, sous l'en-tête commun (titre + Réglages).
- **Branches** : `feat/lot-4-today` part de `feat/lot-3-profiles` (D-012). Ordre de merge : Lot 2, 3, puis 4.
- **Écarts avec le plan** : aucun.
- **Limites connues** :
  - Les blocs ne sont pas encore affichés (carrousel au Lot 5), mais les blocs minimum comptent déjà dans le total de la jauge (« blocs inclus »). Un profil qui ne contient que des blocs n'affiche donc que la jauge jusqu'au Lot 5.
  - Bref affichage de chargement au changement de jour (B-12).
  - « Juste aujourd'hui » arrive au Lot 6.
- **Nouvelles dépendances** : aucune.

## Tests

- **53 tests ajoutés** (381 au total).
- Couverts : notes (copie figée, valeurs vides, lecture d'un JSON inattendu) ; vue du jour (semaine type, exception, aucun profil, profil supprimé, ordre, repères, blocs hors checklist, archivés ignorés, coches d'un autre jour ignorées) ; jauge (blocs minimum seulement si « faits », bonus exclus, total 0, réussite puis retour en arrière) ; coche « déjà faite » = succès ; optimisme et retour arrière (cocher, décocher) ; ligne de tâche (coche simple, échec avec message, feuille de note, « Annuler », « Valider sans note ? », note conservée en cas d'échec, affichage, modification avec les intitulés figés, confirmation avant de décocher) ; écran (date, pastille, ordre et repères, jauge qui avance / recule, message de réussite, bonus non comptés, note affichée, « blocs inclus », jour sans profil, profil vide, **passage de minuit** avec cases vides le lendemain, erreur + Réessayer).
- **Non couvert automatiquement** : rendu visuel, changement d'heure réel du téléphone, deux appareils en même temps.

## Correction après livraison

- Premier run de CI rouge : des tests chargeaient le client Supabase sans `.env.local` (absent en CI). Correctif commun aux Lots 3 et 4 (réglages factices pour les tests, un test d'effet rendu asynchrone). CI verte depuis.

## Recette à faire (sur téléphone + PC)

Prérequis : un profil assigné au jour d'aujourd'hui, avec 2 tâches minimum (dont une avec un repère), 1 tâche bonus et 1 tâche « Demander une note » (1 ou 2 champs).

- [ ] **Profil du jour** : Aujourd'hui affiche la date, la pastille du profil, la jauge, les tâches minimum puis « En plus, si ça vient », dans l'ordre du profil, avec les repères sous les libellés.
- [ ] **Cocher / décocher** une tâche simple minimum → la jauge avance aussitôt (« 1 / 2 ») ; décocher → elle recule.
- [ ] **Tâche avec note** : la cocher → la feuille s'ouvre → saisir → « Valider » → la note s'affiche sous la tâche → « Modifier la note » → changer → « Enregistrer ». Essayer aussi « Valider » avec tous les champs vides → « Valider sans note ? ». Décocher une tâche avec note → confirmation.
- [ ] **Réussite** : cocher toutes les tâches minimum (profil sans bloc minimum) → « Journée minimum réussie. Le reste est en bonus. » ; en décocher une → le message disparaît, sans autre réaction.
- [ ] **Jour sans profil** : mettre « Aucun » pour aujourd'hui dans la semaine type → Aujourd'hui explique et propose « Régler la semaine type ».
- [ ] **Changement de jour** : laisser l'app ouverte à minuit, ou avancer l'horloge du téléphone d'un jour puis revenir dans l'app → la date change, les cases du nouveau jour sont vides (et celles de la veille restent enregistrées).
- [ ] **Deux appareils** : cocher sur le téléphone, revenir sur le PC → la tâche est cochée après le retour au premier plan.
- [ ] **Mode avion** : cocher une tâche simple → elle revient à son état avec un message ; valider une note → message dans la feuille, note conservée.
- [ ] **Checklist transversale §4.4 du plan**.

## Actions manuelles requises de ma part

- Aucune.

## Ajouté au backlog

- B-12 : éviter le bref chargement au changement de jour.

## Preview

Branche `feat/lot-4-today` : URL dans Vercel → _Deployments_, ou dans le statut « Vercel » du dernier commit sur GitHub.
