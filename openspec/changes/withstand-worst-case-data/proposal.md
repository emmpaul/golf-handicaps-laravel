# Proposition : tenir face aux pires données réelles

## Why

L'interface a été dessinée avec « Gab », « Manu » et « BETHPAGE BLACK ». Le skill `break-ui` d'Emil Kowalski, passé sur chaque page avec des noms longs, des parcours longs, un joueur au handicap négatif et une base vide, montre des informations perdues ou fausses : un gagnant écrit par-dessus le parcours, un index hors de l'écran, un bouton de retrait inaccessible, deux joueurs au même libellé, un enregistrement refusé sans un mot. Un « Jean-François » dans le groupe suffit pour plusieurs d'entre elles.

Aucune entrée de `ROADMAP.md` ne couvre ce besoin : ce changement ajoute l'entrée 28 `withstand-worst-case-data`, sans dépendance ouverte. Le numéro 25 reste réservé à `virtual-match`.

## What Changes

Informations perdues, fausses ou inaccessibles :

- **Carte de score d'un round** : deux joueurs aux cinq premières lettres identiques se distinguent, « JEA…F » et « JEA…P » (décision du mainteneur). Les autres noms gardent leurs cinq premières lettres.
- **Page Rounds** : un gagnant au nom long, ou plusieurs ex æquo, ne recouvre plus le parcours et ne sort plus de l'écran.
- **Page Coups** : l'index d'un joueur reste visible quand un nom du groupe est long.
- **Page Joueurs** : la croix d'un alias long reste à l'écran, et l'alias se lit en entier.
- **Éditeur de round** : les champs « Parcours » et « Tees » s'arrêtent à 100 caractères, la limite du serveur. Aujourd'hui, au-delà, « Enregistrer » ne fait rien et n'affiche rien.
- **Accueil et page Joueurs sans joueur** : « Aucun joueur. », avec sur l'accueil un lien « Ajouter un joueur » vers la page Joueurs (décision du mainteneur).

Lisible, mais visiblement faux :

- **Handicap de jeu négatif** : « 70 − −2 » avec le vrai signe moins, comme partout ailleurs, au lieu de « 70 − -2 ».
- **Dernier round de l'accueil** : « Jo » n'est plus coupé en « J… », et « 104 − 33 » tient sur une ligne.
- **Page Parcours** : le lieu d'un parcours SGT ne sort plus de l'écran, et « 77,1 / 155 » n'est plus coupé en deux.
- **Feuille « Supprimer ce round ? »** : un nom de parcours sans espace passe à la ligne.
- **Calcul de l'index** : un parcours sur plusieurs lignes ne touche plus les filets de sa rangée.

Non-objectifs :

- la bascule « Demo data / Worst case » du skill : aucune donnée d'essai n'entre dans l'application. Les pires valeurs vivent dans un fichier de test, et la passe navigateur les injecte dans la réponse de la page ;
- l'en-tête de la grille de l'éditeur, qui coupe aussi « Jean-François » : chaque nom y a sa couleur et se lit dans la liste de sa ligne, juste au-dessus ;
- une liste déroulante ou un champ fermés, qui coupent un texte long sans « … » : la liste ouverte montre tout ;
- la pagination de la page Rounds : 1 000 rounds, bien plus que le groupe n'en jouera, n'ont montré ni débordement ni erreur ;
- la page Coups sans joueur, qui garde « Choisissez au moins 2 joueurs avec un index. » ;
- le mode clair, l'écriture de droite à gauche et la traduction, absents de l'application ;
- toute modification d'un calcul, d'une limite du serveur ou du jeu de démonstration.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `rounds` : en-tête de la carte de score, ligne de la page Rounds, handicap de jeu négatif, longueur des champs de l'éditeur, feuille de suppression.
- `home-dashboard` : accueil sans joueur, lignes du dernier round.
- `players` : page sans joueur, alias long.
- `match-strokes` : choix des joueurs quand un nom est long.
- `course-ratings` : résultats SGT aux noms longs.
- `handicap-index` : rangée d'un round de l'étape 03 sur plusieurs lignes.

## Impact

- Front seulement : les pages Accueil, Rounds et Joueurs, et les composants `rounds/round-scorecard`, `rounds/net-leaderboard`, `strokes/strokes-planner`, `round-editor/round-editor`, `courses/sgt-outcome`, `handicaps/computation/retained-step` et `ui/alert-dialog`. Un module nouveau, `lib/scorecard-names.ts`.
- Aucun effet sur les domaines PHP, les routes, la base ou les requêtes. Aucune dépendance nouvelle.
- Accès et confidentialité : rien ne change. Aucune page nouvelle, aucune donnée envoyée ou gardée de plus ; le lien ajouté mène à une page déjà protégée par la session du code d'accès.
- `virtual-match`, en cours sur une autre branche, touche `round-scorecard`, `net-leaderboard`, `strokes-planner` et la page Rounds : voir les risques de `design.md`.
- Documentation : `DESIGN.md`, `ROADMAP.md`, `CHANGELOG.md` et la carte du skill `verify-golf-handicaps`.
- Retour arrière : annuler les commits suffit. Aucune donnée n'est écrite.
