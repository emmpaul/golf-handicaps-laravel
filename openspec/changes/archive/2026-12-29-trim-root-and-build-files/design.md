# Design

## Context

Le motif et le périmètre sont dans `proposal.md`. Le retrait complet a été essayé dans un clone jetable parti de 14061cb. Ce que l'essai a montré :

| Fait | Preuve |
| --- | --- |
| Deux contrôleurs de types cohabitent | `vp check` (tsgolint) passe, `tsc` 5.9.3 échoue en TS2322 |
| `vp check` ne contrôle pas les types des fichiers que `lint.ignorePatterns` écarte | dans `components/ui`, une fonction `string` qui rend un nombre et un appel à `cacheKey` sans import passent `vp check` ; `tsc` signale TS2322 et TS2304 |
| Les primitives passent déjà le lint typé | sans le motif `components/ui/*`, `vp check` passe sur 236 fichiers au lieu de 215, et signale les deux erreurs ci-dessus une fois ajoutées |
| Les noms de Node passent le contrôle dans `resources/js` | avec le `tsconfig.json` de D2, `vp check` refuse `cacheKey` dans une sonde de `lib` (TS2304), mais accepte `Buffer`, `process`, `__dirname` et `setImmediate` |
| `forceConsistentCasingInFileNames`, `noImplicitAny` et le motif `*.d.ts` sont redondants | sans eux, `tsc --showConfig` ne perd que `allowJs` et la première option, déjà vraie par défaut |
| `.npmrc` n'est pas en vigueur | dans un clone neuf, `pnpm install` crée `.git/hooks/commit-msg` malgré `ignore-scripts=true` |
| `date-fns` reste installé | `react-day-picker` et `@base-ui/react` l'amènent |
| `formVariants` ne pèse pas sur le bundle | même fichier `wayfinder-BJLi8Czt.js`, 378,84 Ko, avec et sans |
| `.jscpd.json` allégé analyse le même code | 472 fichiers avant et après |
| Le port PostgreSQL ne dépend pas de `DB_PORT` | `config:show` dans l'image rend 5432 |

## Goals / Non-Goals

**Goals :**

- Chaque réglage qui reste est un choix du projet, ou un défaut épinglé exprès.
- Aucun contrôle de `make check` ne change de verdict, sauf `make lint`, plus strict : il refuse les noms du service worker (BUG-70) et contrôle les primitives (D1).

**Non-Goals :**

- Un test qui relit les fichiers de configuration : il recopierait leur contenu sans prouver un comportement. Les bogues se prouvent par une sonde jetable, rouge puis verte.
- Refuser les noms globaux de Node dans `resources/js` (D2).

## Decisions

### D1. `types:check` : corriger, étendre `make lint`, puis retirer

`flush()` devient `async`. TypeScript 5.9 type `navigator.locks.request(nom, rappel)` par ce que rend le rappel, ici une promesse, d'où `Promise<Promise<FlushOutcome>>`. Une fonction `async` aplatit ce type, comme le navigateur le fait déjà à l'exécution. Le reste du corps ne change pas : la branche sans verrou s'exécute encore d'un trait jusqu'à son `return`.

`'resources/js/components/ui/*'` sort ensuite de `lint.ignorePatterns`, et reste dans `fmt.ignorePatterns` et dans `.jscpd.json`. Sans cela, plus aucune commande ne verrait une erreur de type dans les 21 fichiers du dossier. Les règles de lint s'y appliquent aussi, et aucun fichier n'est à corriger.

Le script part en dernier. `make lint` contrôle alors, en local et en CI, les types de tout le code écrit dans le projet : `resources/js`, `.sandcastle`, `.ai/skills` et `vite.config.ts`. Seul le code généré par Wayfinder (`actions`, `routes`, `wayfinder`) reste écarté ; les modules qui l'appellent sont contrôlés avec ses types. Le Makefile est l'interface unique (ADR 0003). Un second contrôleur que la CI ne lance pas redeviendrait rouge sans que personne le voie : c'est BUG-28.

- *Garder le script* : il faudrait l'ajouter à `make lint` pour qu'il serve, et payer deux contrôleurs qui divergent sur les types du navigateur.
- *Garder les primitives hors du lint* : l'exigence de `quality-gates` serait fausse pour ce dossier.
- *Écrire `as Promise<FlushOutcome>`* : un cast masquerait une vraie erreur plus tard.

### D2. `tsconfig.json`

```json
{
    "compilerOptions": {
        "target": "ESNext",
        "module": "ESNext",
        "moduleResolution": "bundler",
        "allowImportingTsExtensions": true,
        "noEmit": true,
        "isolatedModules": true,
        "esModuleInterop": true,
        "strict": true,
        "skipLibCheck": true,
        "paths": {
            "@/*": ["./resources/js/*"]
        },
        "jsx": "react-jsx"
    },
    "include": [
        "resources/js/**/*.ts",
        "resources/js/**/*.tsx",
        ".sandcastle/**/*.ts",
        ".ai/skills/**/*.ts"
    ]
}
```

