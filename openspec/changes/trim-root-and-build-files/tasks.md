# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

- Les numéros de ligne de l'issue ont bougé : chercher le texte, pas la ligne.
- Jamais deux `make test-backend` à la fois, `make check` compris : ils partagent la base `testing`.
- **Sondes** : `resources/js/lib/zz-probe.ts` et `resources/js/components/ui/zz-probe.ts`, jetables, effacées avant tout commit.

## 1. TypeScript

- [x] 1.1 RED (BUG-28) : lancer `vendor/bin/sail pnpm run types:check`. Preuve : échec TS2322 dans `resources/js/lib/photo-queue.ts`.
- [x] 1.2 GREEN : rendre `flush()` `async` dans `photo-queue.ts` (design D1), sans autre changement. Preuves : la commande de 1.1 sort en 0 ; `make test-frontend FILES="resources/js/lib/photo-queue.test.ts resources/js/lib/photo-sync.test.tsx"` passe.
- [x] 1.3 RED (BUG-70) : écrire dans la sonde de `lib` `export const probe = [cacheKey(new Request('/')), LIMITS];` et lancer `make lint`. Preuve : aucune erreur de type n'est signalée, alors que ces noms n'existent pas dans l'application.
- [x] 1.4 GREEN : remplacer `tsconfig.json` par celui de design D2. Preuves : `make lint` échoue sur la sonde avec « Cannot find name 'cacheKey' » et « Cannot find name 'LIMITS' » ; sonde effacée, `make lint` et `vendor/bin/sail pnpm run types:check` passent, `resources/js/tests/service-worker.test.ts` aussi.
- [x] 1.5 RED (primitives, design D1) : écrire dans la sonde de `components/ui` une fonction exportée `probe(): string` qui rend `1` et `export const key = cacheKey(new Request('/'));`, puis lancer `make lint` et `vendor/bin/sail pnpm run types:check`. Preuve : `make lint` passe, alors que `types:check` signale TS2322 et TS2304 dans la sonde.
- [x] 1.6 GREEN : retirer `'resources/js/components/ui/*'` de `lint.ignorePatterns` dans `vite.config.ts`, et le garder dans `fmt.ignorePatterns`. ADR 0006, « Conséquences » : « Les primitives sont exclues du formatage et de jscpd, mais pas du lint, du contrôle des types ni du test de `theme-sources`. » Preuves : `make lint` échoue sur la sonde en nommant le fichier et la ligne des deux erreurs ; sonde effacée, `make lint` passe et compte 21 fichiers de plus au lint, sans qu'une primitive ait changé.
- [x] 1.7 `package.json` : retirer les scripts `build:ssr`, `check`, `check:fix` et `types:check`. Preuves : il reste `build`, `dev` et `prepare` ; `git grep -nE "types:check|build:ssr|check:fix" -- ':!openspec' ':!CHANGELOG.md'` ne renvoie rien.
- [x] 1.8 `CHANGELOG.md`. `### Fixed` : « Types: a module that uses a function of the service worker without importing it now fails `make lint` instead of the browser. » `### Changed` : « `make lint` also checks the lint rules and the types of the primitives in `resources/js/components/ui`. » `### Removed` : « `package.json`: the scripts `build:ssr`, `check`, `check:fix` and `types:check`; `make lint` is the only type check. » Preuve : les trois lignes sont dans le diff.
- [x] 1.9 `make format`, puis `make check` au vert. Commiter sous `fix: keep the service worker names out of the type check`. Preuve : `git status` est vide.

## 2. Dépendances

