# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Les tests visés se lancent par `make test-backend FILES=<chemin>`. Ne pas lancer deux `make test-backend FILES=…` à la fois : ils partagent la base `testing`. Chaque mutation nommée s'écrit dans le commentaire de tête du fichier de test ; quand un test part, la mutation qu'il attrapait quitte ce commentaire.

## 1. Un propriétaire pour « même parcours » (design D1, D3, D6, D7)

- [x] 1.1 RED : écrire `tests/Feature/CourseMatchTest.php`, sur des lignes de fabrique et des attendus littéraux.
    - `on('rounds', …)` et `on('course_ratings', …)` : «  bethpage black  » / « RED » trouve la ligne « BETHPAGE BLACK / Red » ; « BETHPAGE BLACK / Red » trouve la ligne «  Bethpage Black  » / « red  » ; « le géant » trouve « LE GÉANT » ; « BETHPAGE BLACK / Blue » et « PAYNES VALLEY / Red » ne trouvent pas « BETHPAGE BLACK / Red ».
    - `ratingOfRound` : un round sur « Bethpage Black / RED » lit 714 et 144 de « BETHPAGE BLACK / Red » ; un round sur les tees « Gold » lit deux nuls ; un round sur une ligne `pending` qui garde 720 et 130 lit 720 et 130.
    - `key('rounds')` : un `distinct on` rend une ligne pour « BETHPAGE BLACK / Red » et « bethpage black / red  », deux avec « BETHPAGE BLACK / Blue ».

  Mutations : `lower` retiré ; `trim` retiré ; les tees oubliés ; un filtre `status = 'confirmed'` dans la jointure. Preuve : le fichier échoue parce que la classe n'existe pas.
- [x] 1.2 GREEN : écrire `app/Domain/CourseMatch.php` selon D1, docblock du piège du statut compris. Preuve : 1.1 passe, et chacune des quatre mutations, essayée puis retirée, fait rougir au moins un cas.
- [x] 1.3 RED : dans `FindDuplicateRoundTest.php`, remplacer « course and tees are compared without case nor surrounding spaces » par un cas à deux jeux : la carte de référence sur « PAYNES VALLEY / Red », puis sur « BETHPAGE BLACK / Blue », ne trouve aucun doublon. Mutation : le filtre du parcours retiré de `FindDuplicateRound`. Le code actuel passe déjà ce cas : la preuve est qu'il rougit sous la mutation, essayée puis retirée.
- [x] 1.4 REFACTOR : employer `CourseMatch` aux 16 endroits du tableau du design, sans toucher aux tris. Retirer `CourseRounds::onCourse()` et les docblocks qui disent copier l'expression d'une autre classe. Preuves : `make test-backend FILES="tests/Feature/Courses tests/Feature/Handicaps"`, puis avec `tests/Feature/Rounds`, passent sans changer une assertion ; `grep -rnE 'lower\(trim\([^.]' app` ne rend que `CourseMatch.php` et `RoundController.php`, que la section 3 corrige.
- [x] 1.5 Compléter le câblage, puis retirer trois tests du tableau de D6.
    - Ajouter d'abord deux jeux, où la seule rating de la base est celle de BETHPAGE BLACK / Blue (775 / 155). Dans `VirtualMatchTest`, au test « Manu has the same playing handicap and net… », sur le par 72 : Manu garde `[17, 71]` sur les deux pages. Dans `PlayerIndexComputationTest`, au test « the rating and slope are those of the confirmed rating… » : la rating et le slope sont nuls. Les deux jeux passent dès leur écriture ; leur preuve est la mutation.
    - Essayer ces quatre mutations une à une, chacune retirée avant la suivante, et voir rougir le test nommé :
        - `CourseMatch` retiré de `VirtualMatch::playerRounds()` : « a pick of a deleted round, of other tees… » ;
        - `CourseMatch` retiré de `VirtualMatch::rating()` : le jeu ajouté à « Manu has the same playing handicap and net… » ;
        - la jointure de `PlayerIndexComputation` sur `true` au lieu de `CourseMatch::ratingOfRound` : le jeu ajouté à « the rating and slope are those of the confirmed rating… » ;
        - `CourseMatch` retiré de `VirtualMatchSuggestion` : « a round on other tees or another course is not suggested ».
    - Retirer ensuite « the rating and slope returned recompute the differential… » de `PlayerIndexComputationTest`, et le cas de casse de `VirtualMatchTest` et de `VirtualMatchSuggestionTest`.

  Preuve : le compte rendu nomme, par appel, le test ou le jeu vu rouge ; les trois fichiers passent après les retraits.
