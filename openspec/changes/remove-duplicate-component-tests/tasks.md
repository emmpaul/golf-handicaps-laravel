# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

- Les chemins sont sous `resources/js/`. Tests visés : `make test-frontend FILES="…"`.
- « Mutation » : avant un retrait, appliquer au code la mutation du constat (tableau de `design.md`) et constater que le voisin gardé rougit. Une mutation s'essaie seule et se retire aussitôt. Si le voisin reste vert, garder le test et le dire dans le compte rendu (design D1).
- Les tests se cherchent par leur titre : les numéros de ligne de l'issue valent pour le commit 1e12665.
- Un import ou une constante devenus inutiles partent avec le code qui s'en servait. Un commentaire d'en-tête qui nomme un test ou un bouchon retiré est corrigé dans la même tâche.
- Aucun fichier de production ne change dans les commits. Avant chaque commit, `git status --short` ne montre que des fichiers `*.test.ts(x)`, des fichiers de `resources/js/tests/`, `CHANGELOG.md` et ce changement.

## 1. Une seule copie de chaque aide

- [x] 1.1 Lancer `make test-frontend` et noter le nombre de tests (1379 à la proposition). Preuve : le nombre est dans le compte rendu.
- [x] 1.2 L30-6 (design D4) : poser dans `tests/setup.ts` un `vi.mock('thinking-orbs', …)` dont `ThinkingOrb` rend `createElement('canvas', { 'data-testid': 'orb' })`, avec sa raison en commentaire. Retirer la copie et sa mention d'en-tête des dix fichiers qui l'ont : `form-status`, `delete-round`, `pending-photos`, `editor-save-bar`, `round-editor`, et les pages `courses`, `import-index`, `import-show`, `login`, `players`. `components/ui/pending.test.tsx` garde le sien. Preuve : `grep -rn "vi.mock('thinking-orbs'" resources/js` ne trouve que `setup.ts` et `pending.test.tsx`, et la suite passe.
- [x] 1.3 L27-2 et X-tests-ts-9 (design D5) : créer `tests/answers.ts` et `tests/photos.ts`, et les employer dans `lib/photo-queue.test.ts`, `lib/photo-sync.test.tsx` et `components/import/pending-photos.test.tsx` ; `lib/fetch-write.test.ts` prend `json`. Le commentaire sur l'ordre des clés suit les clés. Dans `pending-photos`, retirer aussi `visit` et `on` du faux `router` (L27-3). Preuve : les quatre fichiers passent, chacun lancé seul.
- [x] 1.4 X-tests-ts-10 (design D3) : créer `tests/offline.ts` et l'employer dans `lib/offline.test.tsx` et `components/offline-banner.test.tsx`, dont l'`afterEach` appelle la fonction rendue par `installBrowser()`. Le message d'un autre type passe par `workerMessage({ type: 'other' })`. Preuve : les deux mutations du constat.
- [x] 1.5 L36-7 et L35-3 (design D5) : créer `tests/css.ts` avec `declarations(block = '')`, déplacée de `tests/touch-styles.test.ts`. L'employer dans `touch-styles` (`utility()` comprise), `reveal` et `reduced-motion`, où `.get('x')` devient `['x']`. `palette.ts` et `theme-tokens.test.ts` ne changent pas. Preuve : les trois mutations du constat.
- [x] 1.6 L30-5 et X-tests-ts-5, bouchons `matchMedia` : retirer ceux de `round-editor.test.tsx` (avec `vi.unstubAllGlobals()`) et d'`editor-save-bar.test.tsx`, et les phrases d'en-tête qui les expliquent. Celui d'`import-index.test.tsx` reste. Preuve : les deux fichiers passent.
- [x] 1.7 Aides déjà là. Preuves : les fichiers passent avec le même nombre de tests ; mutations de L30-4, L34-10 et L35-1.
  - L34-10, `components/ui/pending.test.tsx` : `reduceMotion()` de `@/tests/frames` remplace `emulateReducedMotion(true)` ; la fonction locale et l'appel du `beforeEach` partent ;
  - L35-1, `tests/motion.test.tsx` : `swapPlayers` remplace le tableau recopié dans « fades the index of the former player… » ;
  - L26-2, `components/handicaps/scoring-stats.test.tsx` : `itemOf(text)` remplace `row` et `parBox` ;
  - L30-4, `round-editor.test.tsx` : `expectInOrder()` remplace les trois comparaisons de position (photo, repère, « Parcours » ; carte puis bloc des distances).
