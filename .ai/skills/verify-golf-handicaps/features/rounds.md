# Rounds

## Sub-features

- Liste `/rounds` : du plus récent au plus ancien, scores bruts et gagnant net.
- Page d'un round `/rounds/{round}` : classement net, suggestion d'une partie virtuelle ou lien « Comparer avec d'autres rounds », carte de score, photo de la carte.
- Partie virtuelle `/rounds/compare` : des rounds du même parcours et des mêmes tees, joués à des jours différents, classés en net. Rien n'est enregistré.
- Saisie manuelle `/rounds/new` et modification `/rounds/{round}/edit`, avec le même éditeur. Sous la grille, le bloc « Distances » est replié ; il s'ouvre seul quand une distance est en problème.
- Suppression, confirmée dans une boîte de dialogue.

## How to get to it (user POV)

Onglet « Rounds », puis un round de la liste. « Comparer » et « Saisie manuelle » sont en haut de la liste ; « Modifier » et « Supprimer » sont en haut de la page d'un round.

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

État qui prouve : l'adresse est `/rounds`, le message « Round supprimé. » s'affiche et la liste passe de 27 à 26 rounds.

Partie virtuelle, depuis le round joué seul par Gab :

```bash
drive open /rounds
drive click link "24 octobre 2026 PAYNES VALLEY · Blue Gab 76 1ER NET Gab"
drive click link "Voir la partie virtuelle"
drive click button "Voir la carte combinée"
drive click button "Retirer Manu, 25 oct. 2026"
```

État qui prouve : la page du round suggère « Manu (25 oct.) et Sean (25 oct.) ont joué ce parcours. ». La partie virtuelle annonce « ÉGALITÉ », « Manu et Sean », « 71 net », et le classement donne Manu 71, Sean 71, Gab 76, chacun avec la date de son round. La carte combinée porte cette date sous chaque nom. Sans Manu, « AURAIT GAGNÉ » nomme Sean, « 71 net · 5 coups devant Gab », et la carte reste ouverte.

Saisie manuelle :

```bash
drive open /rounds/new
drive select "Parcours connu" "BETHPAGE BLACK / Red"
drive select "Joueur de la ligne 1" "Gab"
drive fill "Ligne 1 trou 1" "4"
```

État qui prouve : les pars et les index du parcours se remplissent, et le bouton du bas passe de « 18 problèmes à corriger » à « 17 problèmes à corriger ». Il devient « Enregistrer » quand les 18 trous sont remplis.

Par impossible, sur une carte dont les 18 trous sont remplis :

```bash
drive fill "Par trou 3" "6"
```

État qui prouve : la barre du bas dit « Par 6 hors de 3 à 5 », en ambre, et le bouton, désactivé, « 1 problème à corriger ».

Fondu d'une case en erreur, sur l'éditeur d'un round enregistré, bloc « Distances » ouvert : écrire 1200 à « Distance trou 3 », quitter la case, la remettre à 200, puis faire de même avec 6 à « Par trou 3 ». `drive` ne lit pas un style : un script `playwright-core` branché sur le même Chrome relève à chaque image le fond et la bordure calculés de la case.

État qui prouve : les deux cases ont `transition-property` à `background-color, border-color` et `transition-duration` à `0.15s` ; leur fond et leur bordure passent par des teintes intermédiaires, à l'aller comme au retour, et finissent en 150 ms environ. Sous `reducedMotion: 'reduce'`, l'image suivante est déjà ambre, sans teinte intermédiaire.

Case déjà en erreur à l'ouverture : aucun import de démonstration n'a de distance en erreur, et une lecture par l'IA demande une clé d'API. Partir de l'import à vérifier : dans `/import`, toucher « Vérifier », ouvrir le bloc « Distances », écrire 1200 à « Distance trou 3 », quitter la case, attendre « Enregistré », puis recharger l'écran. La correction enregistrée rouvre la carte avec cette distance.

État qui prouve : dès sa première image, le bloc est déplié et la case, à 1200, est ambre, sans `transitionrun`. La barre du bas dit « Distance 1200 hors de 1 à 999 ».

Retrait d'une ligne, dont les cases quittées partent avec elle :

```bash
drive open /rounds/new
drive click button "Ajouter une ligne"
drive click textbox "Ligne 1 trou 3"
drive click button "Retirer la ligne 1"
```

État qui prouve : le bouton du bas passe de « 76 problèmes à corriger » à « 57 problèmes à corriger », et la ligne qui reste n'a aucune case ambre : aucun repère ne porte `[invalid]`. La bordure ambre de la liste « Choisir un joueur » est normale : la ligne n'a pas de joueur.

Même geste depuis la ligne qui reste :

```bash
drive open /rounds/new
drive click button "Ajouter une ligne"
drive click textbox "Ligne 2 trou 3"
drive click button "Retirer la ligne 1"
```

État qui prouve : le trou 3 de la ligne qui reste est en ambre, et c'est la seule case : `textbox "Ligne 1 trou 3" [invalid]`.

## Gotchas

- Le nom accessible d'un round contient toute sa ligne. Le copier d'un `snapshot` : après une modification, les scores changent.
- « Modifier » et « Supprimer » portent le même nom ailleurs ; la boîte de dialogue se vise avec `--in alertdialog`.
- Une écriture à la fois dans l'éditeur : pendant « Enregistrement du round… » ou « Création du joueur… », « Enregistrer » et tous les boutons « Créer » sont désactivés, et Entrée dans le nom d'un nouveau joueur n'envoie rien. Les cases et les noms restent modifiables. L'attente ne s'affiche qu'à l'endroit qui envoie. Un bouton « Créer » se nomme « Créer le joueur de la ligne 1 ».
- L'éditeur bloque une carte incohérente avant l'envoi : le refus du serveur ne se provoque pas avec `drive`. Un script `playwright-core` branché sur le même Chrome, service worker contourné comme le dit [access.md](access.md), change le corps du `POST /rounds` avec `page.route` : `holes[2].par` à 6, sur une carte complète. Un toast rouge dit alors « Par 6 hors de 3 à 5 », l'adresse reste `/rounds/new`, la carte saisie reste à l'écran avec son par d'origine, « Enregistrer » reste actif, et aucun round n'est écrit. La console n'a pas d'erreur.
- Seul le round du 17 octobre 2026 a une photo.
- La suggestion ne vient que d'un round du même parcours et des mêmes tees à 7 jours ou moins : `make demo` n'en a que sur les rounds des 24 et 25 octobre 2026.
- `/rounds/{round}/photo` rend une image, pas une page.
- Sur `/rounds/compare` sans choix, à 390 × 667, la liste « + Ajouter » descend jusqu'à la barre d'onglets et passe par-dessus : toucher un joueur-round à cette hauteur l'ajoute, sans ouvrir d'onglet. `drive viewport 390 667` donne cette taille.
- Le `summary` du bloc « Distances » ne se vise pas par rôle et nom : `drive click` ne peut pas l'ouvrir. Un script branché sur le même Chrome le vise par la balise `summary`.