- [x] 1.6 `tests/Arch/ArchitectureTest.php` : `App\Domain\CourseMatch` n'emploie qu'`Illuminate` (`toOnlyUse`). Mutation : `use App\Models\Round` dans `CourseMatch`, appelé dans une méthode. Preuve : `make arch-test` passe, et rougit sous la mutation.
- [x] 1.7 Écrire `docs/adr/0019-regles-partagees-a-la-racine-du-domaine.md` au gabarit de `docs/adr/README.md`, avec les alternatives de D3, et sa ligne dans cet index. `ARCHITECTURE.md` : une ligne dans « Structure » sur les règles partagées à la racine d'`App\Domain` ; dans « Index et ratings », la phrase « Une paire se compare toujours en SQL… » nomme `CourseMatch`. Pas de ligne au `CHANGELOG.md` : aucun effet visible. Preuve : `grep -n 'CourseMatch' ARCHITECTURE.md docs/adr/0019-*.md` rend une ligne au moins par fichier.
- [x] 1.8 `make format`, puis `make check` au vert. Commiter sous `refactor: match courses in one place`. Preuve : `git status` est vide.

## 2. Un propriétaire pour l'ordre des rounds (design D2, D5, D6)

- [x] 2.1 RED : écrire `tests/Feature/RoundOrderTest.php`. Cinq rounds de fabrique, à `id` et `created_at` donnés : un du 2026-10-10 enregistré en dernier ; deux du 2026-10-17 enregistrés à deux heures différentes, le plus tardif avec le plus petit `id` ; deux du 2026-10-24 enregistrés au même instant, d'`id` différents. `latestFirst` et `oldestFirst` rendent chacun la liste littérale attendue. Mutations : chacune des trois colonnes retirée du tri. Preuve : le fichier échoue parce que la classe n'existe pas.
- [x] 2.2 GREEN : écrire `app/Domain/RoundOrder.php` selon D2. Preuve : 2.1 passe, et chacune des trois mutations fait rougir un cas.
- [x] 2.3 REFACTOR : employer `RoundOrder` dans les treize fichiers des deux dernières lignes du tableau du design, à la place exacte des `orderBy` remplacés. Preuve : `make test-backend FILES="tests/Feature/Courses tests/Feature/Handicaps"`, puis avec `tests/Feature/Rounds tests/Feature/HomePageTest.php`, passent sans changer une assertion.
- [x] 2.4 Retirer les deux tests « même jour » du tableau de D6, dans `VirtualMatchTest` et `VirtualMatchSuggestionTest`. Avant chaque retrait, enlever l'appel à `RoundOrder` de la lecture et voir rougir le test de câblage nommé, puis remettre l'appel. Preuve : le compte rendu nomme les deux tests vus rouges.
- [x] 2.5 `tests/Arch/ArchitectureTest.php` : `RoundOrder` rejoint la règle de 1.6 ; un test lit les fichiers PHP d'`app/` et attend le motif du tri de D5 dans `app/Domain/RoundOrder.php` seulement. Mutation : `->orderByDesc('rounds.played_on')` remis dans `PlayerStandings`. Preuve : `make arch-test` passe, et rougit sous la mutation.
- [x] 2.6 `ARCHITECTURE.md` et l'ADR 0019 nomment `RoundOrder`. Preuve : `grep -n 'RoundOrder' ARCHITECTURE.md docs/adr/0019-*.md` rend une ligne au moins par fichier.
- [x] 2.7 `make format`, puis `make check` au vert. Commiter sous `refactor: order rounds in one place`. Preuve : `git status` est vide.

