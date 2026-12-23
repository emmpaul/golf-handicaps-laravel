# Rounds

## Sub-features

- Liste `/rounds` : du plus récent au plus ancien, scores bruts et gagnant net.
- Page d'un round `/rounds/{round}` : classement net, carte de score, photo de la carte.
- Saisie manuelle `/rounds/new` et modification `/rounds/{round}/edit`, avec le même éditeur. Sous la grille, le bloc « Distances » est replié ; il s'ouvre seul quand une distance est en problème.
- Suppression, confirmée dans une boîte de dialogue.

## How to get to it (user POV)

Onglet « Rounds », puis un round de la liste. « Saisie manuelle » est en haut de la liste ; « Modifier » et « Supprimer » sont en haut de la page d'un round.

## Driving it

Page d'un round :

```bash
drive open /rounds
drive click link "17 octobre 2026 BETHPAGE BLACK · Red Gab 72 Manu 88 1ER NET Manu"
```

État qui prouve : le classement net donne « 1 Manu 1ER 88 − 26 62 » et « 2 Gab 72 − 0 72 ». La carte de score a 18 trous et finit par « TOTAL · PAR 71 », 72 pour Gab et 88 pour Manu. La photo de la carte s'affiche en bas.

Modification d'un score, depuis cette page :

```bash
drive click link "Modifier"
drive fill "Ligne 1 trou 1" "4"
drive click button "Enregistrer"
```

État qui prouve : la page du round revient avec « Round enregistré. », et le total de Gab passe de 72 à 71.

Suppression :

```bash
drive open /rounds
drive click link "9 avril 2026 PAYNES VALLEY · Blue Manu 96 1ER NET —"
drive click button "Supprimer"
drive click button "Supprimer" --in alertdialog --named "Supprimer ce round ?"
```

État qui prouve : l'adresse est `/rounds`, le message « Round supprimé. » s'affiche et la liste passe de 25 à 24 rounds.

Saisie manuelle :

```bash
drive open /rounds/new
drive select "Parcours connu" "BETHPAGE BLACK / Red"
drive select "Joueur de la ligne 1" "Gab"
drive fill "Ligne 1 trou 1" "4"
```

État qui prouve : les pars et les index du parcours se remplissent, et le bouton du bas passe de « 18 problèmes à corriger » à « 17 problèmes à corriger ». Il devient « Enregistrer » quand les 18 trous sont remplis.

## Gotchas

- Le nom accessible d'un round contient toute sa ligne. Le copier d'un `snapshot` : après une modification, les scores changent.
- « Modifier » et « Supprimer » portent le même nom ailleurs ; la boîte de dialogue se vise avec `--in alertdialog`.
- Seul le round du 17 octobre 2026 a une photo.
- `/rounds/{round}/photo` rend une image, pas une page.
- Le `summary` du bloc « Distances » ne se vise pas par rôle et nom : `drive click` ne peut pas l'ouvrir. Un script branché sur le même Chrome le vise par la balise `summary`.
