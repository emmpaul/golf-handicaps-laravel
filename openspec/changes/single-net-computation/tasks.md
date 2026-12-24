# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Les tests visés se lancent par `make test-backend FILES=<chemin>` et `make test-frontend FILES=<chemin>`. Ne pas lancer deux `make test-backend FILES=…` à la fois : ils partagent la base `testing`. Chaque mutation nommée s'écrit dans le commentaire de tête du fichier de test ; quand un test part, la mutation qu'il attrapait quitte ce commentaire. Une mutation s'essaie puis se retire avant la suivante.

## 1. La rating confirmée et son repli, écrits une fois (design D1, D3, D4)

- [ ] 1.1 RED : écrire `tests/Unit/Handicaps/CourseRatingTest.php`. `CourseRating::confirmed(714, 144)` égale `new CourseRating(714, 144)` ; `confirmed(null, null)` vaut `null` ; `fallback(71)` égale `new CourseRating(710, 113)`. Mutation : le par rendu sans × 10 dans `fallback`. Preuve : le fichier échoue parce que les méthodes n'existent pas.
- [ ] 1.2 GREEN : ajouter `confirmed()`, `fallback()` et `toArray()` à `app/Domain/Handicaps/CourseRating.php`, et les employer dans `RecomputePlayerStats`. Preuves : 1.1 passe et rougit sous sa mutation ; `make test-backend FILES="tests/Feature/Handicaps/RecomputePlayerStatsTest.php tests/Unit/Handicaps"` passe sans changer une assertion.
- [ ] 1.3 RED : écrire `tests/Feature/Handicaps/ConfirmedRatingTest.php`. `ConfirmedRating::for('BETHPAGE BLACK', 'Red')`, un état de `CourseRatingFactory` par jeu : `bethpageRed()` rend 714 et 144 ; `bethpageBlue()` seule rend `null` ; `proposed()`, non confirmée, rend `null`. Mutations : `CourseMatch` retiré de la requête (le jeu Blue lit 775 et 155) ; la rating lue dans `tees_read` (le jeu de la proposition lit 714 et 144). Preuve : le fichier échoue parce que la classe n'existe pas.
- [ ] 1.4 GREEN : écrire `app/Domain/Handicaps/Queries/ConfirmedRating.php` selon D3. Preuve : 1.3 passe, et rougit quand `CourseMatch` est retiré.
- [ ] 1.5 RED : faire attendre la forme de D4 aux tests, `['ratingT' => 714, 'slope' => 144]` ou `null`.
    - `RoundPagesTest` (`round.rating`, deux tests), `RoundComparePageTest` (`match.rating`) et `VirtualMatchTest` (« three players of two days… »).
    - `RoundLeaderboardTest` : `for($round)` rend `rating` et `lines` ; le jeu de la proposition attend `null`. Dans `VirtualMatchTest`, « Manu has the same playing handicap and net… » lit `lines`.
    - `rounds-show.test.tsx` et `rounds-compare.test.tsx` : la rating sans `rated`, et `null` sans rating. Les textes attendus restent « SANS RATING » et « sans rating (slope 113) ».

  Mutations : `RoundLeaderboard` rend le repli dans `rating` au lieu de `null` ; `show.tsx` écrit toujours la rating. Preuve : ces tests échouent sur le code actuel.
- [ ] 1.6 GREEN : appliquer D3 et D4 à `RoundLeaderboard`, `RoundDetail`, `LatestRound`, `VirtualMatch`, `show.tsx` et `compare.tsx`. Retirer les deux méthodes `rating()` et le paramètre `$rating` de `RoundLeaderboard::for()`. `RoundList` emploie `confirmed()` et `fallback()`. À ce stade, `NetRanking::rank()` garde sa signature, et ces trois lectures construisent leur `RatedCourse` avec `$rating ?? CourseRating::fallback($par)`. Dans `RoundPagesTest`, les commentaires de mutation qui citent `rated` ou `for($round)` suivent la nouvelle forme. Preuves :
    - `make test-backend FILES="tests/Feature/Handicaps tests/Feature/Rounds tests/Feature/HomePageTest.php"` passe, tests du nombre de requêtes compris et inchangés ;
    - les deux fichiers du front passent, et les deux mutations de 1.5 font rougir un test chacune ;
    - `grep -rlE '\b113\b' app` ne rend que `CourseRating.php`, `Whs.php`, `RemoveCourseRating.php` et `CourseRatingController.php`, ces deux derniers pour un commentaire.
- [ ] 1.7 `ARCHITECTURE.md`, « Index et ratings » : la ligne « Recalcul » nomme `CourseRating::fallback()` pour le par du round et le slope 113 ; la ligne « Lectures » dit que `RoundLeaderboard` et `VirtualMatch` lisent la rating par `ConfirmedRating`. Preuve : `grep -c 'ConfirmedRating\|CourseRating::fallback' ARCHITECTURE.md` rend 2 au moins.
- [ ] 1.8 `make format`, puis `make check` au vert. Commiter sous `refactor: read the confirmed rating in one place`. Preuve : `git status` est vide.

