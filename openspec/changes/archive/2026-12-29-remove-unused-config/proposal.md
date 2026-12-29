# Proposition : retirer les réglages du squelette que rien n'utilise

## Why

`config/` garde des fichiers entiers copiés du squelette Laravel ou d'un paquet : courriel, services tiers, Redis, MySQL, S3, Swoole. L'application n'utilise que PostgreSQL et FrankenPHP et n'envoie aucun courriel : on ne voit plus quels réglages sont de vrais choix du projet.

Un de ces réglages est un bogue (BUG-20). `inertia.ssr.enabled` vaut `true` dans une application sans rendu serveur. Pendant `make dev`, chaque page HTML déclenche un appel voué à l'échec, et les tests qui ouvrent une page répondent 500 : 149 tests sur 1007 échouent.

Les 25 constats de l'audit du 25 décembre 2026 ont été revérifiés sur le commit 81533b6, et le retrait complet essayé puis annulé : `make lint`, `make analyse`, `make duplicates` et `make test-backend` étaient verts.

## What Changes

- **Correctif** : le rendu côté serveur est coupé. `config/inertia.php` se réduit à `ssr.enabled = false` (BUG-20, L12-2).
- **Cinq fichiers supprimés**, car le cadriciel ou le paquet fournit déjà les mêmes valeurs utiles : `config/ai.php`, `auth.php`, `logging.php`, `mail.php` et `services.php` (L12-1, L12-3, L12-6, L12-10, L13-1, X-config-et-build-2 et 4).
- **Six fichiers réduits** (L12-4, L12-5, L12-7 à L12-9, L13-2, L13-3, X-code-mort-php-13, X-config-et-build-7 à 10) :
  - `database.php` : `default`, la connexion `pgsql` et `migrations` ;
  - `cache.php` : `default`, les magasins `array` et `database`, `prefix`, `serializable_classes` ;
  - `queue.php` : `default`, les connexions `sync` et `database`, `failed`, `heartbeat_path` ;
  - `filesystems.php` : `default`, les disques `local` et `photos` ;
  - `session.php` : tout sauf `files` et `store` ;
  - `octane.php` : tout sauf `tables`, `cache`, `roadrunner` et les trois écouteurs commentés avec leurs imports.
- **`.env.example`** : les variables des services absents et celles qui répètent un défaut partent ; `SESSION_LIFETIME` reste en commentaire, avec son unité (L01-4, L01-5, X-config-et-build-12 et 13).
- **`phpunit.xml`** : `APP_MAINTENANCE_DRIVER`, `BCRYPT_ROUNDS`, `BROADCAST_CONNECTION`, `MAIL_MAILER` et `SESSION_LIFETIME` partent (L02-7, X-config-et-build-12 et 13). Avec le nouveau `.env.example`, les tests de session voient enfin les défauts que la production utilise.
- **Outillage** : `resources/views/mail/*` quitte `vite.config.ts`, `config/database.php` quitte la liste `ignore` de `.jscpd.json`.
- **ADR 0005** : une ligne pose la règle, `config/` ne garde que ce que le projet choisit.

Un volet des constats n'est pas repris : passer `local.serve` à `false` (X-config-et-build-10). La contre-vérification l'écarte, car `RoundPhotoTest` se sert de ce disque pour prouver qu'une photo n'est pas joignable par `storage/{path}`.

Non-objectifs :

- changer une valeur que l'application lit, SSR excepté ;
- ôter ces clés de la configuration chargée : Laravel les remet depuis ses propres défauts ;
- réduire `config/app.php`, `golf.php` ou `trustedproxy.php`, qu'aucun constat ne vise ;
- modifier le `.env` d'un poste déjà installé ;
- rendre `FontLoadingTest` indépendant de `make dev` : ses cinq tests lisent la feuille de style compilée et échouent encore tant que `public/hot` existe, pour une autre cause que le SSR ;
- retirer le script `build:ssr` de `package.json` ou un paquet.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `local-development-environment` : nouvelle exigence, une page servie ne demande aucun rendu côté serveur, même pendant que `make dev` tourne.

Le reste ne change aucune exigence. Les scénarios de durée et de chiffrement de session d'`app-access` et de `web-request-security` existent déjà.

## Impact

- **Code** : `config/`, `.env.example`, `phpunit.xml`, `vite.config.ts`, `.jscpd.json`, deux commentaires sous `app/`, un nouveau test, `ARCHITECTURE.md`, ADR 0005, `CHANGELOG.md`. Environ 965 lignes en moins.
- **Production** : `docker-compose.yml`, `Dockerfile` et `docs/deployment.md` ne passent ni ne décrivent aucune des variables retirées. Aucune variable à changer dans Dokploy.
- **Base, routes, dépendances** : rien ne change.
- **Accès et confidentialité** : le nom du témoin de session, sa durée, son chiffrement et `Secure` restent les mêmes : personne n'est déconnecté. Le masquage des valeurs dans les erreurs SQL reste.
- **Dépendances** : aucune. Les changements ouverts (`issue-factory`, `lost-writes-and-hidden-menu`, `virtual-match`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées et n'attendent que leur archivage.
- **Retour arrière** : annuler la pull request, ou redéployer l'image précédente par `IMAGE_TAG`. Aucune donnée ne change.