- [x] 1.8 Restes sans effet. Preuves : la suite passe avec le même nombre de tests ; mutations de L20-4 et L23-5.
  - L23-5 et L35-4 : rendre `prefetch.mock.calls` sans le recopier, dans `app-nav.test.tsx` et `tests/list-link-prefetch.ts` (appels du toucher seulement) ;
  - L20-4, `lib/service-worker.test.ts` : la fabrique de tête devient `() => ({ default: () => null })` ; le compteur reste dans le `vi.doMock` du test du morceau ;
  - L36-9 et L36-10, `tests/service-worker.test.ts` : `delete` devient une fonction simple, et `followed()` perd son paramètre `body` ;
  - L32-7, `components/scores/score-mark.test.tsx` : `inner()` rend `HTMLElement | null`, sans `!` ;
  - L35-5, L35-6, L30-8 et L36-8 : retirer le champ `media` de `frames.ts`, les commentaires d'une ligne qui redisent un nom (deux dans `poll.ts`, un dans `indexeddb.ts`, `scorecard-rows.ts` et au-dessus d'`openDistances`), la constante `MAXIMILIEN`, et `export` devant `ROOT` de `sources.ts`.
- [x] 1.9 `CHANGELOG.md`, sous `## [Unreleased]`, `### Changed` : « Tests: the waiting orb, the photos of the queue, the offline device and the reading of a stylesheet are each simulated or written once in `resources/js/tests`; what the tests check does not change. » Preuve : la ligne est dans le diff.
- [x] 1.10 `make format`, puis `make check` au vert, avec autant de tests qu'en 1.1. Commiter sous `test: share the helpers copied between the component tests`. Preuve : `git status` est vide.

## 2. Tests des composants

- [x] 2.1 L30-1, L30-3 et L36-11, `components/round-editor/round-editor.test.tsx`. Preuve : mutations de L30-1, L30-3 et L36-11.
  - supprimer « shows « Création du joueur… » beside the line while creating » ; sa mutation de l'en-tête nomme « keeps the wait then the refusal… » et « disables both « Créer »… » ;
  - retirer le compte de trois groupes de « adds a forgotten third line… » ;
  - « shows « Ce joueur existe déjà » beside the line, without losing a cell » perd la constante `line` et l'attente sur l'alerte, et devient « keeps the cells and « Nouveau joueur… » chosen when « Créer » is refused » ;
  - retirer le cas « interrupted by another visit » d'ici et du `it.each` de `useSingleWrite` (`lib/single-write.test.ts`) ; l'en-tête compte deux tests « keeps « Julien »… ». Les cas de `writeCallbacks` restent.
