# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

- Tests visés : `make test-backend FILES="…"`. Jamais deux `make test-backend` à la fois : ils partagent la base `testing`.
- « Mutation » : avant un retrait, appliquer au code la mutation du constat (tableaux de `design.md`) et constater que le voisin gardé rougit. Une mutation s'essaie seule et se retire aussitôt. Si le voisin reste vert, garder le test et le dire dans le compte rendu (design D1).
- Les tests se cherchent par leur titre : les numéros de ligne de l'issue valent pour le commit 1e12665.
- Un import `use` devenu inutile part avec le code qui s'en servait.
- Aucun fichier de production ne change dans les commits. Avant chaque commit, `git status --short app bootstrap config database routes` ne montre rien.

## 1. Une seule copie de chaque aide

- [x] 1.1 Relever la couverture de départ : `vendor/bin/sail php vendor/bin/pest --parallel --coverage-clover=reports/coverage-before.xml`. Preuve : le fichier existe, et le nombre de tests et d'instructions couvertes est noté (997 et 2255 sur 2281 à la proposition).
- [x] 1.2 L52-10 et X-tests-php-16 (design D4), `tests/Pest.php` : `referenceCardOn(string $playedOn, array $lines, string $courseName = 'BETHPAGE BLACK', string $tees = 'Red')`. L'employer dans `createManuStrokesInAnotherCase()`, `referenceCardOnCourse()` (qui garde `$par1`), `gabAndManuCardOnCourse()`, `compareRoundCard()`, `RoundLeaderboardTest`, `StrokesPageTest`, `RoundPagesTest` et `ConfirmCourseRatingTest`. Preuves : ces fichiers passent ; plus aucune affectation `['courseName']` ne suit un appel à `referenceCardOn()`.
- [x] 1.3 L49-8 : déplacer `referenceStrokes()` et `referencePars()` de `DifferentialTest` à `tests/Pest.php`, et réduire le test d'`AdjustedScoreTest` à une attente. Preuves : `AdjustedScoreTest` passe seul ; mutation `Whs::MAX_OVER_PAR` à 3.
- [x] 1.4 L52-9 et X-tests-php-15 : `ratingPairs()`, triée par `course_name` puis `tees`, va dans `tests/Pest.php` et remplace `queuedRatingRows()`. Preuve : `QueueCourseRatingLookupTest` et `QueueRatingLookupsCommandTest` passent, chacun seul.
- [x] 1.5 L54-6 et L53-5 : déplacer `scorecardUpload()` et `createDailyRoundsOf()` dans `tests/Pest.php` ; retirer `referencePhoto()` et les deux boucles de `HandicapsPageTest` et `RecomputePlayerStatsTest`. Preuves : `CreateImportTest`, `IdempotentUploadTest`, `HandicapsPageTest`, `RecomputePlayerStatsTest` et `PlayerIndexComputationTest` passent, chacun seul ; mutation `Whs::WINDOW` à 30.
- [x] 1.6 X-tests-php-13 : déplacer `assertSecurityHeaders()` dans `tests/Pest.php` et l'appeler dans `MissingPasscodeTest`. Preuve : mutation de l'ordre des middlewares dans `bootstrap/app.php`.
- [x] 1.7 L51-2 et X-tests-php-12 (design D4) : déplacer `underEnvironment()` dans `tests/Pest.php` ; `TestCase::loadConfigUnder()` et `MissingPasscodeTest` l'appellent, ce dernier ne gardant dans `finally` que l'effacement du fichier de cache. Preuves : `AiStartupConfigurationTest`, `MissingPasscodeTest`, `InitialPlayersCommandTest`, `TrustedProxiesTest`, `SessionCookieTest` et `SecurityHeadersTest` passent, chacun seul ; `ls bootstrap/cache` donne la même chose avant et après.
- [x] 1.8 X-tests-php-14 (design D4) : ajouter `jobRanBeforeRollback()` à `tests/Pest.php` et l'employer dans `QueueCourseRatingLookupTest`, `CreateImportTest` et `RetryImportReadingTest`. Dans `RoundActionsTest`, « a rolled back deletion… » ouvre et annule la transaction à la main, sans `catch`. `DeleteImportTest` ne change pas. Preuve : les quatre mutations du constat, chacune rouge dans le test de son Action.
- [x] 1.9 L53-6, L54-2, L54-3, L55-3, L57-6, L58-2, L58-3 et X-tests-php-17 : appeler les aides déjà là.
  - `createPlayersOnTest('Gab', 'Manu')` dans le `beforeEach` de `RoundActionsTest`, `FindDuplicateRoundTest`, `KnownCoursesTest`, `RoundSchemaTest`, `RoundLeaderboardTest`, `RecomputePlayerStatsTest` et `StatsSchemaTest` ;
  - `createRoundCard()` dans `RoundPagesTest`, `FindDuplicateRoundTest`, `KnownCoursesTest` et `PlayersPageTest` ; `CreateRound` reste où il est l'Action testée ;
  - `queriesDuring()` dans `RoundPagesTest`, `VirtualMatchTest` et `VirtualMatchSuggestionTest` ;
  - `sgtFixture('scorecard_30.jpg')` au lieu de `sgtScorecard30()` dans `SgtScorecardReaderTest`.

  Preuves : ces fichiers passent ; une requête ajoutée dans `VirtualMatch`, `VirtualMatchSuggestion` puis `RoundList` rougit le test de chacun.
