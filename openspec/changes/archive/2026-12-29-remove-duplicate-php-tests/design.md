# Design : retirer les tests PHP en double

## Context

Voir `proposal.md` pour le besoin. Le changement entier a été essayé dans une copie du dépôt, retirée depuis :

| Mesure | Avant | Après, à l'essai |
| ------ | ----- | ----- |
| Tests, assertions | 997, 3757 | 948, 3614 |
| Instructions de `app/` couvertes | 2255 sur 2281 | 2255 sur 2281, aucune ligne perdue |
| Lignes sous `tests/` | | 262 ajoutées, 773 retirées |

La relecture a ensuite gardé deux cas de plus que l'essai : la ligne `/courses` d'`AccessTest` (D3) et l'état `failed()` (D5). L'apply doit donc arriver à 950 tests, avec quelques assertions et lignes de plus que l'essai.

Chaque fichier modifié passe aussi seul, sans ses voisins. jscpd ne trouve aucun clone et Pint n'a rien à redire.

La couverture ne suffit pas comme preuve : une ligne reste couverte même si plus rien ne vérifie son résultat. La preuve d'un retrait est la mutation. Celles des tableaux ont été appliquées à la suite réduite, sauf celles des sections sans joueur autres que `/strokes` (X-tests-php-3) et des états qui posent une rating (X-tests-php-10) : la relecture les a jouées sur la suite entière, en écartant les tests qui partent.

### Accès et adresses

`P` désigne la condition `Passcode::opened($request)` de `RequirePasscode::handle()`.

| Constat | Mutation | Test gardé qui rougit |
| ------- | -------- | --------------------- |
| L57-1 | `/handicaps/calcul` avec `->withoutMiddleware(RequirePasscode::class)` | `ProtectedRoutesTest`, `IndexComputationPageTest` |
| X-tests-php-1 | <code>P &#124;&#124; $request->is('/')</code>, puis `'handicaps'`, puis `'strokes'` | `AccessTest` |
| X-tests-php-1 | la redirection porte le corps de la page | `IndexComputationPageTest`, `AccessTest` (écritures) |
| L57-5 | <code>P &#124;&#124; $request->is('players')</code> | `AccessTest`, par sa nouvelle ligne `/players` |
| L58-7 | <code>P &#124;&#124; $request->is('rounds')</code> ; `is('rounds/0*1')` | `ServerTimingTest` ; `AccessTest` |
| X-tests-php-2, L53-1 | routes `/handicaps/{any}` et `/strokes/{any}` ajoutées | `AccessTest` |
| X-tests-php-3, L51-1 | `StrokesController` lit `$standings->get()[0]['id']` | `AccessTest`, ligne `strokes` gardée |
| X-tests-php-3 | `CourseController::index()` : `if ($courses === []) { Player::query()->firstOrFail(); }` | `AccessTest`, ligne `courses` gardée, **seule à rougir** (design D3) |
| X-tests-php-3 | `index()` répond 404 sans joueur dans `RoundController` ; `PlayerController` ; `ImportController` ; `HandicapController` | `PendingImportsShareTest` ; `PendingImportsShareTest` ; `ImportPagesTest` ; `HandicapsPageTest` |
| X-tests-php-6 | `Passcode::matches()` par `strcasecmp` ; vide accepté ; toujours faux | `LoginTest` |
| X-tests-php-6 | `Passcode::fingerprint()` constante | `AccessTest`, `LoginTest` |
| X-tests-php-6 | `Passcode::hmac()` rend la valeur en clair | `PasscodeTest`, test gardé |
| L54-4, L49-3 | `AppBuild::version()` rend `''` | `HomePageTest`, `VersionRouteTest` |
| L59-1 | `AddSecurityHeaders` saute `/login` | `SecurityHeadersTest`, ligne « login page » |
| X-tests-php-13 | `AddSecurityHeaders` après `EnsurePasscodeConfigured` | `MissingPasscodeTest` |

### Joueurs, parcours, imports et rounds