Sans `allowJs`, `public/sw.js` sort du programme. `service-worker.test.ts` l'importe toujours pour son effet et type `offlineServiceWorker` à la main : ni `vp check` ni `tsc` ne s'en plaignent.

L'exigence de `quality-gates` ne vise donc que les noms du service worker. Les noms globaux de Node restent acceptés dans `resources/js`, comme aujourd'hui : l'application et `.sandcastle` forment un seul programme, et `.sandcastle/state.ts` emploie `process.kill` et `process.pid` à bon droit. Les refuser dans l'application demanderait un programme TypeScript séparé, à laisser à un autre changement.

### D3. Composer : `remove`, puis édition, puis `update --lock`

`composer update --lock` seul rafraîchit l'empreinte mais laisse `pail` et `drift` dans le verrou : `composer remove --dev` doit passer d'abord. Sans `--no-scripts`, sinon `bootstrap/cache/packages.php` cite encore `PailServiceProvider` et Artisan ne démarre plus.

Restent dans `composer.json` : `optimize-autoloader`, `sort-packages`, `allow-plugins` pour `pestphp/pest-plugin`, et les scripts `post-autoload-dump`, `post-update-cmd` (avec `boost:update` seul) et `pre-package-uninstall`.

Diff attendu du verrou : deux paquets en moins, l'empreinte, `plugin-api-version` et les dates d'un paquet. Aucune version ne bouge.

### D4. Étape `vendor` du Dockerfile sans autoloader

`assets` et `runtime` refont chacun `composer dump-autoload --classmap-authoritative` avec le code : l'autoloader de l'étape `vendor` n'est jamais lu. L'étape devient `composer install --no-dev --no-scripts --no-interaction --no-progress --no-autoloader`. Dans l'image de l'essai, l'autoloader final est bien `classmap-authoritative`, et `vendor/pestphp` est absent.

### D5. Wayfinder : les deux générateurs ensemble

`formVariants` (`vite.config.ts`) et `--with-form` (`Makefile`) partent dans le même commit. Sinon le code généré changerait selon la dernière commande lancée, `make lint` ou `make build`.

### D6. Service worker : effacer les caches inconnus le jour où un cache change de nom

`assets`, `pages` et `offline` n'ont jamais eu d'autre nom, depuis le premier commit de `public/sw.js`. `activate` se réduit à `event.waitUntil(self.clients.claim())`, que l'ADR 0016 demande. L'ADR gagne une conséquence : renommer un cache demande de remettre l'effacement des anciens dans le même changement, avec son test.

`LIMITS[cacheName]` perd son repli : les deux appelants passent `assets` ou `pages`, qui ont une borne.

- *Garder l'effacement comme garde* : du code sans cas réel ni test, dans le fichier le plus difficile à corriger une fois installé sur les téléphones.

### D7. CI : ce que la plateforme garantit

- GitHub fixe `CI=true` sur chaque runner. Le Makefile lit cette variable, sans déclaration du projet.
- Sans `name:`, un contrôle porte l'identifiant du job. Les identifiants égalent les noms actuels, donc la protection de `main` (`changes`, `static`, `test-frontend`, `test-backend`, `report`, `image`) et le skill `release` lisent les mêmes chaînes.
- `publish` exige `test-backend`, `test-frontend` et `image`, sautés sans code, et n'a pas `always()` : la condition `code == 'true'` ne décidait jamais. Le commentaire au-dessus le dit.
- `test-backend` ne garde que `DB_HOST: 127.0.0.1`. Le `.env` copié de `.env.example` fournit le reste à l'identique.

### D8. Pas de nouvelle ADR

La règle des « Goals » étend celle que l'ADR 0005 pose pour `config/` ; l'ADR la porte depuis `settle-root-and-build-trim`. Trois ADR changent d'une phrase : la 0016 (D6), la 0006, qui dit les primitives exclues du lint (D1), et la 0004. Cette dernière dit que les dates se lisent par `parse` de `date-fns`, alors que c'est `isoToLocalDate` de `resources/js/lib/format.ts` qui le fait.

## Risks / Trade-offs

- [Un nom de contrôle diffère après le retrait des `name:`] → La pull request resterait bloquée, sans rien casser. Une tâche compare les identifiants à la protection de `main`.
- [Un poste garde les anciens paquets] → Sans effet. `make setup` les aligne.
- [Un `sail:install` futur remet la variable d'Ignition] → Une ligne sans effet, visible dans le diff.
- [Un navigateur garde l'ancien service worker] → `/sw.js` est servi en `no-cache`. Les noms de cache ne changent pas, donc les copies restent lisibles.