- [x] 1.10 L52-7 et L52-8 (design D7) : retirer `sgtReadingWith()` au profit de `[...bethpageSgtReading(), 'par' => 72]`, et `bethpageTeesRead()`, dont l'`array_map` en triplets passe dans l'assertion. Preuve : `LookUpCourseRatingTest` et `CoursesPageTest` passent, et `make duplicates` ne trouve aucun clone.
- [x] 1.11 `CHANGELOG.md`, sous `## [Unreleased]`, `### Changed` : « Tests: the helpers copied between the PHP test files have one copy in `tests/Pest.php`; what the tests check does not change. » Preuve : la ligne est dans le diff.
- [x] 1.12 `make format`, puis `make check` au vert, avec autant de tests qu'en 1.1. Commiter sous `test: share the helpers copied between the php test files`. Preuve : `git status` est vide.

## 2. Accès, pages, joueurs et imports

- [x] 2.1 X-tests-php-1, L57-1, L57-5 et L58-7 (design D2). Preuve : les mutations de chacun, puis `make test-backend FILES="tests/Feature/AccessTest.php tests/Feature/ProtectedRoutesTest.php tests/Feature/ServerTimingTest.php"`.
  - `AccessTest` gagne `'players' => ['/players']` dans le jeu des pages sans session, avant tout retrait ;
  - retirer « the page « Calcul de l'index » asks for the passcode session » de `ProtectedRoutesTest`, et « without a session… » de `HomePageTest`, `HandicapsPageTest`, `StrokesPageTest` et `PlayersPageTest` ;
  - retirer les lignes `list` et `round` de `RoundPagesTest` ; le titre devient « without a session the entry, the correction and the photo of a round redirect to /login ».