| Constat | Mutation | Test gardé qui rougit |
| ------- | -------- | --------------------- |
| L57-2 | `RenamePlayer` compte le joueur lui-même ; `AddPlayer` crée un alias ; `RemoveAlias` ne supprime rien | `PlayersPageTest` |
| L57-3 | `RenamePlayer` efface les alias | `PlayersPageTest`, « Joueur renommé » |
| L52-1 | `SaveCourseRating` ne recalcule plus les statistiques | `SaveCourseRatingTest`, `RemoveCourseRatingTest` |
| L52-2 | `CourseOverview` : `status` vaut `'pending'` sans ligne ; `id` vaut `''` | `CoursesPageTest` |
| L52-3 | `RequirePasscode` exécute l'écriture, puis redirige | `RemoveCourseRatingTest`, **vert avec l'ancien `count()`** |
| L52-5 | `SgtScorecardReader::TIMEOUT_SECONDS` à 90 | `LookUpCourseRatingTest` |
| L50-1 | libellé « En attente » changé dans `ImportStatus` | `ImportPagesTest` |
| L55-1 | `ReadScorecardImport::failed()` vide | `ReadScorecardImportTest`, « through the queue… » |
| L55-2 | `PendingImports::count()` rend un de trop | `PendingImportsShareTest` |
| L55-5 | `SaveImportedRound` ne lève plus `ImportBeingRead` | `SaveImportedRoundTest`, « an import queued or… » |
| L55-6 | `playedOn` figé dans `ReadScorecardImport` ; `DeleteRound` garde l'import | `ReadScorecardImportTest` ; `SaveImportedRoundTest` |
| L58-8 | la migration indexe `round_id` | `ScoresPlayerIndexTest` |
| X-tests-php-14 | `->afterCommit()` retiré de `QueueCourseRatingLookup`, `CreateImport`, `RetryImportReading` ; photo effacée sans `DB::afterCommit` dans `DeleteRound` | le test de chaque Action |
| L54-2, L58-2 | une requête de plus dans `VirtualMatch`, `VirtualMatchSuggestion`, `RoundList` | `VirtualMatchTest`, `VirtualMatchSuggestionTest`, `RoundPagesTest` |

### Calculs, outils, fabriques et démonstration

| Constat | Mutation | Test gardé qui rougit |
| ------- | -------- | --------------------- |
| L48-1 | `SgtClient` appelé dans `AddPlayer` | les deux règles voisines d'`ArchitectureTest` |
| L49-2 | lignes 2, 3 et 6 de la table WHS changées dans `Whs` | `ComputeIndexTest`, « the WHS table… » |
| L49-6 | `SgtCourseMatcher` retient un parcours sans nom ni lieu | `LookUpCourseRatingTest` |
| L49-8 | `Whs::MAX_OVER_PAR` à 3 | `AdjustedScoreTest` |
| L50-2 | `PerfProbeStatistics` sans tri ; p90 à 80 ; médiane à 70 | `PerfProbeStatisticsTest`, test gardé |
| L50-3 | `SgtCoursesPage` exige la difficulté | `SgtCoursesPageTest`, les 14 parcours |
| L53-5 | `Whs::WINDOW` à 30 | `HandicapsPageTest` |
| L53-8 | une route `/favicon.ico` | `FaviconTest` |
| L48-3 | des totaux absents deviennent un problème | `RoundCardChecksTest` |
| L48-4 | `RoundCardShape` perd `readName` | `ImportCorrectionTest` |
| L53-4, X-tests-php-10 | chaque état de `CourseRatingFactory` changé : statut, note, tees lus, candidats, lieu | les tests de `Feature/Courses`, **sauf `manual()`** (design D5) |
| L53-4, X-tests-php-10 | l'état pose une rating, un slope et une source (714, 144, `'sgt'`) : `pending()` ; `proposed()` ; `chooseCourse()` ; `chooseTee()` ; `notFound()` | `LookUpCourseRatingTest` ; `CoursesPageTest` ; `RelaunchCourseRatingTest` ; `ConfirmCourseRatingTest` ; `ConfirmCourseRatingTest` |
| L53-4, X-tests-php-10 | la même, sur `manual()` puis `failed()` | **aucun voisin** : le petit test gardé de `FactoryDiscoveryTest` (design D5) |
| L59-6 | `DemoImportsSeeder` retiré | `DemoImportsSeederTest` |
| L59-6 | dernier round de la démonstration déplacé ; `CALA NOVA` renommé | les autres tests de `DemoDatabaseSeederTest` |

