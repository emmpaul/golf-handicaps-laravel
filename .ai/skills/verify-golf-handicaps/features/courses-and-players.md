# Parcours et joueurs

## Sub-features

- Page `/courses` : rating et slope de chaque parcours et tees, saisis à la main ou proposés par Simulator Golf Tour, puis confirmés.
- Page `/players` : ajout d'un joueur, nouveau nom, alias reconnus sur les cartes.

## How to get to it (user POV)

Onglets « Parcours » et « Joueurs ». Sur la page d'un round, le rating mène aussi aux parcours.

## Driving it

```bash
drive open /courses
drive click button "Confirmer 72,9 / 131 pour PAYNES VALLEY / Blue"
drive fill "Rating de CALA NOVA / White" "72,1"
drive fill "Slope de CALA NOVA / White" "130"
drive click button "Enregistrer" --in listitem --named "CALA NOVA / White"
```

État qui prouve : les deux parcours passent de « SANS RATING » à « CONFIRMÉ » avec leurs valeurs.

```bash
drive open /players
drive fill "Nouveau joueur" "Zoé"
drive click button "Ajouter"
drive click button "Modifier" --in listitem --heading "Zoé"
drive fill "Nouvel alias de Zoé" "ZO"
drive click button "Ajouter l’alias"
```

État qui prouve : Zoé apparaît dans la liste avec « PAS D'INDEX », puis la liste « Alias de Zoé » contient ZO.

## Gotchas

- Chaque parcours a son bouton « Enregistrer » : préciser la zone.
- « Relancer la recherche » interroge le vrai site Simulator Golf Tour. Ne pas s'en servir pour une preuve.
- Les apostrophes des noms sont tantôt droites, tantôt courbes : copier le nom d'un `snapshot`.
- Un joueur ne se supprime pas ; `make demo` repart de trois joueurs.
- Groupe vide : sur `/players`, « Aucun joueur. » remplace la liste, sous « Nouveau joueur » et « Ajouter ». `make demo` ne le montre pas.
- Entrent en 250 ms : sur `/courses`, le parcours SGT et la proposition ou les choix d'une recherche qui se termine page ouverte ; sur `/players`, les formulaires ouverts par « Modifier ». `drive` attend 400 ms de calme avant de capturer : une capture montre toujours l'état final, jamais l'entrée.