- [x] 2.2 X-tests-php-2 et L53-1 : retirer les tests « a sub-address… answers 404 » de `HandicapsPageTest`, `IndexComputationPageTest` et `StrokesPageTest`. Preuve : mutations du constat, rouges dans `AccessTest`.
- [x] 2.3 X-tests-php-3 et L51-1 (design D3), `AccessTest` : « each section answers 200 with its own page » devient « the Coups and Parcours pages are served, even without any player », avec deux lignes, `'strokes' => ['/strokes', 'strokes/index']` et `'courses' => ['/courses', 'courses/index']`, et une mutation par contrôleur en commentaire. Preuves : les mutations du constat, une par contrôleur ; celles de `StrokesController` et de `CourseController` rougissent chacune sa ligne, les autres le voisin nommé.
- [x] 2.4 L54-4 et L59-1 : retirer « the home page responds » de `HomePageTest` ; `/login` devient la ligne `'login page' => ['/login', 200]` du jeu « responses without a session » de `SecurityHeadersTest`, et son test à part disparaît. Preuve : mutations des deux constats.
- [x] 2.5 X-tests-php-6, `tests/Unit/PasscodeTest.php` : ne garder que « the fingerprint does not contain the passcode » et récrire l'en-tête avec sa mutation, `Passcode::hmac()` qui rend la valeur. Preuve : les cinq mutations de `Passcode`.
- [x] 2.6 L57-2 et L57-3 : retirer de `PlayerActionsTest` « adding a player creates it without alias », « a player can be renamed to its own name in another case » et « removing an alias deletes it », avec la mutation d'en-tête qui parlait du deuxième ; retirer de `PlayersPageTest` « a player is renamed, its aliases kept ». Preuve : les quatre mutations, rouges dans `PlayersPageTest`.
- [x] 2.7 L50-1, L55-1, L55-2 et L55-5 : retirer le fichier `tests/Unit/Imports/ImportStatusTest.php`, « a transient error on the last attempt fails the import » (`ReadScorecardImportTest`), « without import nothing is to check » (`PendingImportsTest`) et « an import being read sent to the server comes back with the refusal » (`SaveImportedRoundTest`). Preuve : mutation de chaque constat.
- [x] 2.8 L55-4, L55-6 et L58-6, assertions contenues dans une voisine :
  - `RetryImportReadingTest`, les deux attentes sur `$before` ; `ImportPagesTest`, l'attente sur l'état posé par la fabrique ;
  - `ReadScorecardImportTest`, `draft['playedOn']` ; `SaveImportedRoundTest`, la liste vide de `/import` ;
  - `RoundPagesTest`, `$rounds[0]['id']`. Le test du premier round de tous (« Personne n'a d'index ») reste.

  Preuve : les deux mutations de L55-6, et ces cinq fichiers passent.
