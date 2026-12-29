# Proposition : alléger les fichiers de la racine, du build et de la CI

## Why

Les fichiers de la racine gardent les restes des gabarits de Laravel et de `tsc --init` : 78 options commentées dans `tsconfig.json`, des scripts et des paquets que rien n'appelle, un `.htaccess` alors que le serveur est Caddy, des réglages égaux aux défauts. On ne voit plus ce que le projet a choisi.

Trois de ces restes sont des bogues :

- **BUG-28** : `types:check` échoue sur `main`, sur `resources/js/lib/photo-queue.ts:271`, alors que `make lint` contrôle les mêmes types et passe.
- **BUG-70** : `allowJs` rend globales les fonctions de `public/sw.js`. Un module qui appelle `cacheKey()` sans l'importer passe le contrôle, puis plante dans le navigateur.
- **BUG-2** : l'archive des sources d'une version n'a pas `CHANGELOG.md`, que la suite de tests exige.

Les 40 constats de l'audit du 25 décembre 2026 (issue #91) ont été revérifiés sur le commit 14061cb. Le retrait complet a été essayé dans un clone jetable : contrôles, 1008 tests Pest, 1392 tests Vitest, image, pile de fumée et zizmor étaient verts.

## What Changes

- **Correctifs** : l'erreur de type de `photo-queue.ts` ; `allowJs` retiré ; `CHANGELOG.md` et les `README.md` de retour dans les archives.
- **`tsconfig.json`** réduit aux options utiles, sans changer le contrôle, `allowJs` excepté (L03-1, L03-2, L03-3, X-config-et-build-26).
- **Primitives** : `make lint` contrôle aussi `resources/js/components/ui`, que `lint.ignorePatterns` écartait. Seul `types:check` y voyait les erreurs de type. Le formatage et jscpd les écartent toujours (design D1).
- **`package.json`** :
  - scripts `build:ssr`, `check`, `check:fix` et `types:check` retirés (L02-3, X-config-et-build-15) ;
  - paquets `concurrently`, `date-fns`, `@laravel/multiplex` et les trois binaires de plateforme retirés (L02-4, L02-5, X-config-et-build-16 et 17).
- **`composer.json`** : `laravel/pail`, `pestphp/pest-plugin-drift`, le script `dev`, les crochets de `create-project`, la publication `laravel-assets`, `keywords`, `extra` et les réglages égaux aux défauts retirés (L01-1 à L01-3, X-config-et-build-16 et 19).
- **Fichiers supprimés** : `public/.htaccess`, `pint.json`, `.npmrc` (L02-1, L02-6, L02-14).
- **Outils** : `vite.config.ts`, `.jscpd.json`, `.gitignore`, `.gitattributes` et `Makefile` perdent leurs entrées sans effet ; Wayfinder ne génère plus les variantes `.form()` (L01-6, L02-8, L02-13, L03-5 à L03-9, X-config-et-build-15, 28 et 31).
- **Service worker** : le repli `?? Infinity` et l'effacement de caches qui n'ont jamais existé partent (L02-15, X-legacy-et-compat-4).
- **Image, stack et CI** : options d'autoloader, variable d'Ignition, `DB_PORT` et variables de base égales aux défauts, `CI: true`, sortie `fallback`, noms de job redondants et condition toujours vraie de `publish` retirés (L01-9, L01-11, L01-16, L02-2, L02-9 à L02-11, X-config-et-build-23).
- **Commentaires** du squelette dans `artisan` et `public/index.php` retirés (L01-15, L02-16).
- **Textes** : l'ADR 0004 décrit la vraie lecture des dates, l'ADR 0006 ne dit plus les primitives exclues du lint, l'ADR 0016 dit quand remettre l'effacement des caches, la consigne de déploiement renvoie à `docs/deployment.md` (L01-8).

Les deux points « À trancher » de l'issue :

- **`types:check`** : l'erreur est corrigée, `make lint` étendu aux primitives, puis le script retiré. `make lint` contrôle alors les types de tout le code écrit dans le projet (design D1).
- **Dépendances** : l'étiquette `factory` de l'issue #91 vaut accord du mainteneur (ADR 0021).

Non-objectifs :

- corriger l'ADR 0008 et `docs/PORT_TO_LARAVEL.md` sur `migrate` : c'est BUG-26, dans l'issue #99 ;
- retirer les valeurs épinglées exprès : `OCTANE_SERVER`, `SESSION_DRIVER`, `QUEUE_CONNECTION`, `CACHE_STORE`, et `DB_CONNECTION` de `docker-compose.yml` ;
- retirer `/public/storage` de `.gitignore`, que `artisan storage:link` peut encore créer ;
- retirer le paquet `typescript`, ou monter la version d'un paquet ;
- toucher au reste de `photo-queue.ts`, que l'issue #94 reprend ;
- refuser dans `resources/js` les noms globaux de Node, `Buffer` ou `process` par exemple : il faudrait un programme TypeScript séparé, à laisser à un autre changement (design D2).

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `quality-gates` : nouvelle exigence, `make lint` est le seul contrôle des types, couvre les primitives et refuse un nom que seul le service worker déclare, employé sans import.
- `app-version` : l'exigence « Journal des changements » couvre aussi l'archive des sources d'une version.

Le reste ne change aucune exigence. Celles de `ci-pipeline`, `deployment` et `offline-mode` restent vraies telles quelles.

## Impact

- **Code** : les fichiers cités, les deux verrous, `AGENTS.md` régénéré, `CHANGELOG.md`. Environ 230 lignes en moins hors verrous, et 540 dans les verrous.
- **Application** : aucune page, route ni table ne change. Le service worker modifié remplace l'ancien à la visite suivante et garde ses copies.
- **Production** : aucune variable à changer dans Dokploy.
- **CI** : les six contrôles exigés par la protection de `main` gardent leur nom, qui devient l'identifiant du job.
- **Postes** : `composer dev`, `artisan pail` et `pnpm types:check` n'existent plus. Lancer `make setup` après la fusion aligne les paquets installés.
- **Accès et confidentialité** : rien ne change. Les pages gardées hors ligne s'effacent toujours à la déconnexion.
- **Dépendances** : `remove-unused-config`, archivé. Les quatre changements ouverts ont toutes leurs tâches cochées, et aucun ne touche `quality-gates` ni `app-version`.
- **Retour arrière** : annuler la pull request puis `make setup`, ou redéployer l'image précédente par `IMAGE_TAG`. Aucune donnée ne change.