- [x] 2.2 L29-2, `components/round-editor/editor-save-bar.test.tsx` : déplacer l'attente sur le bouton « 3 problèmes à corriger » dans « lists the remaining messages… », puis supprimer « joins the remaining messages… ». Preuve : les deux mutations du constat.
- [x] 2.3 L28-2, L28-3 et L28-5, `components/round-editor/autosave.test.ts` : supprimer « tries again 5 s after a 503 » et « sends nothing on pagehide without a pending change » ; retirer `toHaveLength(1)` devant `methods(…)` dans le test des 401, 404 et 422. Les tests du jeton périmé restent. Preuve : les trois mutations des constats.
- [x] 2.4 L28-4, `components/round-editor/distances-block.test.tsx` : supprimer « opens by itself when a distance is invalid » ; l'en-tête nomme les tests par leur titre et non par leur rang. Preuve : mutation du constat.
- [x] 2.5 L24-4 et X-tests-ts-16 (design D1), `components/courses/list-state.test.ts` : retirer `'name'` du tableau de « stays by name under the sort… » et écrire « the two sorts » dans l'en-tête ; supprimer « follows the open course corrected from 144 to 100, to page 3 », dont la mutation nomme « stays on page 3 ». Preuve : les quatre mutations des constats.
- [x] 2.6 L23-3 et L23-4, `components/app-nav.test.tsx` : supprimer « keeps the accessible name of a tab whose label is closed » ; le `it.each` des liens « Coups » devient un seul test, sur `/rounds`. Preuves : mutation de L23-4 ; `aria-label` retiré du lien d'un onglet rougit « lists the four tabs… ».
- [x] 2.7 L26-1 et L25-1 : supprimer « draws the segments of the bar at the share of each class » de `scoring-stats.test.tsx` ; retirer la boucle sur `RULE_TEXTS` de « renders none of the seven rule lines » (`computation-help.test.tsx`), dont le reste ne bouge pas. Preuve : les deux mutations.
- [x] 2.8 L23-7, L17-2 et L32-6 : retirer `not.toHaveClass('text-xs')` d'`app-version.test.tsx`, l'attente sur `order` d'`app-layout.test.tsx` avec « without reordering it » dans le titre, et `queryByText(/Ignorer/)` de `virtual-match-suggestion.test.tsx`. Preuve : les trois mutations.
- [x] 2.9 L32-1, L32-2 et L32-5 (design D6). Preuve : les deux mutations, rouges sur le seul test corrigé.
  - `virtual-match-picks.test.tsx` : « removes Gab by his pill… » devient « removes Manu by his pill, and keeps Sean of the same round », rendu avec `[...picks, candidates[1]]` ; l'adresse attendue garde Gab puis Sean, et la mutation de l'en-tête parle de Sean ;
  - `score-mark.test.tsx` : le cas 9 devient `[6, '6, double bogey ou plus']`.
- [x] 2.10 `CHANGELOG.md`. Preuve : les deux lignes sont dans le diff.
  - `### Removed` : « Tests: the React tests of the components that repeated a neighbour. » ;
  - `### Fixed` : « Tests: removing one of two players of the same round from a virtual match, and the double bogey at two over par, are now checked. »
- [x] 2.11 `make format`, puis `make check` au vert, avec quinze tests de moins (1364 attendus). Commiter sous `test: remove the duplicate tests of the components`. Preuve : `git status` est vide.

## 3. Tests de `lib` et des feuilles de styles

