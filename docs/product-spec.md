# Cairn — spécification produit

Cairn aide à tenir une journée **sans pression**, en s'appuyant sur des **repères** plutôt que sur des horaires. Le but n'est pas d'en faire plus, mais de ne plus « s'arrêter sur le bord de la route » : une journée minimum claire, le reste en bonus, et un endroit unique pour ne rien oublier.

> Les maquettes de référence sont dans `docs/mockups/`. Elles valident les **fonctionnalités et les parcours**, pas le style.

## Principes

- **Modulaire et générique** : chaque fonctionnalité est un paramètre réutilisable, jamais un cas spécial. Aucune habitude n'est codée en dur : tout vient des données de l'utilisateur.
- **Pas de pression** : pas de rouge, pas de culpabilisation, pas de report automatique qui fait glisser les choses.
- **Pas de chaîne de dépendance** : l'ordre d'un profil est une suggestion d'affichage. Tout reste accessible à tout moment.
- **Parité mobile / PC** : mêmes fonctionnalités partout, mise en page adaptée.
- **Style secondaire** : tout passe par des design tokens, pour pouvoir changer le look sans toucher aux composants.

## Navigation

Aujourd'hui · Semaine · Capture · Profils · Items (barre du bas sur mobile, en-tête sur PC).

## Concepts

### Items (bibliothèque)

Chaque item existe **une seule fois** et peut être utilisé par plusieurs profils.

- **Commun à tous les profils** : libellé, type (**tâche** à cocher ou **bloc** à démarrer), durée indicative (blocs), validation (simple ou avec note).
- Modifier un item dans l'onglet Items le modifie partout.

### Profils de journée

Un profil est une **sélection d'items**, avec des réglages propres au profil :

- **niveau** : minimum (compte dans la journée minimum) ou bonus ;
- **ordre** d'affichage ;
- **repère** : texte libre (« après le déjeuner »), qui sert seulement à ordonner.

La **semaine type** associe un profil à chaque jour. Des **exceptions** par date remplacent ce profil (v0.2).

Exemple générique : un profil « Semaine » contient « Bloc projet » (minimum), « Sport » (minimum), « Courses » (bonus). Un profil « Week-end » contient « Sport » (bonus) et « Lecture » (bonus). « Sport » est le même item dans les deux.

### Note à la validation

N'importe quel item peut demander une **note** au moment où on le valide : un ou plusieurs champs dont l'intitulé est libre.

- Exemple : un item « Bilan du soir » avec deux champs, « + Ce qui a marché » et « − Ce qui a coincé ».
- **Note de reprise** : un bloc « Bloc projet » demande « Où j'en suis » en le terminant. Cette note s'affiche sur sa carte le lendemain pour reprendre sans effort. Cairn ne gère pas la todo des projets : la note sert seulement à retrouver le fil.
- Les notes sont stockées comme une copie figée (`[{label, value}]`), pour rester lisibles même si les champs changent.

### Blocs

Un bloc est un item de type « bloc » : une session qu'on **démarre**, met **en pause** et **termine**.

- États : à faire → en cours ⇄ en pause → fait. La note éventuelle est demandée en terminant.
- **Chrono visible** pendant le bloc et conservé en pause. La durée indicative est un repère : pas d'alarme ni de compte à rebours.
- **Un seul bloc en cours à la fois** : en démarrer un autre demande confirmation et met le premier en pause.
- Affichage : **carrousel** en haut d'Aujourd'hui (grille sur PC). Ordre du profil, blocs faits à la fin. Tous les blocs restent accessibles.
- Les blocs n'apparaissent pas dans la checklist. Un bloc « minimum » compte dans la jauge.

### Aujourd'hui

- **Pastille du profil** du jour. Un clic permet de changer de profil pour la journée (v0.2) : ça crée une exception, et les items déjà cochés le restent s'ils sont dans le nouveau profil.
- Carrousel des blocs.
- **Journée minimum** : jauge des items minimum (blocs inclus) et checklist.
- **Juste aujourd'hui** : tâches ponctuelles venues de la Capture (comptent comme bonus).
- **En plus, si ça vient** : items bonus du profil.
- **Bouton flottant +** : capture rapide.

### Capture

Un **sas** pour noter en 2 secondes. Vidée une fois par jour : chaque ligne en sort par l'une de ces 3 sorties.

1. **Aujourd'hui** : devient une tâche ponctuelle dans « Juste aujourd'hui ».
2. **Choisir une date** : apparaîtra dans « Juste aujourd'hui » ce jour-là. Il n'y a pas de liste « un jour » sans date.
3. **Traité** : archivée (faite tout de suite, gérée ailleurs, abandonnée). Un bouton « copier le texte » est prévu (v0.3).

**Une tâche prévue et non faite ne disparaît jamais et n'est jamais reportée automatiquement** : elle **revient dans la Capture**, en haut de la pile, pour une nouvelle décision consciente. En v0.2, elle porte un badge « Revenue d'hier · prévue [date] » et un bandeau s'affiche à l'ouverture.

Accès : bouton flottant + (mobile), panneau latéral (PC), raccourci sur l'icône Android (v0.3).

### Semaine (v0.2)

- Jours réussis (journée minimum atteinte) ou partiels (score, sans rouge).
- **Temps par bloc** : total et nombre de sessions. C'est une trace, pas un objectif.
- Notes de la semaine, par item.
- **Export IA** : un bouton copie un résumé texte de la semaine, à coller dans l'assistant IA de son choix. Pas d'appel API.

## Dates

La « date du jour » est toujours la date **locale** de l'utilisateur. Elle est passée explicitement au serveur, par exemple à `return_overdue_captures(today)`, qui renvoie les tâches non faites dans la Capture à l'ouverture de l'app.

## Modèle de données

Voir `supabase/migrations/0001_init.sql`. Toutes les tables ont `user_id` et une RLS « own rows ».

| Table               | Rôle                                                                                                            |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| `items`             | Bibliothèque. `note_fields` vide = validation simple.                                                           |
| `day_profiles`      | Profils de journée (nom, couleur).                                                                              |
| `profile_items`     | Lien profil ↔ item : niveau, ordre, repère.                                                                     |
| `week_schedule`     | Jour de la semaine (1 = lundi … 7) → profil.                                                                    |
| `profile_overrides` | Date → profil (exception).                                                                                      |
| `item_checks`       | Tâches cochées par jour, avec la note éventuelle.                                                               |
| `block_sessions`    | Une session par bloc et par jour : statut, temps cumulé, `resumed_at`, note.                                    |
| `captures`          | Capture et tâches ponctuelles : `inbox`, `planned`, `done`, `archived`, et `returned` pour les tâches revenues. |

## Roadmap

**v0.1 : utilisable au quotidien**
Connexion par lien magique · Items (liste simple) · Profils + semaine type · Aujourd'hui (jauge, checklist, bonus, notes) · Blocs (carrousel, chrono, pause, note) · Capture (bouton flottant, 3 sorties, Juste aujourd'hui, retour des tâches non faites) · PWA installable · mise en page responsive unique.

**v0.2 : regarder sa semaine**
Écran Semaine + stats · export IA · exceptions par date + changement de profil depuis la pastille · badge et bandeau « revenue ».

**v0.3 : confort et version publique**
Mises en page PC dédiées · recherche et filtres dans Items · raccourci d'icône Android, « copier le texte », raccourcis clavier · profils et items d'exemple.

**Plus tard** : mode hors ligne, suivi sport, prise de notes / veille.
