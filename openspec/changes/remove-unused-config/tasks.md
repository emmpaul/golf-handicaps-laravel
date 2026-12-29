# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

- Jamais deux `make test-backend` à la fois, `make check` compris : ils partagent la base `testing`.
- **Relevé de configuration** (sections 1 à 3) : avant d'éditer, écrire `vendor/bin/sail artisan config:show <nom>` pour chaque fichier de la section dans un dossier de `mktemp -d`, puis refaire après et comparer par `diff`. Les seuls écarts permis sont ceux du premier tableau de design D2. Ces relevés contiennent des secrets : ne citer que les noms de clés, effacer le dossier en fin de section.
- Retirer un bloc avec sa bannière de commentaire et sa ligne vide. Ne pas modifier le `.env` du poste.

## 1. Rendu serveur coupé

- [x] 1.1 RED (design D1) : créer `tests/Feature/ServerRenderingTest.php`. Un fichier temporaire contenant `http://localhost:5173` est passé à `Vite::useHotFile()`, `GET /login` attend 200, puis le fichier est effacé dans un `finally`. L'en-tête nomme la mutation, en anglais : `ssr.enabled` remis à `true` dans `config/inertia.php`. Preuve : le test échoue avec 500 et `StrayRequestException` sur `/__inertia_ssr`.
- [x] 1.2 GREEN : réduire `config/inertia.php` au contenu de design D1. Preuves : le test passe ; le relevé d'`inertia` ne montre que les trois écarts `inertia.*` du tableau.
- [x] 1.3 `ARCHITECTURE.md`, section Frontend : préciser que « sans rendu serveur » est fixé par `ssr.enabled` à `false` dans `config/inertia.php`. `CHANGELOG.md`, `### Fixed` : « Development: pages no longer call a server renderer that does not exist while `make dev` runs, which also made most page tests of `make test-backend` answer 500. » Preuve : les deux lignes sont dans le diff.
- [x] 1.4 `make format`, puis `make check` au vert. Commiter sous `fix: turn off the server rendering the application does not have`. Preuve : `git status` est vide.

## 2. Fichiers de configuration supprimés

- [x] 2.1 Relever `ai`, `auth`, `logging`, `mail` et `services`, puis supprimer `config/ai.php`, `config/auth.php`, `config/logging.php`, `config/mail.php` et `config/services.php`. Preuve : les seuls écarts sont `auth.defaults.passwords`, `logging.channels.slack.username`, `services.postmark.*` et, si `MAIL_FROM_NAME` manque, `mail.from.name`.
- [x] 2.2 Remplacer la mention `(config/ai.php)` par la configuration du paquet `laravel/ai` dans `app/Integrations/Ai/ScorecardPhotoReader.php` et `app/Domain/Imports/AiReading.php`. Retirer `resources/views/mail/*` de `vite.config.ts`. Preuve : `git grep -nE "config/(ai|auth|logging|mail|services)\.php|views/mail" -- ':!openspec'` ne renvoie rien, sauf la ligne d'ADR écrite en 2.3.
- [x] 2.3 ADR 0005, « Décision » : ajouter une puce datée du jour. `config/` ne garde que ce que le projet choisit ; un fichier égal au défaut du cadriciel ou d'un paquet est supprimé, et Laravel fournit le reste. Nommer les deux exceptions et leur raison (design D3 et D4) et le contrôle par `config:show` avant et après. `CHANGELOG.md`, `### Removed` : « Configuration: the `ai`, `auth`, `logging`, `mail` and `services` files, equal to the defaults of Laravel and its packages for every setting in use. » Preuve : les deux textes sont dans le diff.
- [x] 2.4 `make format`, puis `make check` au vert. Commiter sous `refactor: remove the config files equal to the defaults`. Preuve : `git status` est vide.

## 3. Fichiers de configuration réduits

- [ ] 3.1 Relever `database`, `cache`, `queue` et `filesystems`, puis les réduire aux clés listées dans la proposition. Garder le commentaire de `mask_bindings_in_exception_messages` et celui du disque `photos`. `local.serve` reste à `true`. Retirer de `database.php` les imports `Str` et `Mysql`. Preuves : les écarts sont ceux du tableau ; les clés dites identiques en design D2 le sont ; `QueryExceptionLogTest`, `RoundPhotoTest`, `ProtectedRoutesTest` et `WorkerHeartbeatTest` passent.
- [ ] 3.2 Retirer `config/database.php` de la liste `ignore` de `.jscpd.json`. Preuve : `make duplicates` ne trouve aucun doublon.
- [ ] 3.3 Relever `session` et `octane`. Retirer `files` et `store` de `config/session.php` (design D4). Retirer de `config/octane.php` `tables`, `cache`, `roadrunner`, les écouteurs commentés `FlushUploadedFiles`, `DisconnectFromDatabases` et `CollectGarbage`, et leurs trois imports (design D3). Preuves : aucun écart sur les deux relevés ; `SessionCookieTest`, `SessionLifetimeTest`, `SessionStorageTest` et `WorkerRequestIsolationTest` passent.
- [ ] 3.4 `CHANGELOG.md`, `### Removed` : « Configuration: the settings of MySQL, MariaDB, SQL Server, SQLite, Redis, Memcached, DynamoDB, SQS, Beanstalkd, S3, Swoole and RoadRunner, which the application never uses. » Preuve : la ligne est dans le diff.
- [ ] 3.5 `make format`, puis `make check` au vert. Commiter sous `refactor: keep only the config of the drivers in use`. Preuve : `git status` est vide.

