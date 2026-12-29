# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

- Les chemins sans dossier sont sous `resources/js/tests/pages/`. Tests visés : `make test-frontend FILES="…"`.
- « Mutation » : avant un retrait, appliquer au code la mutation du constat (tableau de `design.md`) et constater que le voisin gardé rougit. Une mutation s'essaie seule et se retire aussitôt. Si le voisin reste vert, garder le test et le dire dans le compte rendu (design D1).
- Les tests se cherchent par leur titre : les numéros de ligne de l'issue valent pour le commit 1e12665.
- Un import ou une constante devenus inutiles partent avec le code qui s'en servait. Un commentaire d'en-tête qui nomme un test retiré ou renommé est corrigé dans la même tâche.
- Aucun fichier de production ne change dans les commits. Avant chaque commit, `git status --short` ne montre que des fichiers `*.test.ts(x)`, des fichiers de `resources/js/tests/`, `CHANGELOG.md` et ce changement.

## 1. Une seule copie de chaque aide

- [ ] 1.1 Lancer `make test-frontend` et noter le nombre de tests (1384 à la proposition). Preuve : le nombre est dans le compte rendu.
- [ ] 1.2 L42-2 (design D6) : créer `resources/js/tests/top-row.ts` avec `topRow()`, et l'employer dans `rounds-compare`, `rounds-editor-pages` (`backLink` devient `within(topRow()).getByRole('link')`), `rounds-index`, `rounds-show`, `import-show`, `strokes`, `courses` et `resources/js/layouts/app-layout.test.tsx`. Preuves : ces fichiers passent ; `grep -rn 'data-slot="page-top-row"' resources/js --include='*.test.tsx'` ne trouve plus que `page-top-row.test.tsx`.
- [ ] 1.3 X-tests-ts-11 : déplacer `waits()` et son commentaire dans `resources/js/tests/reserved-status.ts` ; l'importer dans `players.test.tsx` et `components/round-editor/round-editor.test.tsx`. Preuve : les deux fichiers passent.
- [ ] 1.4 X-tests-ts-12, parcours : ajouter `REFERENCE_COURSE` à `resources/js/tests/reference-round.ts` ; l'employer dans `rounds-editor-pages.test.tsx` et à la place de `BETHPAGE` dans `components/round-editor/form-state.test.ts`. Le parcours « Bethpage Black » de `round-editor.test.tsx` et les identifiants de `players.test.tsx` restent. Preuve : les deux fichiers passent.
- [ ] 1.5 X-tests-ts-12, lignes de règle (design D6) : créer `resources/js/tests/rule-texts.ts` avec `RULE_TEXTS`, sept littéraux ; l'employer dans `handicaps-computation.test.tsx` et `components/handicaps/computation-help.test.tsx`. Preuve : un mot changé dans `RULE_LINES` rougit les deux fichiers.
- [ ] 1.6 X-tests-ts-8 : ajouter `Head: () => null` à `inertiaAtNewRound()` (`resources/js/tests/page-address.ts`), avec la raison dans son commentaire, et l'appeler dans `rounds-editor-pages.test.tsx`. Preuve : ce fichier, `editor-save-bar.test.tsx` et `round-editor.test.tsx` passent.
- [ ] 1.7 `CHANGELOG.md`, sous `## [Unreleased]`, `### Changed` : « Tests: the helpers and reference data copied between the React test files have one copy in `resources/js/tests`; what the tests check does not change. » Preuve : la ligne est dans le diff.
- [ ] 1.8 `make format`, puis `make check` au vert, avec autant de tests qu'en 1.1. Commiter sous `test: share the helpers copied between the react test files`. Preuve : `git status` est vide.

## 2. Page Parcours

Tout se passe dans `courses.test.tsx`.