## 3. Le parcours de l'adresse (design D4, D5)

- [x] 3.1 RED : dans `tests/Feature/Rounds/RoundComparePageTest.php`, deux scénarios de « Parcours reconnu dans l'adresse de la partie virtuelle ».
    - « Round enregistré sous une autre écriture » : lire `virtualMatch.picks` sur la page du round « istanbul » du 2026-10-02, ouvrir `/rounds/compare` avec ce choix et `course=istanbul`, et attendre « İSTANBUL », « Red », puis Gab et Manu. Mutation : la comparaison en PHP. Preuve : le test échoue, la page étant sur « BETHPAGE BLACK » sans choix.
    - « Adresse abîmée », à deux jeux : `course=BETHPAGE%FF&tees=Red` et `course=BETHPAGE%20BLACK&tees=Red%FF`, avec le round de Gab dans `picks`. Écrire l'adresse à la main, car `http_build_query` n'est pas en cause. Mutation : la garde UTF-8 retirée de `CompareRoundsRequest`. Ce test passe sur le code actuel ; la preuve est qu'il rougit sous la mutation une fois 3.2 écrit (500, SQLSTATE 22021).
- [x] 3.2 GREEN : écrire `KnownCourses::find()` et la garde de `CompareRoundsRequest::stringQuery()` selon D4 ; retirer `RoundController::knownCourse()`. Preuve : le fichier entier passe, avec « a known course is found without case… » et « the picks of an unknown course are ignored… », qui prouvent les deux autres scénarios.
- [x] 3.3 `tests/Arch/ArchitectureTest.php` : le test de 2.5 attend aussi le motif de comparaison de D5 dans `app/Domain/CourseMatch.php` seulement. Mutation : `mb_strtolower(trim($value))` remis dans `RoundController`. Preuve : `make arch-test` passe, et rougit sous la mutation.
- [x] 3.4 `CHANGELOG.md`, sous `## [Unreleased]`, `### Fixed` : « Virtual match page: the course of the address is matched as everywhere else, so the link of a round saved as « istanbul » opens « İSTANBUL » with its players instead of the first course. » `ARCHITECTURE.md`, « Lectures » : le parcours de l'adresse vient de `KnownCourses::find()`. Preuve : les deux lignes sont dans le diff.
- [x] 3.5 `make format`, puis `make check` au vert. Commiter sous `fix: match the course of the virtual match address in sql`. Preuve : `git status` est vide.

## 4. Vérification

- [ ] 4.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, sur le jeu de démonstration. À voir :
    - `/rounds` : la liste commence par les rounds des 25, 24 et 17 octobre 2026 ;
    - la page du round du 24 octobre 2026, « Voir la partie virtuelle » : Manu 71, Sean 71, Gab 76, comme le dit `features/rounds.md` ;
    - `/rounds/compare?course=payNES%20valley&tees=BLUE` : la page s'ouvre sur « PAYNES VALLEY / Blue » ;
    - `/rounds/compare?course=PAYNES%FF&tees=Blue` : la page s'ouvre sur le premier parcours, sans choix ni erreur ;
    - `/courses`, `/handicaps` et `/handicaps/calcul` : BETHPAGE BLACK / Red garde 71,4 et 144, et les rounds de Manu vont du plus récent au plus ancien.

  Preuves : captures dans `reports/captures/single-course-match-and-round-order/`, relues, et la console de chaque page.
- [ ] 4.2 Relire la carte `.ai/skills/verify-golf-handicaps/features/rounds.md`. Aucune page ne change d'aspect ni de geste : ne la modifier que si 4.1 l'a contredite. Preuve : le compte rendu dit ce qui a été comparé.
- [ ] 4.3 Relire chaque scénario du delta et nommer, dans le compte rendu, le test ou la capture qui le prouve. `make openspec ARGS="validate --all --strict"` et `make check` au vert. S'il reste un fichier modifié, le commiter sous `docs: update the verification map`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement une fois les critères d'acceptation vérifiés et `make check` vert.
- La pull request ferme l'issue GitHub 71.