- [x] 2.1 Lancer `vendor/bin/sail composer remove --dev laravel/pail pestphp/pest-plugin-drift`, sans `--no-scripts` (design D3). Retirer ensuite de `composer.json` `keywords`, `extra`, `minimum-stability`, `preferred-install`, `php-http/discovery`, le script `dev`, `post-root-package-install`, `post-create-project-cmd` et la ligne `vendor:publish --tag=laravel-assets`. Finir par `vendor/bin/sail composer update --lock`. Preuves : `vendor/bin/sail composer validate --strict` passe ; `git diff composer.lock` ne montre que le diff de design D3 ; `vendor/bin/sail artisan about` répond.
- [x] 2.2 `package.json` : retirer `concurrently`, `date-fns` et tout le bloc `optionalDependencies`, puis lancer `vendor/bin/sail pnpm install --no-frozen-lockfile`. Preuve : `git diff pnpm-lock.yaml` ne montre que des lignes retirées.
- [x] 2.3 Supprimer `.npmrc` et l'ôter du `COPY` du `Dockerfile`. Preuve : dans un clone temporaire hors du dépôt, où les fichiers modifiés sont copiés et qui est monté dans l'image `sail-8.5/app`, `pnpm install --frozen-lockfile` et `composer install` sortent en 0, et `.git/hooks/commit-msg` est créé.
- [x] 2.4 `.gitignore` : retirer `/storage/pail`. ADR 0004, « Conséquences » : une date `AAAA-MM-JJ` se lit par `isoToLocalDate` de `resources/js/lib/format.ts`, au lieu de `parse` de `date-fns` ; le reste de la phrase ne change pas. Preuve : `git grep -nE "date-fns|storage/pail" -- ':!openspec' ':!pnpm-lock.yaml'` ne renvoie rien.
- [x] 2.5 `CHANGELOG.md`, `### Removed` : « Dependencies nothing uses: `concurrently`, `date-fns` as a direct dependency, `@laravel/multiplex`, three platform binaries, `laravel/pail` and `pestphp/pest-plugin-drift`, with the `composer dev` script. » et « `.npmrc`, whose only setting PNPM ignored. » Preuve : les deux lignes sont dans le diff.
- [x] 2.6 `make format`, `make build`, puis `make check` au vert. Commiter sous `build(deps): remove the packages nothing uses`. Preuve : `git status` est vide.

## 3. Outils et fichiers du gabarit

- [x] 3.1 RED puis GREEN (BUG-2) : `git archive --worktree-attributes HEAD | tar -t | grep -E '^CHANGELOG\.md$'` ne renvoie rien. Retirer de `.gitattributes` les deux lignes `export-ignore` et la ligne vide qui les précède. Preuve : la même commande affiche `CHANGELOG.md`.
- [x] 3.2 `vite.config.ts` : `wayfinder()` sans option ; retirer `.agents`, `.cursor` et `.junie` de `server.watch.ignored`, `bootstrap/ssr/**` et `tailwind.config.js` de `lint.ignorePatterns`, `semi`, `singleAttributePerLine` et `htmlWhitespaceSensitivity` de `fmt`. `Makefile` : retirer `--with-form` dans le même commit (design D5). Preuves : après `make lint` puis après `make build`, `grep -rl "Form = " resources/js/actions resources/js/routes` ne renvoie rien ; `make format` ne modifie aucun autre fichier.
- [x] 3.3 `.jscpd.json` : retirer les motifs `vendor`, `node_modules`, `public` et `bootstrap/ssr`, puis `reporters` et `absolute`. Preuve : `make duplicates` analyse le même nombre de fichiers avant et après, sans doublon.
- [x] 3.4 Supprimer `pint.json` et `public/.htaccess`. `.gitignore` : retirer `/bootstrap/ssr`, `/storage/*.key`, `Homestead.json`, `Homestead.yaml`, `npm-debug.log` et `yarn-error.log`, et garder `/public/storage`. Preuves : `make lint` passe sans reformater de PHP ; `git status` ne montre aucun fichier non suivi.
- [x] 3.5 `Makefile` : retirer les affectations vides `CHROME ?=`, `GIT_COMMIT ?=`, `REF ?=`, `SHA ?=` et `URL ?=`. Preuves : `ImageTagsTest`, `MakefileHelpTest` et `PerfProbeCommandTest` passent ; `make perf-probe` sans `URL` affiche « URL manquante » et échoue.
- [x] 3.6 `artisan` et `public/index.php` : retirer les cinq commentaires `// …` du squelette, garder les `/** @var */`. Preuve : le diff ne montre que ces cinq lignes.
- [x] 3.7 `CHANGELOG.md`. `### Fixed` : « Source archives of a release: `CHANGELOG.md` is included, so the test suite passes from the archive. » `### Removed` : « Template leftovers: `public/.htaccess`, `pint.json`, the unused `.form()` variants of Wayfinder, and tool settings without effect or equal to the defaults. » Preuve : les deux lignes sont dans le diff.
- [x] 3.8 `make format`, puis `make check` au vert. Commiter sous `chore: remove the template leftovers of the tool files`. Preuve : `git status` est vide.

## 4. Service worker