- [x] 3.1 L18-4 (design D6), `lib/offline.test.tsx` : « is online, without copy, while the device has network » devient « is offline from the start when the application opens without network » : `browser('offline')` avant `install()`, puis `{ online: false, copies: {} }`. Nommer la mutation dans l'en-tête. Preuve : la mutation rougit ce test seul.
- [x] 3.2 L20-1, `lib/sections.test.ts` : ajouter `['/courses/rating', ['/courses']]` au premier tableau, puis supprimer le second ; sa mutation passe dans l'en-tête. Preuve : les deux mutations du constat.
- [x] 3.3 L20-2 et L19-5 : supprimer « keeps a text colour beside the styles of the index computation page » (`lib/utils.test.ts`, avec la fin de l'en-tête) et « flushes everything once after a successful DELETE » (`lib/prefetch.test.ts`). Preuve : les trois mutations.
- [x] 3.4 L19-7 (design D7), `lib/round-checks.test.ts` : « reads the cases of the shared table » devient « has the 20 cases of the shared table », avec `toHaveLength(20)` et sa raison en commentaire. Preuve : un cas retiré de `tests/fixtures/round-checks.json` rougit ce test et `RoundCardChecksTest`.
- [x] 3.5 L36-1, X-tests-ts-2, L36-2 et X-tests-ts-17 (design D2), `tests/theme-contrast.test.ts`. Preuve : les cinq mutations des constats ; `--color-bar` dans `:root` rougit la ligne `color-bar` seule.
  - supprimer « names exactly the three exceptions of decision Q4 » et « names exactly the four tokens kept out of the pairs », et leurs mutations de l'en-tête ; les deux listes restent ;
  - retirer `toBeLessThan(threshold)` des tests d'exception ;
  - le tableau hexadécimal ne garde que `color-rule-soft`, `color-bar`, `color-ink-3`, `background`, `destructive` et `ring`, avec la raison en commentaire ; l'en-tête ne dit plus « the hex test » pour `ink-soft`.
- [x] 3.6 L36-5, `tests/theme-tokens.test.ts` : supprimer « keeps no token of the scoreboard paper » et sa mutation. Preuve : le fichier passe, et `grep -rn 'color-paper' resources` ne trouve rien.
- [x] 3.7 `CHANGELOG.md`. Preuve : une seule ligne pour les retraits des sections 2 et 3.
  - `### Removed` : la ligne de 2.10 devient « Tests: the React tests of the components, of `lib` and of the stylesheets that repeated a neighbour or compared a constant with itself. » ;
  - `### Fixed` : la ligne de 2.10 devient « Tests: opening the application without network, removing one of two players of the same round from a virtual match, and the double bogey at two over par are now checked. »
- [x] 3.8 `make format`, puis `make check` au vert, avec vingt-trois tests de moins qu'en 2.11 (1341 attendus). Commiter sous `test: remove the duplicate tests of lib and the stylesheets`. Preuve : `git status` est vide.

## 4. Vérification

- [ ] 4.1 Comparer la couverture avant et après, hors du dépôt, avec l'enveloppe de la décision D5 de `openspec/changes/archive/2026-12-29-remove-duplicate-page-tests/design.md`. Preuve : aucune instruction, fonction ou branche couverte avant ne manque après ; les nombres sont dans le compte rendu, et `git status` est vide.
  - dans le conteneur, un répertoire neuf (`mktemp -d`) reçoit `@vitest/coverage-v8`, à la version installée de Vitest, et l'enveloppe ;
  - deux autres reçoivent `git archive` de `git merge-base origin/main HEAD` et de `HEAD`, des liens vers `node_modules` et `vendor`, `.env`, et les dossiers générés `actions`, `routes` et `wayfinder` de `resources/js` ;
  - dans chacun, une copie de `vite.config.ts` ajoute à `test` un `coverage` avec `enabled`, `provider: 'custom'`, `customProviderModule`, le rapport `json`, `include: ['resources/js/**/*.{ts,tsx}']` et, dans `exclude`, les tests, `resources/js/tests` et les dossiers générés ; lancer les deux en même temps, avec `LARAVEL_BYPASS_ENV_CHECK=1 node_modules/.bin/vp test run -c <copie>` ;
  - comparer les deux `coverage-final.json` par chemin relatif : les compteurs `s`, `f` et `b` supérieurs à zéro ; supprimer ensuite les trois répertoires.
- [ ] 4.2 Relire l'issue 97 et nommer, pour chacun des 54 constats et des deux points « À trancher », le retrait fait et la mutation vue rouge, ou la raison de garder. Preuve : la liste est dans le compte rendu.
- [ ] 4.3 `git diff --name-only origin/main...HEAD` ne montre que des tests et des aides sous `resources/js`, `CHANGELOG.md` et `openspec/`. Pas de passe navigateur : aucune page ne change (design D8). Preuve : la liste des fichiers est dans le compte rendu.
- [ ] 4.4 `make openspec ARGS="validate --all --strict"` et `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the duplicate component tests`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement après `make check` au vert. Il n'a pas de delta : aucune spec principale ne change.
- La pull request ferme l'issue GitHub 97.
