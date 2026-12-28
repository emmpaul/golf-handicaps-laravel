# Handicaps et coups à donner

## Sub-features

- Page `/handicaps` : index d'un joueur, ses différentiels, ses statistiques, ses rounds.
- Page `/handicaps/calcul` : les cinq étapes du calcul avec les rounds du joueur choisi.
- Page `/strokes` : coups reçus par chaque joueur sur un parcours, en mode « Écart » ou « Complet ».

## How to get to it (user POV)

Onglet « Handicaps », puis le nom d'un joueur. « Coups à donner » est en haut de cette page. « Comment l'index est calculé » est en bas des pages Joueurs, Parcours et d'un round.

## Driving it

```bash
drive open /handicaps
drive click link "Manu" --in navigation --named "Choisir un joueur"
drive open /handicaps/calcul
drive click link "Manu" --in navigation --named "Choisir un joueur"
```

État qui prouve : l'adresse gagne `?joueur=`, l'index de Manu est 18,1, et l'étape « 01 Score ajusté » de Manu montre le trou 2 plafonné, 8 ramené à 7.

```bash
drive open /strokes
drive click checkbox "Gab Index −0,5"
drive click checkbox "Manu Index 18,1"
drive select "Parcours" "CALA NOVA / White"
drive click radio "Complet"
```

État qui prouve : la liste « Coups reçus » apparaît dès le deuxième joueur, et ses nombres changent avec le parcours. Sur BETHPAGE BLACK / Red, Manu reçoit 23 coups et Gab aucun.

Onglet d'un joueur touché après un round écrit ailleurs : `/handicaps` ouvert sur Gab, écrire un round d'un autre joueur par `vendor/bin/sail artisan tinker` avec `CreateRound`, sur « BETHPAGE BLACK / Red » que le jeu de démonstration connaît déjà, puis toucher l'onglet de ce joueur sans recharger.

État qui prouve : l'index, la tendance et la pastille « PROVISOIRE », ou son absence, sont ceux d'un rechargement complet, et la première ligne de l'historique porte cet index sous « APRÈS ». Sur `/handicaps/calcul`, l'index de l'étape 05 suit de la même façon.

## Gotchas

- Le signe des index est le vrai moins « − », pas le tiret. Copier le nom d'un `snapshot`.
- Tout round ajouté, modifié ou supprimé change les index : ceux cités valent juste après `make demo`.
- Le bloc STATS arrive avec la page : il est là dès le premier relevé, et la liste des rounds ne descend pas.
- Sans deux joueurs cochés, `/strokes` demande d'en choisir et n'affiche aucun coup.
- Échec connu : aucun joueur de démonstration n'a d'index provisoire (1 ou 2 rounds). La page de calcul en donne seulement la règle.
- Sur `/strokes`, le bloc de coups d'un joueur entre en 250 ms. `drive` attend 400 ms de calme avant de capturer : une capture montre toujours l'état final, jamais l'entrée.
- L'échelle du graphique se lit sur les 20 barres dessinées : la plus haute fait 110 px, même si un round plus ancien a un plus grand différentiel. `drive` ne lit pas une hauteur : un script `playwright-core` jetable sous `reports/` mesure les `[data-part=bar]`, une fois l'animation de 600 ms finie.
