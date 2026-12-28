# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

- Tests visés : `make test-backend FILES="…"` et `make test-frontend FILES="…"`. Jamais deux `make test-backend` à la fois : ils partagent la base `testing`.
- « Avant / après » : appliquer la mutation au code de production, constater que le test visé reste vert ; écrire le correctif, constater qu'il rougit sous la même mutation et passe sans elle. Une mutation s'essaie seule et se retire aussitôt. Les mutations exactes sont dans le tableau de `design.md`.
- La mutation nommée s'inscrit en anglais dans l'en-tête du fichier ou au-dessus du test, selon l'usage du fichier.
- Aucun fichier de production ne change dans les commits.

## 1. Preuves du backend

- [x] 1.1 BUG-58 (design D4), `tests/Feature/Handicaps/IndexComputationPageTest.php` : `assertDontSee('72')` remplace `assertDontSee('88')` et passe avant les deux noms. Preuve : avant / après avec `->setContent('gross 72')` sur la redirection de `RequirePasscode`.
- [x] 1.2 BUG-60 (design D3), `tests/Feature/Imports/DeleteImportTest.php`, « the photo is erased only once the deletion is committed » : transaction ouverte à la main, 0 import attendu avant l'annulation, plus de `catch`. Preuves : avant / après avec `handle()` qui rend la main tout de suite ; le test rougit aussi avec la photo effacée sans `DB::afterCommit`.
- [x] 1.3 BUG-64 (design D2), `tests/Feature/HomePageTest.php` : « of two rounds played the same day, the home page shows the one saved last », avec les cas « inserted last » et « inserted first », `latestRound.courseName` attendu à « PAYNES VALLEY » et le parcours d'index coupé, avec un commentaire qui dit pourquoi. `RoundListTest.php` ne change pas. Preuves : `HomePageTest` et `RoundListTest` restent verts avant le correctif sous `->latest('played_on')` dans `LatestRound` ; après, cette mutation rougit « inserted last », et `orderByDesc('played_on')->orderByDesc('id')` rougit « inserted first ».
- [x] 1.4 BUG-63 (design D8), `tests/Feature/Players/PlayerColorSlotTest.php`, « two players created at the same instant are ranked by id » : Ada (`00000000-0000-4000-8000-000000000002`) insérée avant Zoe (`…001`), `['Ada' => 1, 'Zoe' => 0]` toujours attendu. Retirer l'attente `strcmp`, la mise à jour de `created_at` et l'import `DB` devenus inutiles. Preuve : avant / après avec `, id` retiré de `Player::colorSlots()`.
- [x] 1.5 BUG-69 (design D5), `tests/fixtures/course-handicap.json` : ajouter `indexT` 100 à 714 / 144 / par 71, attendu 13. Passer de cinq à six cas dans `tests/Unit/Handicaps/CourseHandicapTest.php` et dans `resources/js/lib/strokes.test.ts`, titre du test compris. Preuve : avant / après avec l'arrondi vers le haut, dans `Whs::courseHandicap()` puis dans `courseHandicap()` de `resources/js/lib/strokes.ts` ; chacun donne 14 au lieu de 13.
- [x] 1.6 `CHANGELOG.md`, sous `## [Unreleased]`, `### Fixed` : « Tests: several tests that stayed green when the code they name was wrong now fail, among them the latest round of the home page when two rounds were played the same day. » Preuve : la ligne est dans le diff.
- [x] 1.7 `make format`, puis `make check` au vert. Commiter sous `test: make the backend tests prove what they announce`. Preuves : `git status` est vide ; `git show --stat` ne montre que des fichiers de `tests/`, `resources/js/lib/strokes.test.ts`, `CHANGELOG.md` et ce `tasks.md`.

## 2. Tests sans trace sur le poste

