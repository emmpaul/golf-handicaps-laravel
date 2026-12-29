# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

- Les numéros de ligne de l'issue 98 ont bougé : chercher le texte, pas la ligne.
- Un test visé se lance par `make test-frontend FILES=<chemin>`. Chaque mutation nommée s'écrit en commentaire au-dessus de son test, s'essaie, puis se retire.
- Les lignes de `CHANGELOG.md` vont sous `## [Unreleased]`, en anglais.

## 1. Verrou (BUG-6, design D4)

- [x] 1.1 RED : dans `.sandcastle/state.test.ts`, l'exécution 100 tient le verrou de `virtual-match` ; l'exécution 200 le prend pour `course-page` avec un `isAlive` qui libère d'abord celui de 100, puis rend `false`. Attendu : 200 l'obtient, un troisième lancement est refusé en nommant `course-page`, et le dossier ne contient que `lock.json`. Mutation : l'`ENOENT` du renommage relancé. Preuve : le test échoue sur « ENOENT … rename ».
- [x] 1.2 RED : même fichier, `vi.mock('node:fs')` qui garde le vrai module et rend seul `linkSync` remplaçable ; une fois, il lève une erreur de code `EPERM`. Attendu : `acquireLock` échoue avec le chemin de `lock.json`, « ne peut pas être posé » et `EPERM`, et le dossier reste vide. Mutation : `placeLock` qui rend `false` pour toute erreur. Preuve : le test échoue sur « ENOENT … rename ».
- [x] 1.3 GREEN : `.sandcastle/state.ts` selon design D4. Preuve : 1.1 et 1.2 passent, et les autres tests du fichier passent sans avoir changé.
- [x] 1.4 `CHANGELOG.md`, `### Fixed` : « Pipeline and factory: a lock released while another run takes it no longer stops that run with a raw `ENOENT`; a disk that refuses the lock gets a message that says so. » Preuve : la ligne est dans le diff.
- [x] 1.5 `make format`, puis `make check` au vert. Commiter sous `fix(pipeline): take a lock released in the meantime`. Preuve : `git status` est vide.

## 2. Vérification du navigateur (BUG-4, design D1 et D2)

- [ ] 2.1 RED : ajouter `browser-stop` à la liste de « make help lists every documented target » dans `tests/Feature/MakefileHelpTest.php`. Preuve : `make test-backend FILES=tests/Feature/MakefileHelpTest.php` échoue en nommant `browser-stop`.
- [ ] 2.2 GREEN : `Makefile` selon design D2, cible décrite « Ferme le navigateur de make browser, sans toucher à Vite » et ajoutée à `.PHONY`. Preuves : 2.1 passe ; `make browser-stop` sans navigateur lancé sort en 0.
- [ ] 2.3 Sortir la vérification de `host.ts` sans changer son effet : `.sandcastle/browser.ts` exporte `createBrowserProbe({ make, readPid })`, qui rend `{ isAvailable }` et lance encore `browser` puis `dev-stop`. `host.ts` branche `isBrowserAvailable` dessus. Preuve : `make test-frontend FILES=.sandcastle` passe.
- [ ] 2.4 RED : `.sandcastle/browser.test.ts`, avec un faux `make` qui note les cibles et un faux PID (design D5). Preuve : les quatre cas d'`isAvailable()` échouent parce que `dev-stop` est lancé, les deux de `closeLeftover()` parce que la fonction n'existe pas.
    - Chrome 100 ouvert à la création : disponible, cibles `['browser']`. Mutation : fermer sans comparer.
    - Rien à la création, `make browser` lance 200 : disponible, `['browser', 'browser-stop']`. Mutation : ne jamais fermer.
    - Rien à la création, une session laisse 300 : disponible, `['browser', 'browser-stop']`. Mutation : le PID de départ lu à chaque vérification.
    - Chrome absent : indisponible, `['browser']`. Mutation : rendre toujours vrai.
    - `closeLeftover()`, PID 100 à la création et à la fin : aucune cible. Mutation : fermer sans comparer.
    - `closeLeftover()`, rien à la création, 300 à la fin : `['browser-stop']`. Mutation : passer par `isAvailable()`, qui lance `browser`.