- [x] 2.9 L54-1 et L54-7 : retirer le paramètre `$savedAt` et le gel de l'horloge de `virtualMatchRound()` ; retirer le repli `?? -1` du code de sortie dans `ImageTagsTest` et `MakeSetupPasscodeTest`. Preuve : ces trois fichiers passent.
- [x] 2.10 `CHANGELOG.md`, `### Removed` (à créer s'il manque) : « Tests: the PHP tests of the access, the pages, the players and the imports that repeated a neighbour. » Preuve : la ligne est dans le diff.
- [x] 2.11 `make format`, puis `make check` au vert. Commiter sous `test: remove the duplicate tests of the pages and the imports`. Preuve : `git status` est vide.

## 3. Parcours, calculs, fabriques et table partagée

- [x] 3.1 L52-1 et L52-2 : retirer « the reference rating gives Gab 0,5, Manu and Sean 13,0 » de `RemoveCourseRatingTest` et « a pair without row has no id nor status and no lookup pending » de `CoursesPageTest`. Preuve : les trois mutations des constats.
- [x] 3.2 L52-3 (design D8), `RemoveCourseRatingTest` : les trois `count()` deviennent `expect(CourseRating::query()->pluck('rating_t')->all())->toBe([714])`. Preuve : sous la mutation du constat, le test sans session est vert avant et rouge après.
- [x] 3.3 L52-4 et L52-5 (design D8) : retirer le `count()` de `SaveCourseRatingTest` que `ratingRows()` contient ; dans `LookUpCourseRatingTest`, ne garder du test des délais que l'inégalité. Preuve : lecture à 90 s, rouge dans `LookUpCourseRatingTest`.
- [x] 3.4 L49-2, L49-3, L49-6, L50-2, L50-3 et L58-8. Preuve : mutation de chaque constat.
  - `ComputeIndexTest` : les jeux « three rounds », « six rounds » et « two rounds » de « the scenarios of the spec » ;
  - `AppBuildTest` : « the version is read from the configuration » ;
  - `SgtCourseMatcherTest` : « the retained course carries its SGT name, location and par » ;
  - `PerfProbeStatisticsTest` : « five trials give… » ; celui qui reste s'appelle « the trials are sorted, then give the median, the 90th percentile and the minimum of the spec » ;
  - `SgtCoursesPageTest` : « a row without difficulty is read » ;
  - `ScoresPlayerIndexTest` : « scores carry an index on player_id alone » ; celui qui reste s'appelle « the migration puts an index on player_id alone and rolls back ».
- [x] 3.5 L48-1, `ArchitectureTest` : retirer « the domain layer does not reach Simulator Golf Tour » et corriger le commentaire, qui nomme maintenant la règle sur `App\Integrations`. Preuve : la mutation rougit les deux règles restantes.
- [x] 3.6 L53-7 et L53-8 : retirer le `toHaveCount(5)` répété de `FontLoadingTest` ; `FaviconTest` ne garde que `isFallback`. Preuves : les deux fichiers passent ; mutation de la route `/favicon.ico`.
- [x] 3.7 L53-4 et X-tests-php-10 (design D5), `FactoryDiscoveryTest` : réduire le jeu des états de `CourseRatingFactory` à deux lignes ; retirer les deux tests de la proposition et des candidats, la partie `CourseRating` du test des fabriques d'historique, et la mutation d'en-tête qui en parlait. Le jeu réduit s'appelle « a rating left to a manual entry or failed keeps its reason, without rating », avec sa mutation en en-tête, et attend `[status, rating_t, slope, source, note]` :
  - `manual('Lecture IA impossible')` : `[Manual, null, null, null, 'Lecture IA impossible']`, seul usage de `manual()` ;
  - `failed()` : `[Failed, null, null, null, 'SGT injoignable']`.

  Preuves : `manual()` qui pose `Failed`, puis sans note, rouge dans le jeu réduit ; `manual()` puis `failed()` qui posent une rating, un slope et une source, rouges dans le jeu réduit ; pour chacun des autres états, les mutations du constat, celle de la rating comprise, rouges dans `tests/Feature/Courses`.
- [x] 3.8 L59-6, `DemoDatabaseSeederTest` : « the demonstration fills the home… » se réduit aux index des trois joueurs et s'appelle « the demonstration gives an index to its three players » ; sa mutation en commentaire disparaît. Preuve : les trois mutations du constat.
- [x] 3.9 L48-3, L48-4 et L50-4 (design D6), `tests/fixtures/round-checks.json` : retirer le cas « carte sans totaux lus » et les clés `readName`. Dans `RoundCardChecksTest`, la liste des noms devient `toHaveCount(20)`, sous le titre « the shared table has its 20 cases ». Retirer le nom du cas dans `resources/js/lib/round-checks.test.ts`. Le test de compte de `CourseHandicapTest` reste. Preuves : les deux mutations du constat ; un cas retiré de la table rougit les deux côtés ; `make test-frontend FILES=resources/js/lib/round-checks.test.ts` passe.
- [x] 3.10 `CHANGELOG.md`. Preuve : les deux lignes sont dans le diff.
  - `### Removed` : « Tests: the PHP tests of the courses, the computations and the factories that repeated a neighbour, and one case of the table shared with TypeScript. »
  - `### Fixed` : « Tests: a rating removed by a request without a session would now be seen; the test only counted the rows, which a removal keeps. »
- [x] 3.11 `make format`, puis `make check` au vert. Commiter sous `test: remove the duplicate tests of the courses and the factories`. Preuve : `git status` est vide.

## 4. Vérification

- [ ] 4.1 Relever la couverture d'arrivée comme en 1.1, dans `reports/coverage-after.xml`, et comparer les deux fichiers ligne par ligne. Preuve : aucune ligne de `app/` couverte avant ne manque après ; les nombres de tests sont dans le compte rendu (950 attendus si rien d'autre n'a changé). Effacer ensuite les deux fichiers.
- [ ] 4.2 Relire l'issue 95 et nommer, pour chacun des 66 constats et pour le point « À trancher », le retrait fait et la mutation vue rouge, ou la raison de garder. Preuve : la liste est dans le compte rendu.
- [ ] 4.3 `git diff --name-only origin/main...HEAD` ne montre que des fichiers sous `tests/` et `openspec/`, `resources/js/lib/round-checks.test.ts` et `CHANGELOG.md`. Pas de passe navigateur : aucune page ne change (design D9). Preuve : la liste des fichiers est dans le compte rendu.
- [ ] 4.4 `make openspec ARGS="validate --all --strict"` et `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the duplicate tests`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement après `make check` au vert. Il n'a pas de delta : aucune spec principale ne change.
- La pull request ferme l'issue GitHub 95. Les issues 96 et 97 peuvent suivre.