- [x] 2.1 BUG-62 (design D1), `tests/Feature/PerfProbeCommandTest.php` : le rapport s'écrit sous un dossier temporaire gardé dans une propriété du test. Le nettoyage part de cette propriété, avec `@unlink` puis `@rmdir` ; jamais de suppression récursive, jamais `base_path()` dans `afterEach`. Preuves : les tests du fichier passent ; `stat -c '%y' reports/perf` et `ls reports/perf` donnent la même chose avant et après ; aucun dossier du test ne reste dans le dossier temporaire du conteneur.
- [x] 2.2 BUG-65 (design D7), `tests/TestCase.php` : `loadConfigUnder()` remet `$_ENV` et `$_SERVER` tels qu'il les a trouvés. Preuves : un test jetable, non versionné, appelle `loadConfigUnder('golf', ['CTPG_ABSENT' => 'x'])` et attend la clé absente de `$_ENV`, de `$_SERVER` et de `getenv()` ; il échoue avant et passe après, puis disparaît. `InitialPlayersCommandTest`, `TrustedProxiesTest`, `SessionCookieTest` et `SecurityHeadersTest` passent.
- [x] 2.3 BUG-68, en-tête de `tests/Unit/AiUsage/AiPricingTest.php` : 32 400 au lieu de 42 000 (3 000 × 10 + 1 200 × 2). Preuve : prix d'entrée et de sortie inversés dans `AiPricing::cost()`, le cas « Sonnet 5.5 » échoue avec « 32400 is identical to 18000 » ; retirer la mutation.
- [x] 2.4 `CHANGELOG.md`, `### Fixed` : « Tests: `make test-backend` no longer overwrites then deletes a real report of `reports/perf/`, and a variable absent from the environment stays absent after a test. » Preuve : la ligne est dans le diff.
- [x] 2.5 `make format`, puis `make check` au vert. Commiter sous `test: leave the reports and the environment untouched`. Preuve : `git status` est vide.

## 3. Preuves du frontend

- [x] 3.1 BUG-39 (design D6), `resources/js/components/round-editor/round-editor.test.tsx`, « paints a score under par in `signal`, a score at par on `surface-1` » : rendu de `cardEditorState(REFERENCE_CARD)`, trou 7 inchangé, trou 3 au lieu du trou 2, avec un commentaire « Gab's 3 at hole 3, par 3: at par. ». Preuve : avant / après avec `strokes <= holePar` dans `scoreClass` de `score-grid.tsx`.
- [x] 3.2 BUG-53, `resources/js/tests/pages/strokes.test.tsx`, « draws the row of Gab at 52 px… » : `toHaveClass('text-meta', 'text-ink-2')` sur « Index 1,0 ». Preuve : avant / après avec chacune des deux mutations du span de l'index dans `strokes-planner.tsx`, `text-ink-2` retiré puis `text-meta` devenu `text-meta-12`.
- [x] 3.3 BUG-54, même fichier, « gives Gab at 0,6 no stroke and no grid in « Écart »… » : le texte de `strokes-count` dans le bloc de Gab vaut `'0'`. Preuve : avant / après avec `strokes[i] || ''` dans le span `strokes-count`.
- [x] 3.4 BUG-55, `resources/js/tests/service-worker.test.ts` : l'adresse du cas « a compiled asset » de `shouldStore` devient `/build/assets/app-Cx1`, sans point, avec un commentaire qui dit pourquoi. Les cas `/sw.js` et `/manifest.webmanifest` tiennent déjà la règle du point. Preuve : avant / après avec `path.startsWith('/build/')` retiré de `isPageRequest` dans `public/sw.js`.
- [x] 3.5 `CHANGELOG.md`, `### Fixed`, à la suite de la ligne de 1.6 : « Tests: the score at par of the round editor, the index and the large « 0 » of the strokes page, and the `/build/` rule of the service worker are now checked. » Preuve : la ligne est dans le diff.
- [x] 3.6 `make format`, puis `make check` au vert. Commiter sous `test(ui): make the page tests prove what they announce`. Preuves : `git status` est vide ; le commit ne contient aucun fichier de production.

## 4. Vérification

- [ ] 4.1 Relire « What Changes » de la proposition et nommer, pour chacun des douze constats, le test ou la commande qui le prouve et la mutation essayée. Preuve : la liste est dans le compte rendu.
- [ ] 4.2 `git diff --name-only origin/main...HEAD` ne montre que des fichiers sous `tests/` et `openspec/`, des fichiers `*.test.ts` ou `*.test.tsx`, et `CHANGELOG.md`. Pas de passe navigateur : aucune page ne change (design D9). Preuve : la liste des fichiers est dans le compte rendu.
- [ ] 4.3 `make openspec ARGS="validate --all --strict"` et `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the test proofs`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement après `make check` au vert. Il n'a pas de delta : aucune spec principale ne change.
- La pull request ferme l'issue GitHub 89. Les issues 93, 95, 96 et 97 peuvent suivre ; L30-2 de l'issue 97 est déjà fait (design D6).