- [ ] 2.5 GREEN : `createBrowserProbe` selon design D1, avec dans `host.ts` un `make` en `ownGroup` pour la sonde. Preuves : 2.4 passe ; `git grep -n "dev-stop" .sandcastle` ne renvoie rien.
- [ ] 2.6 RED : dans `fake-world.ts`, `leftoverBrowser: false` et le port `closeLeftoverBrowser()`, qui le remet à `false`. Dans `pipeline.test.ts`, une session d'apply met `leftoverBrowser` à `true` ; attendu après la commande : `false`. Preuve : les quatre cas échouent, `leftoverBrowser` vaut encore `true`.
    - L'exécution réussit. Mutation : l'appel dans le `catch`.
    - La session s'arrête sur une question. Mutation : l'appel à la fin du `try`.
    - Ctrl+C pendant la session. Mutation : ne pas fermer quand `signal.aborted`.
    - La restauration des données échoue. Mutation : fermer seulement si `restoration` vaut `null`.
- [ ] 2.7 GREEN : `closeLeftoverBrowser()` dans le port `Host`, branché dans `host.ts` sur `closeLeftover`, et appelé dans le `finally` de `runPipeline` après `restoreData()` (design D1). Preuves : 2.6 passe ; `make test-frontend FILES=.sandcastle` passe.
- [ ] 2.8 `CHANGELOG.md`. `### Added` : « `make browser-stop`: closes the Chrome of `make browser` without stopping Vite; `make dev-stop` still does both. » `### Fixed` : « Pipeline: checking whether a browser is available no longer stops a running `make dev` nor closes a Chrome opened before the pipeline; a Chrome left open by a session is closed when the run ends. » Preuve : les deux lignes sont dans le diff.
- [ ] 2.9 `make format`, puis `make check` au vert. Commiter sous `fix(pipeline): leave vite and an open chrome alone when probing the browser`. Preuve : `git status` est vide.

## 3. Message de `drive` (BUG-1, design D3 et D5)

- [ ] 3.1 `vite.config.ts` : ajouter `.ai/skills/**/*.test.ts` à `test.include`. RED : `drive.test.ts`, à côté de `drive.ts`, lance `drive.ts snapshot` par `process.execPath` avec `CDP_PORT` réglé sur un port libre. Preuve : le premier cas échoue parce que la sortie dit « Aucun navigateur n'écoute ».
    - Un faux serveur donne une adresse WebSocket sur `/json/version` et répond 403 à la connexion : code 1, et la sortie d'erreur contient « refuse le pilotage », `make browser-stop` et `403 Forbidden`, sans « Aucun navigateur n'écoute ». Mutation : un seul message pour toute erreur.
    - Rien n'écoute : code 1, « Aucun navigateur n'écoute », sans `browser-stop`. Mutation : le message du refus dans tous les cas.
- [ ] 3.2 GREEN : `connect()` dans `drive.ts` selon design D3, pour `drive()` et `doctor()`. Preuve : 3.1 passe.
- [ ] 3.3 Vérifier `doctor` avec un faux serveur jetable sous `reports/`, effacé ensuite, qui répond sur `/json/version` et refuse le WebSocket, puis qui le laisse sans réponse. Preuve, à citer dans le compte rendu : dans les deux cas, `CDP_PORT=<port> node .ai/skills/verify-golf-handicaps/scripts/drive.ts doctor` sort en 1 et marque « navigateur » ✗ avec « refuse le pilotage » ; la cause du second est le délai de 5 s.
- [ ] 3.4 `SKILL.md` : la place est libre quand `drive doctor` marque « navigateur » ✗ avec « Aucun navigateur n'écoute ». Le reste du paragraphe ne change pas. Preuve : le diff du fichier ne montre que cette phrase.
- [ ] 3.5 `CHANGELOG.md`. `### Fixed` : « `verify-golf-handicaps` driver: a browser that answers but refuses to be driven gets its own message, with the cause and `make browser-stop`; `drive doctor` reports it too. » `### Changed` : « `make test-frontend` also runs the tests of `.ai/skills`. » Preuve : les deux lignes sont dans le diff.
- [ ] 3.6 `make format`, puis `make check` au vert. Commiter sous `fix: tell a browser that refuses to be driven from a missing one`. Preuve : `git status` est vide.

## 4. Ménage (design D6)

