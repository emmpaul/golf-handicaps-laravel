# Tasks

Chaque section finit par `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Aucun fichier de production ne change dans les commits.

## 1. ADR 0005 et design archivé

- [x] 1.1 `docs/adr/0005-ecarts-au-squelette.md`, « Décision » : ajouter la puce de design D1 après celle de `config/`. Preuves : la puce est dans le diff ; `ls pint.json public/.htaccess .npmrc` ne trouve aucun fichier ; `grep -nE "create-project|post-root-package" composer.json` ne renvoie rien ; `grep -n "OCTANE_SERVER" Dockerfile` et `grep -nE "SESSION_DRIVER|QUEUE_CONNECTION|CACHE_STORE|DB_CONNECTION" docker-compose.yml` montrent les cinq réglages ; `grep -n "'sqlite'" vendor/laravel/framework/config/database.php` montre le défaut de `DB_CONNECTION`.
- [x] 1.2 `openspec/changes/archive/2026-12-29-trim-root-and-build-files/design.md`, D8 : remplacer « Aucune décision d'architecture n'est prise. » par la phrase de design D2. Preuve : `git diff` ne montre qu'une ligne changée dans l'archive, et « Trois ADR changent d'une phrase » y est toujours.
- [x] 1.3 `make check` au vert. Commiter sous `docs(adr): extend the config rule to the root, build, stack and ci`. Preuve : `git status` est vide.

## 2. Preuve du service worker et vérification

- [ ] 2.1 Passe navigateur avec le skill `verify-golf-handicaps`, sur les assets compilés (`make build`, sans `public/hot`). Seules `/offline.html` et `/login` s'ouvrent, sans session ni écriture : sauter `make data-save`, `make demo` et `make data-restore`. Un script `playwright-core` jetable, `reports/settle-root-and-build-trim/claim.ts`, suit la puce de design D3 et attend l'état 5 s au plus. Le lancer trois fois, chaque fois en partant sans service worker ni cache : code actuel, puis mutation (`event.waitUntil(self.clients.claim())` retiré de l'écouteur `activate` de `public/sw.js`), puis code rétabli. Preuves : au départ, zéro enregistrement et zéro cache ; `controller` non nul et `active` sur `/sw.js` au premier et au troisième passage ; `controller` nul et `active` sur `/sw.js` au deuxième ; console sans erreur ; `git diff -- public/sw.js` vide à la fin ; navigateur arrêté par `make dev-stop`.
- [ ] 2.2 `.ai/skills/verify-golf-handicaps/features/access.md`, « Gotchas » : ajouter la puce de design D3 après celle qui commence par « Échec connu : le mode hors ligne ». `CHANGELOG.md`, `## [Unreleased]`, `### Changed`, après les autres lignes `verify-golf-handicaps` : « `verify-golf-handicaps` map: a check that the service worker takes over the first page opened, from a browser without service worker nor cache. » Preuves : chaque état de la puce a été vu en 2.1 ; les deux textes sont dans le diff ; `make test-backend FILES=tests/Feature/VerificationMapTest.php` passe.
- [ ] 2.3 Relire les trois scénarios du delta d'`app-version` et nommer leur preuve dans le compte rendu. Pour l'archive : `git archive HEAD | tar -t | grep '^CHANGELOG.md$'` affiche le fichier, `git archive v0.5.0 | tar -t | grep '^CHANGELOG.md$'` ne renvoie rien, et `make test-backend FILES=tests/Feature/VersionFileTest.php` passe. Preuve : ces sorties sont dans le compte rendu.
- [ ] 2.4 `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs: map the service worker takeover check for the browser pass`. Preuves : `git status` est vide ; `git diff --name-only $(git merge-base origin/main HEAD)` ne montre que l'ADR 0005, le design archivé, `access.md`, `CHANGELOG.md` et ce changement.

## Workflow follow-up

- Archiver le changement : le delta remplace l'exigence « Journal des changements » de la spec `app-version`.
- La pull request ferme l'issue #113.