- [ ] 2.1 L37-10 : passer par `page()` ou `show()` les rendus `<CoursesIndex … lookupPending={…} />` écrits sur plusieurs lignes : couleurs des statuts, slope 144 gardé, les trois noms longs, « offers « Relancer la recherche »… », `clickWhileSending()` et le test du poll. Preuve : le fichier passe avec le même nombre de tests.
- [ ] 2.2 L37-7 et L37-8 : supprimer `send160()` au profit de `sendSlope(BETHPAGE, '160')` ; remonter `sendSlope()`, `expectRefused160()` et `bars()` au niveau du module et les appeler partout où leur corps est recopié ; écrire `expectInOrder(confirmButton, rating(BETHPAGE))` et `as VisitOptions`. Preuves : le fichier passe ; mutation de L37-8.
- [ ] 2.3 L37-9 : supprimer le `beforeEach` de « Courses page, page of the open row ». Preuve : ce bloc passe seul, avec `make test-frontend FILES='resources/js/tests/pages/courses.test.tsx -t "page of the open row"'`.
- [ ] 2.4 L37-1 : supprimer « shows « Enregistrement de la rating… » on the sent row, its button disabled » et « shows « Retrait de la rating… » and disables both buttons… ». Dans l'en-tête, la mutation « Enregistrer » pendant le retrait nomme désormais le cas « a removal » de « lets $other open and fill during $write… ». Preuve : les quatre mutations du constat.
- [ ] 2.5 L37-2 : dans le test « Confirmer », garder l'adresse, `preserveScroll` et `toggle(BETHPAGE)` actif ; dans celui de la relance, garder l'adresse. Les titres deviennent « posts « Confirmer » on its Wayfinder action, the row still free to close » et « posts « Relancer la recherche » on its Wayfinder action ». Preuve : les trois mutations du constat.
- [ ] 2.6 L37-3 : supprimer « keeps a field being typed when a reload keeps 71,4 / 144 » ; l'en-tête nomme le test de « 71 ». Preuve : les deux mutations du constat.
- [ ] 2.7 L37-4 et L37-5 : retirer l'ouverture de la ligne et les champs lus des deux premiers tests, avec la fin de leur titre (« then the prefilled fields », « then empty fields ») ; retirer l'attente sur « Course rating et slope par parcours ». Preuve : les deux mutations de L37-4.
- [ ] 2.8 L37-6 : le message sans parcours passe à `toBeInTheDocument()` et « Par 72 » à `toHaveLength(2)`. Les comparaisons de `textContent` du nom et du lieu SGT restent. Preuve : mutation du constat.
- [ ] 2.9 `CHANGELOG.md`, `### Removed` : « Tests: the React tests of the Courses page that repeated a neighbour. » Preuve : la ligne est dans le diff.
- [ ] 2.10 `make format`, puis `make check` au vert, avec trois tests de moins (1381 attendus). Commiter sous `test: remove the duplicate tests of the courses page`. Preuve : `git status` est vide.

## 3. Les autres pages

- [ ] 3.1 L40-6, L40-7 et L40-8, `import-index.test.tsx` : écrire `renderWithToasts(imports = [])` près de `choosePhoto()` et l'employer dans les sept tests qui rendent `<Toaster />` ; appeler `choosePhoto()` dans le test du refus du serveur ; monter `failedToo` avec les autres imports, à la place d'`other`. Preuve : le fichier passe avec le même nombre de tests.
- [ ] 3.2 L40-2, L40-3 et L40-10, `import-index.test.tsx` : retirer du test de relance les deux attentes `aria-disabled` sur les liens, et garder celles sur les boutons ; retirer l'attente sur « Format de photo non lisible… » du test de l'appareil photo fermé ; retirer `coarse = true` du test du `401`. Preuve : les quatre mutations des constats.
- [ ] 3.3 L41-1, L41-3, L41-4, L41-5 et L41-10, `import-show.test.tsx` (design D4). Preuves : le fichier passe ; mutations de L41-1 et L41-10.
  - `expectInOrder(title, photo)` remplace la comparaison écrite à la main ;
  - retirer le bouchon `matchMedia`, le `window.history.replaceState` et le paramètre `playerIds` de `readCard()` ; `vi.unstubAllGlobals()` et le bouchon de l'orbe restent ;
  - dans l'en-tête, retirer « jsdom has no matchMedia nor ResizeObserver », et la mutation du repère en `text-ink-2` nomme « shows the mark… ».