- [ ] 4.1 `.sandcastle/pipeline.test.ts` :
    - L45-1 : retirer cinq réinitialisations sans effet. Ce sont `world.failures = {}` dans `resume()` ; `world.failures = {}` dans le `beforeEach` de « reprise » ; le premier `world.handlers = {}` de « reprend une correction interrompue pendant qu'une tâche est ouverte » ; le second `world.handlers = {}` de « reprend la section interrompue après une révision du plan » ; `world.handlers = {}` de « relance la section dont la tâche était restée ouverte ».
    - L45-2 : retirer l'assertion sur `world.commits[1].message`.
    - L45-3 : écrire `const start = () => runPipeline({ change: 'virtual-match' }, world.ports);`.

    Preuve : `make test-frontend FILES=.sandcastle/pipeline.test.ts` passe avec le même nombre de tests qu'avant.
- [ ] 4.2 `.sandcastle/tasks-file.ts` : retirer `title` de `Section` et de `parseSections`, avec le groupe qui le capture (L47-2), et `id: ''` en typant le tableau `Omit<Task, 'id'>[]` (L47-3). `tasks-file.test.ts` compare les numéros à `['1', '2', '3']`. Preuve : `make test-frontend FILES=.sandcastle/tasks-file.test.ts` passe.
- [ ] 4.3 Retirer `IntakeReport` et `PullRequestReport` de `reports.ts` (L47-1), le mot `export` de `TASKS` et `SPEC` dans `fake-world.ts` (L44-2), l'annotation de retour de `readPlan` et l'import de `Plan` dans `host.ts` (L44-3). Preuves : `git grep -nE "IntakeReport|PullRequestReport" .sandcastle` ne renvoie rien ; `make lint` passe.
- [ ] 4.4 `drive.ts` : `const [first, second] = args;` et `const [command, ...args] = positionals;` (L01-13). Preuve : le script lancé sans argument affiche l'usage et sort en 2.
- [ ] 4.5 `CHANGELOG.md`, `### Removed` : « Pipeline and `verify-golf-handicaps` driver: unused types, exports, a field and default values, and test lines without effect. » Preuve : la ligne est dans le diff.
- [ ] 4.6 `make format`, puis `make check` au vert. Commiter sous `refactor(pipeline): remove what nothing uses`. Preuve : `git status` est vide.

## 5. Vérification

- [ ] 5.1 Passe navigateur avec le skill `verify-golf-handicaps`, jusqu'au nettoyage : `drive login`, `drive open /rounds`, puis toucher un lien de la barre d'onglets. Avant le nettoyage, relancer `drive doctor` et `drive snapshot`. Preuves : chaque commande sort en 0, la console est sans erreur, et la page ouverte est la même après `doctor`. Aucune page ne change : la carte du skill reste telle quelle.
- [ ] 5.2 Prouver BUG-4 sur le poste, une fois la place libre. Lancer `make dev` en tâche de fond, sauf s'il tourne déjà, et `make browser`. Lancer ensuite `node --input-type=module -e "import { createHost } from './.sandcastle/host.ts'; console.log(await createHost(process.cwd(), 'reports/pipeline', { rename() {}, release() {} }).isBrowserAvailable())"`. Preuves : `true` s'affiche, `/json/version` répond encore sur 9333 et `public/hot` existe. Puis `make browser-stop` : le port 9333 ne répond plus et `public/hot` existe toujours. Relancer la même commande sans Chrome ouvert : `true`, et le port ne répond plus après. Prouver ensuite la fermeture de fin d'exécution avec le même `createHost`, gardé dans `host` : sans Chrome ouvert, `await host.make('browser'); await host.closeLeftoverBrowser()` laisse le port muet ; avec un Chrome ouvert par `make browser` avant la commande, `await host.closeLeftoverBrowser()` seul le laisse répondre. Le fermer par `make browser-stop`. Arrêter Vite par `make dev-stop` seulement s'il a été lancé ici.
- [ ] 5.3 Relire chaque scénario des quatre deltas et nommer sa preuve dans le compte rendu, avec le sort des 3 bogues et des 12 constats de l'issue. `make openspec ARGS="validate --all --strict"` et `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the agent tooling`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement : les deltas rejoignent `ai-pipeline`, `browser-verification`, `local-development-environment` et `quality-gates`.
