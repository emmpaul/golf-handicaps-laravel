# Proposition : un propriétaire pour « même parcours » et pour l'ordre des rounds

## Why

Deux règles du domaine sont recopiées dans les lectures (issue GitHub 71). « Même parcours » (nom et tees, sans casse ni espaces autour) est écrite 16 fois dans 14 fichiers. « Du plus récent au plus ancien » (date de jeu, date d'enregistrement, identifiant) l'est 11 fois dans 10 fichiers, et 2 fois dans l'autre sens. Un test n'existe que pour surveiller une de ces copies.

L'issue n'avait trouvé aucune divergence. Il y en a une. La page Partie virtuelle compare les parcours en PHP, alors que l'ADR 0010 le défend, et PHP ne met pas « İ » en minuscule comme PostgreSQL. Avec des rounds sur « istanbul » et « İSTANBUL », réunis en un seul parcours partout ailleurs, le lien du plus ancien vers la partie virtuelle ouvre le premier parcours de la liste, sans aucun joueur choisi.

Les changements dont celui-ci dépend sont terminés : `players-and-rounds`, `handicap-index`, `course-rating-sgt` et `index-computation-page` sont archivés. `virtual-match` est livré en 0.5.0 et attend son archivage.

## What Changes

- Un module du domaine détient la comparaison de deux parcours, y compris la jointure d'un round vers sa rating. Un autre détient l'ordre des rounds, dans les deux sens. Chaque lecture et chaque écriture qui portait une copie les emploie.
- Page Partie virtuelle : le parcours de l'adresse est reconnu par la même règle que la liste des parcours connus.
- Les cas de test « autre casse » et « même jour » se concentrent sur ces deux modules. Chaque lecture garde un cas qui prouve qu'elle les emploie ; deux jeux de test s'ajoutent là où ce cas manquait (D6).
- Cinq tests partent, et un sixième est remplacé, comme l'issue le demande. Le design (D6) les nomme, avec ce qui les couvre.
- Un test d'architecture refuse une nouvelle copie de l'une ou l'autre règle.

Non-objectifs :

- changer ce que « même parcours » ou « plus récent » veut dire ;
- toucher à l'index unique de `course_ratings` ou à une migration ;
- réunir les replis « sans rating » (par du round, slope 113) de `RoundLeaderboard`, `VirtualMatch` et `RoundList` ;
- toucher à la correspondance avec les parcours de Simulator Golf Tour, à la recherche de la page Parcours ou à la comparaison des noms de joueurs, qui suivent d'autres règles ;
- trier autrement les joueurs, les imports ou les parcours.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `rounds` : exigence nouvelle, « Parcours reconnu dans l'adresse de la partie virtuelle ». Elle prolonge « Parcours connus », qui ne change pas. Elle est ici et non dans `virtual-match`, dont la spec principale n'existe pas avant son archivage.

## Impact

- Domaines `Courses`, `Handicaps` et `Rounds`, la commande `golf:queue-rating-lookups`, `RoundController` et `CompareRoundsRequest`. Aucun fichier du front.
- Aucune route, aucune migration, aucune dépendance. La page Partie virtuelle fait une requête SQL de plus quand son adresse nomme un parcours ; les autres pages gardent leur nombre de requêtes.
- Documentation : ADR 0019, `ARCHITECTURE.md`, `CHANGELOG.md`.
- Accès et confidentialité : rien ne change. Les pages restent derrière la session du code d'accès, et aucune donnée nouvelle ne sort.
- Changements ouverts : `virtual-match` modifie d'autres exigences de `rounds`, et `isolate-demo-round-draws` une autre capacité. Aucun conflit.
- Retour arrière : annuler les commits. Aucune donnée n'est écrite autrement.