- [ ] 3.4 L42-3, L42-4 et L41-10 : retirer de `rounds-editor-pages.test.tsx` les bouchons `matchMedia` et `thinking-orbs`, `vi.unstubAllGlobals()` et leurs mentions dans l'en-tête ; retirer de `rounds-show.test.tsx` le bouchon `thinking-orbs` et sa mention. Preuve : les deux fichiers passent, et passent encore quand `ThinkingOrb` est simulé par une fonction qui lève.
- [ ] 3.5 L42-5 et L42-7 (design D7), `rounds-index.test.tsx` : retirer « keeps the order received from the server » et le commentaire de `lines()`. Preuve : mutation de la liste inversée.
- [ ] 3.6 L38-1 et X-tests-ts-3 (design D2) : ajouter `['/handicaps/calcul?joueur=0190a6b2', ['Handicaps']]` au premier `it.each` d'« AppNav current section » (`components/app-nav.test.tsx`), avec sa mutation en commentaire ; retirer ensuite le bloc « Index computation page, tab bar » de `handicaps-computation.test.tsx`, avec `let url`, l'`afterEach`, l'import d'`AppNav` et la mention de la barre dans l'en-tête, et écrire l'adresse en littéral. Preuve : mutation du constat, rouge sur la nouvelle ligne seule.
- [ ] 3.7 L38-2, L38-3 et L38-9 (design D3), `handicaps-computation.test.tsx` : employer `PlayerStanding` de `@/pages/home` à la place de `Player` ; retirer l'attente sur `index-label` du test de Sean sans round ; ne garder au-dessus de « Six rounds » que la mutation du tri, et écrire celle de l'index (« 61,0 ») au-dessus de « Plafond ». Preuve : mutations du tri, de l'index et de L38-9.
- [ ] 3.8 L39-1, L39-2 et L39-3 (design D8), `handicaps.test.tsx` : retirer « takes the trend from the indexes, not from the differentials », et l'en-tête nomme le test de Manu ; retirer `not.toContain('hcp de jeu')` ; retirer l'attente « Aucun joueur. » du test du lien « Coups à donner » sans joueur. Preuve : les trois mutations.
- [ ] 3.9 L43-2, L43-5, L43-7 et L43-8, `strokes.test.tsx` : retirer les deux attentes sur le texte « −1 » ; « pas encore d'index » passe à `toBeInTheDocument()` ; écrire `[{ ...courses[0], ratingT: null, slope: null }]` aux deux endroits et `[players[1], players[3]]` ; retirer le commentaire de `result()` et « (MODIFIED by visual-redesign) ». Le message sans parcours garde sa comparaison exacte. Preuve : mutations de L43-2 et L43-5.
- [ ] 3.10 L41-6 et L41-7 (design D8), `players.test.tsx` : « Aucun alias » passe à `toBeInTheDocument()` ; retirer l'attente `min-h-8` du test des 44 px et `getAllByRole('alert')` du test du refus. La croix cherchée dans sa pastille et le texte « Ajouter l’alias » restent. Preuve : les trois mutations.
- [ ] 3.11 L39-5, `home.test.tsx` : une fonction `partTexts(root)` porte le corps commun de `boardLines()` et `latestLines()`, et `latestBlock()` remplace la recherche récrite dans le test des filets. L41-8, `login.test.tsx` : retirer `golf.querySelector('svg')`. Preuves : les deux fichiers passent ; mutation de L41-8.
- [ ] 3.12 `CHANGELOG.md`, `### Removed` : compléter la ligne de 2.9, qui devient « Tests: the React tests of the pages that repeated a neighbour, and the stubs and setup without effect. » Preuve : une seule ligne pour ces retraits.
- [ ] 3.13 `make format`, puis `make check` au vert, avec deux tests de moins qu'en 2.10 (1379 attendus : trois retirés, un ajouté). Commiter sous `test: remove the duplicate tests of the other pages`. Preuve : `git status` est vide.

## 4. Vérification

- [ ] 4.1 Comparer la couverture avant et après, hors du dépôt (design D5). Preuve : aucune instruction, fonction ou branche couverte avant ne manque après ; les nombres sont dans le compte rendu, et `git status` est vide.
  - dans le conteneur, un répertoire neuf (`mktemp -d`) reçoit `@vitest/coverage-v8`, à la version installée de Vitest, et l'enveloppe de `design.md` ;
  - deux autres reçoivent `git archive` de `git merge-base origin/main HEAD` et de `HEAD`, des liens vers `node_modules` et `vendor`, `.env`, et les dossiers générés `actions`, `routes` et `wayfinder` de `resources/js` ;
  - dans chacun, une copie de `vite.config.ts` ajoute à `test` un `coverage` avec `enabled`, `provider: 'custom'`, `customProviderModule`, le rapport `json`, `include: ['resources/js/**/*.{ts,tsx}']` et, dans `exclude`, les tests et les dossiers générés ; puis `LARAVEL_BYPASS_ENV_CHECK=1 node_modules/.bin/vp test run -c <copie>` ;
  - comparer les deux `coverage-final.json` par chemin relatif : les compteurs `s`, `f` et `b` supérieurs à zéro.
- [ ] 4.2 Relire l'issue 96 et nommer, pour chacun des 45 constats, le retrait fait et la mutation vue rouge, ou la raison de garder. Preuve : la liste est dans le compte rendu.
- [ ] 4.3 `git diff --name-only origin/main...HEAD` ne montre que des tests et des aides sous `resources/js`, `CHANGELOG.md` et `openspec/`. Pas de passe navigateur : aucune page ne change (design D9). Preuve : la liste des fichiers est dans le compte rendu.
- [ ] 4.4 `make openspec ARGS="validate --all --strict"` et `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the duplicate page tests`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement après `make check` au vert. Il n'a pas de delta : aucune spec principale ne change.
- La pull request ferme l'issue GitHub 96. L'issue 97 peut suivre et réutilise les aides de la section 1.