- [x] 4.1 `public/sw.js` (design D6) : `const limit = LIMITS[cacheName];`, et l'écouteur `activate` réduit à `event.waitUntil(self.clients.claim());`. Preuves : `make test-frontend FILES=resources/js/tests/service-worker.test.ts` passe ; `git grep -n "trimCache(" public/sw.js` ne montre que des appels avec `ASSETS` ou `PAGES`.
- [x] 4.2 ADR 0016, « Conséquences » : ajouter que renommer un cache demande d'effacer l'ancien à l'activation, dans le même changement et avec son test. `CHANGELOG.md`, `### Removed` : « Service worker: the deletion of caches under other names, which no version ever created. » Preuve : les deux textes sont dans le diff.
- [x] 4.3 `make format`, puis `make check` au vert. Commiter sous `refactor: drop the service worker cleanup of caches that never existed`. Preuve : `git status` est vide.

## 5. Image, stack et CI

- [ ] 5.1 `Dockerfile` : étape `vendor` selon design D4, sur une ligne ; le commentaire de l'étape `assets` dit que l'étape `vendor` n'a pas d'autoloader ; l'en-tête dit `migrate : php artisan migrate --force && … (docker-compose.yml)`. `compose.yaml` : retirer `IGNITION_LOCAL_SITES_PATH`. `docker-compose.yml` : retirer `DB_PORT` de `x-app`, garder `PGPORT` de `backup`. Preuves : `make image` et `make image-smoke` passent, `/up` et `/login` répondent 200.
- [ ] 5.2 `.github/workflows/ci.yml` (design D7) : retirer `CI: true`, la sortie `fallback` (la variable du shell reste), les sept `name:` de job, `needs.changes.outputs.code == 'true'` du job `publish` seul, et `DB_CONNECTION`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD` de `test-backend`. Compléter le commentaire de `publish` : sans code, les jobs requis sont sautés, donc la publication aussi. `zizmor.yml` : retirer le `name:` du job. Preuves : `gh api repos/{owner}/{repo}/branches/main/protection --jq '.required_status_checks.contexts'` ne nomme que des identifiants de job de `ci.yml` ; `docker run --rm -v "$PWD:/src:ro" ghcr.io/zizmorcore/zizmor:1.31.1 --offline /src/.github` ne signale rien.
- [ ] 5.3 `.ai/guidelines/deployments/core.blade.php` : finir par « See `docs/deployment.md`. », puis lancer `vendor/bin/sail artisan boost:update`. Preuves : `git diff AGENTS.md` ne montre que cette phrase ; `AgentGuidelinesTest` passe.
- [ ] 5.4 `CHANGELOG.md`. `### Changed` : « Agent guidelines: the deployment section points to `docs/deployment.md`. » `### Removed` : « Docker and CI: the autoloader built in the `vendor` stage and never read, variables equal to the defaults, the Ignition variable, job names equal to their identifiers and a publication condition that never decided. » Preuve : les deux lignes sont dans le diff.
- [ ] 5.5 `make format`, puis `make check` au vert. Commiter sous `ci: drop the settings the platform already gives`. Preuve : `git status` est vide.

## 6. Vérification

- [ ] 6.1 `make image`, puis `make image-smoke` sur le dernier état. Vérifier dans l'image, par `docker run --rm --env-file docker/smoke.env --entrypoint php golf-handicaps-laravel:local artisan config:show database.connections.pgsql.port`, que le port vaut `5432`. Preuve : services sains, `/up` et `/login` en 200, port affiché.
- [ ] 6.2 Passe navigateur avec le skill `verify-golf-handicaps`, sur les assets compilés (`make build`, sans `public/hot`) : `/login`, l'accueil, `/rounds`, `/import`. Lire l'état du service worker dans la page. Preuves : pages en 200, console sans erreur ; `navigator.serviceWorker.controller` n'est pas nul ; `caches.keys()` rend `assets`, `offline` et `pages` ; après la déconnexion, `pages` est vide ou absent. Aucune page ne change : la carte du skill reste telle quelle.
- [ ] 6.3 Relire « What Changes » et nommer la preuve de chaque ligne dans le compte rendu, identifiants des 40 constats compris. `make openspec ARGS="validate --all --strict"` et `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the root and build trim`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement : les deltas de `quality-gates` et d'`app-version` rejoignent les specs principales.
- Après la fusion, lancer `make setup` sur chaque poste déjà installé pour aligner les paquets.