## Goals / Non-Goals

**Goals :**

- Un comportement se prouve à un seul endroit, le plus proche de l'usage.
- Une aide de test a une seule copie, dans `tests/Pest.php`, et chaque fichier passe seul avec `make test-backend FILES=…`.

**Non-Goals :**

- Réduire la durée de la suite : 16 s avant comme après.
- Écrire une fabrique générale de cartes ou de lectures pour les tests.

## Decisions

### D1. La mutation décide, pas la ressemblance

Un test part seulement si un voisin gardé rougit sous la mutation qu'il attrape, comme l'issue le demande. L'apply rejoue les mutations des tableaux : les tests ont pu bouger depuis l'essai. Si un voisin reste vert, le test reste et le compte rendu le dit.

### D2. Sans session : seuls les doublons stricts partent (X-tests-php-1)

L'audit proposait de retirer les seize tests « without a session ». Sa contre-vérification montre que `ProtectedRoutesTest` et `AccessTest` ne voient pas tout : une exception par adresse dans `RequirePasscode`, comme `is('rounds/*/photo')`, ne rougit que le test de cette adresse. La règle de l'issue tranche donc :

- partent le second test de `ProtectedRoutesTest`, ceux de `HomePageTest`, `HandicapsPageTest` et `StrokesPageTest`, et les lignes `list` et `round` de `RoundPagesTest` ;
- le test de `/players` part aussi, mais `/players` entre dans le jeu d'`AccessTest`, sinon plus rien ne demanderait cette adresse sans session ;
- tous les autres restent, dont `new`, `edit` et `photo` de `RoundPagesTest`.

`IndexComputationPageTest` garde ses attentes sur les noms et le score. Les scénarios « Sans session » de `/`, `/handicaps` et `/strokes` exigent aussi une réponse sans donnée du groupe. `RequirePasscode` construit la même redirection pour toutes les adresses : `IndexComputationPageTest`, pour les noms et le score, et `RoundComparePageTest`, pour les noms et le parcours, prouvent donc cette moitié pour toutes, et `AccessTest` prouve la redirection de chacune. Une fuite propre à une seule de ces adresses n'est plus attrapée, ce qui est accepté.

### D3. `/strokes` et `/courses` sans joueur gardent leur test (X-tests-php-3)

Le composant de chaque section est déjà vérifié par le test de sa page. Le test « each section answers 200 » a deux lignes utiles : les seules qui ouvrent `/strokes` et `/courses` sur une base sans joueur, état réel d'une installation sans `INITIAL_PLAYERS`. Il devient « the Coups and Parcours pages are served, even without any player », pour les scénarios « Page Coups toujours servie » et « Section qui a sa page » d'`app-shell`.

`CoursesPageTest` ne remplace pas la ligne `courses` : son `beforeEach` crée Gab et Manu, même pour « without round the page lists no course ». Un `firstOrFail()` sans condition dans `CourseController` y rougit bien, mais seulement parce que sa requête fausse le compte du test des requêtes. La même exigence posée quand aucun parcours n'est connu ne rougit que la ligne `courses` : c'est la mutation à rejouer.

Les quatre autres lignes partent : `/rounds`, `/players`, `/import` et `/handicaps` sont ouvertes sans joueur par un test gardé (tableau « Accès et adresses »).

### D4. Des fonctions dans `tests/Pest.php`

Les aides y vivent déjà, et Pest charge ce fichier même quand un seul test est lancé. Les noms existants sont gardés. Une aide est nouvelle :

- `jobRanBeforeRollback(Closure $action): bool` ouvre la transaction à la main, joue l'action, annule, et dit si un job est parti. Aucune exception n'est avalée, comme dans `DeleteImportTest` depuis l'issue 89. `RoundActionsTest` n'a pas de job à observer : il écrit la même suite en trois lignes, sans l'aide.

Trois signatures ou contenus changent :

- `referenceCardOn()` gagne `$courseName = 'BETHPAGE BLACK'` et `$tees = 'Red'` en fin de liste. Les 56 appels actuels ne changent pas de sens. `pendingLookupOn()`, `saveReferenceRound()` et `FindDuplicateRoundTest` partent de `referenceCardData()`, avec d'autres coups : ils n'y passent pas ;
- `ratingPairs()` trie par parcours puis par tees, et remplace `queuedRatingRows()` ;
- `TestCase::loadConfigUnder()` devient un appel à `underEnvironment()`, qui sait en plus retirer une variable. Une variable absente redevient absente, acquis de l'issue 89.

`CreateRound` reste appelé tel quel dans `RoundActionsTest` et `QueueCourseRatingLookupTest`, où il est l'Action testée.

Écarté : une aide commune `ratingColumns()` pour tous les lecteurs de `course_ratings`. Chaque appel répéterait jusqu'à sept noms de colonnes, pour un gain à peu près nul.

### D5. Les états `manual()` et `failed()` de la fabrique gardent un test

L53-4 veut garder le jeu des états et X-tests-php-10 le retirer. Les mutations tranchent : les tests de `Feature/Courses` rougissent pour chaque état, sauf deux.

- `manual()` : rien d'autre ne l'exerce.
- `failed()` : `CoursesPageTest` et `CourseRatingLookupRoutesTest` lisent son statut et sa note, jamais sa rating. S'il en posait une, les CHECK de `course_ratings` l'accepteraient, car ils n'en exigent une que pour « Confirmé » et n'en interdisent pas ailleurs.

Le jeu se réduit donc à ces deux lignes, sous le titre « a rating left to a manual entry or failed keeps its reason, without rating ». Chacune attend le statut, la rating, le slope, la source et la note. Avec les voisins des autres états, le scénario « Rating dans chaque état » de `development-seed-data` reste prouvé.

### D6. Un compte garde les tables partagées (L50-4, L49-7)

`->with(roundCheckCases())` passe sans bruit si la table perd des cas. Il faut donc une garde, mais un compte suffit : `toHaveCount(20)` remplace la liste des noms, L48-3 ayant retiré un cas. Le test de compte de `CourseHandicapTest` a le même rôle et reste, contre l'avis de L49-7.

`round-checks.test.ts` garde sa liste de noms, moins le cas retiré : les tests du frontend relèvent des issues 96 et 97.

### D7. Le littéral des tees reste en triplets (L52-8)

`bethpageTeesRead()` disparaît, mais son `array_map` passe tel quel dans l'assertion. Écrits avec leurs clés, les cinq tees recopieraient `CourseRatingFactory`, un clone que `make duplicates` refuserait.

### D8. Des attentes que le code peut faire échouer (L52-3, L52-5)

`count() === 1` ne prouve plus rien depuis que le retrait d'un rating garde la ligne. Les trois attentes deviennent `pluck('rating_t')->all()` égal à `[714]`. Pour les délais, seule l'inégalité `2 × SgtClient + SgtScorecardReader < job` reste : c'est le seul endroit qui lie les trois valeurs, déjà vérifiées une à une ailleurs.

### D9. Pas d'ADR ni de passe navigateur

Aucune décision d'architecture. Aucune page, aucun style, aucun texte ne change : il n'y a rien à voir à l'écran, ni dans la carte du skill `verify-golf-handicaps`.

## Risks / Trade-offs

- [Un retrait enlève la seule preuve d'une règle] → mutation rejouée avant chaque retrait (D1), et couverture par ligne comparée avant et après.
- [`tests/Pest.php` grossit d'environ 130 lignes] → ce sont des aides déplacées, chacune avec au moins deux fichiers appelants.
- [Une aide partagée fausse casse beaucoup de tests d'un coup] → elle échoue bruyamment, et chaque fichier est aussi lancé seul.
- [Une mutation oubliée dans le code] → elle s'essaie seule, se retire aussitôt, et chaque section finit par `git status` sur `app/`, `config/`, `database/`, `routes/` et `bootstrap/`.