## 2. Un seul calcul du net (design D2, D5)

- [ ] 2.1 RED : dans `tests/Unit/Handicaps/NetRankingTest.php`, donner à chaque `NetEntry` son par et sa rating, et appeler `rank()` sans deuxième paramètre. Les attendus des quatre tests de `rank()` ne changent pas ; les entrées sans rating prennent le par 71. Ajouter un test à deux jeux, « each line plays on the par of its own round », avec les valeurs du tableau de D5. Mutations : celles du même tableau. Preuve : le fichier échoue sur la signature.
- [ ] 2.2 GREEN : appliquer D2 à `NetEntry`, `NetRanking`, `RoundLeaderboard`, `RoundList` et `VirtualMatch`. `competitionRanks()` devient privée ; ses trois tests partent avec leur commentaire de mutation, et la mutation « a dense rank » reste dans celui du haut. Preuves :
    - `make test-backend FILES="tests/Unit/Handicaps tests/Feature/Handicaps tests/Feature/Rounds tests/Feature/HomePageTest.php"` passe sans changer une assertion des dossiers `tests/Feature` ;
    - les deux mutations de 2.1 font rougir chacune un jeu ;
    - `grep -rln 'CourseRating::fallback\|Whs::courseHandicap\|new RatedCourse' app` ne rend que `NetRanking.php` et `RecomputePlayerStats.php`.
- [ ] 2.3 `VirtualMatchTest` : retirer les deux doublons, une fois leurs remplaçants vus rouges.
    - Dans `VirtualMatch`, donner le par du round le plus récent à toutes les lignes : le jeu « rated 71,4 / 144 » de « each line plays on the par of its own round… » rougit (Gab lit 1 et 73 au lieu de 2 et 72). Remettre le code, puis retirer le jeu « without a rating » et raccourcir le nom du test.
    - Dans `ConfirmedRating`, retirer `CourseMatch` : le jeu Blue de `ConfirmedRatingTest` rougit. Remettre le code, puis retirer « Manu has the same playing handicap and net as on the page of his round ».
    - Replier `gabThenRound()` dans le seul test qui l'emploie encore, et mettre à jour le commentaire de tête : les mutations du repli et de `CourseMatch` sur la rating en partent.

  Preuve : le compte rendu nomme les deux jeux vus rouges ; le fichier passe après les retraits.
- [ ] 2.4 `ARCHITECTURE.md`, « Index et ratings » : « Calcul pur » dit que `NetRanking` calcule le handicap de jeu, le net et le rang de chaque joueur-round sur le par et la rating que porte sa `NetEntry`, ou sur le repli ; « Lectures » ne nomme plus `NetRanking::competitionRanks()`. `CHANGELOG.md`, sous `## [Unreleased]`, `### Changed` : « Net leaderboards: the round page, the home page, the list of rounds and the virtual match share one computation of the playing handicap, the net and the rank; no displayed number changes. » Preuves : `grep -c competitionRanks ARCHITECTURE.md` rend 0, et la ligne du changelog est dans le diff.
- [ ] 2.5 `make format`, puis `make check` au vert. Commiter sous `refactor: compute the net of a player round in one place`. Preuve : `git status` est vide.

## 3. Vérification

- [ ] 3.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, sur le jeu de démonstration. À voir, sans erreur dans la console :
    - la page du round du 17 octobre 2026 : la méta finit par « 71,4 / 144 », et le classement donne « 1 Manu 1ER 88 − 26 62 » puis « 2 Gab 72 − 0 72 » ;
    - `/rounds` : ce round a Manu pour « 1ER NET » ;
    - la page du round du 24 octobre 2026 : la méta finit par « SANS RATING », et « Voir la partie virtuelle » donne « sans rating (slope 113) », Manu 71, Sean 71, Gab 76 ;
    - `/rounds/compare?course=BETHPAGE%20BLACK&tees=Red` : « rating 71,4 · slope 144 » ;
    - l'accueil : le dernier round, du 25 octobre 2026, donne Manu 71 et Sean 71 au rang 1.

  La carte `features/rounds.md` ne change pas : aucune page ne montre autre chose qu'avant. Preuve : le compte rendu cite chaque valeur lue et les captures.
- [ ] 3.2 Relire la section « What Changes » de la proposition et nommer, pour chaque point, le test ou le fichier qui le prouve. Preuve : la liste est dans le compte rendu.
- [ ] 3.3 `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the net computation`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement après `make check` au vert. Il n'a pas de delta : aucune spec principale ne change.
- Fermer l'issue GitHub 72 par la pull request.