## 4. Variables d'environnement

- [ ] 4.1 `.env.example` : retirer `APP_MAINTENANCE_DRIVER`, `# APP_MAINTENANCE_STORE`, `# PHP_CLI_SERVER_WORKERS`, `BCRYPT_ROUNDS`, `LOG_STACK`, `LOG_DEPRECATIONS_CHANNEL`, `SESSION_ENCRYPT`, `SESSION_PATH`, `SESSION_DOMAIN`, `BROADCAST_CONNECTION`, `FILESYSTEM_DISK`, `# CACHE_PREFIX` et toutes les lignes `MEMCACHED_*`, `REDIS_*`, `MAIL_*` et `AWS_*`. Commenter `SESSION_LIFETIME=129600` sous son explication. Garder `LOG_CHANNEL`, `LOG_LEVEL`, `SESSION_DRIVER`, `QUEUE_CONNECTION` et `CACHE_STORE`. Preuves : `git diff .env.example` ne montre que ces lignes ; aucune n'est dans `docker-compose.yml`, `Dockerfile` ni `docs/deployment.md`.
- [ ] 4.2 `phpunit.xml` : retirer `APP_MAINTENANCE_DRIVER`, `BCRYPT_ROUNDS`, `BROADCAST_CONNECTION`, `MAIL_MAILER` et `SESSION_LIFETIME`. Preuve : le diff ne montre que ces cinq lignes.
- [ ] 4.3 Prouver que les tests voient les défauts (design D5). Copier `.env.example` en `.env.testing`, y mettre l'`APP_KEY` de `docker/smoke.env`, et lancer `make test-backend` : tout est vert. Mettre ensuite dans `config/session.php` les défauts 120 puis `false`, un à la fois, et lancer `SessionLifetimeTest` et `SessionStorageTest`. Preuves : « each request starts the 90 days again » rougit à 120, « the session row after login reads nothing in clear » rougit à `false`. Retirer les mutations et effacer `.env.testing` ; `git status` ne montre plus ni l'un ni l'autre.
- [ ] 4.4 `CHANGELOG.md`. `### Removed` : « `.env.example`: the variables of services the application does not have and those that repeat a default. » `### Fixed` : « Tests: the session lifetime and encryption are tested with the defaults production uses; in an existing `.env`, remove `SESSION_LIFETIME` and `SESSION_ENCRYPT` to get the same. » Preuve : les deux lignes sont dans le diff.
- [ ] 4.5 `make format`, puis `make check` au vert. Commiter sous `chore: drop the environment variables nothing uses`. Preuve : `git status` est vide.

## 5. Vérification

- [ ] 5.1 `make image`, puis `make image-smoke`. Preuve : `/up` et `/login` répondent 200, et les services sont sains.
- [ ] 5.2 Configuration de l'image : `docker run --rm --env-file docker/smoke.env --entrypoint php golf-handicaps-laravel:local artisan config:show <clé>`. Preuves : `logging.default` vaut `stderr`, `octane.server` `frankenphp`, `session.lifetime` 129600, `session.encrypt` et `session.secure` `true`, `queue.connections.database.retry_after` 450, `inertia.ssr.enabled` `false`.
- [ ] 5.3 Passe navigateur avec le skill `verify-golf-handicaps`, `make dev` lancé : ouvrir `/login`, entrer le code, ouvrir l'accueil, `/rounds` et la photo d'un round. Pendant que `make dev` tourne, lancer `make test-backend`. Preuves : pages en 200, console sans erreur ; seuls les cinq tests de `FontLoadingTest` échouent (design D1), et aucun message ne cite `/__inertia_ssr`. Finir par `make dev-stop` si l'apply a lancé `make dev`. Aucune page ne change : la carte du skill reste telle quelle.
- [ ] 5.4 Relire « What Changes » et nommer la preuve de chaque ligne dans le compte rendu. `make openspec ARGS="validate --all --strict"` et `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the config removal`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement : le delta de `local-development-environment` rejoint la spec principale.
- Sur un poste déjà installé, le mainteneur peut retirer de son `.env` les lignes retirées de `.env.example` ; rien ne casse s'il les garde.
