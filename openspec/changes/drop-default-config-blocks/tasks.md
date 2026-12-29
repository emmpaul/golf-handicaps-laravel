# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Jamais deux `make test-backend` à la fois, `make check` compris : ils partagent la base `testing`.

## 1. Configuration réduite

- [x] 1.1 Avant d'éditer, écrire la sortie de `vendor/bin/sail artisan config:show <nom>` pour `cache`, `queue`, `database` et `filesystems` dans un dossier de `mktemp -d`. Ces relevés contiennent des secrets : ne citer que des noms de clés. Preuve : quatre fichiers non vides.
- [x] 1.2 Réduire `config/cache.php`, `queue.php`, `database.php` et `filesystems.php` selon le tableau de design D1. Chaque bloc part avec sa bannière et sa ligne vide ; les blocs gardés et leurs commentaires ne changent pas. Preuves : refaire les relevés de 1.1, `diff` ne montre aucun écart ; `git diff config` ne montre que des lignes retirées. Effacer ensuite le dossier des relevés.
- [x] 1.3 `tests/Feature/ProtectedRoutesTest.php` : retirer « (config/filesystems.php) » du commentaire sur le disque `local`. Preuve : `make test-backend FILES="tests/Feature/ProtectedRoutesTest.php tests/Feature/QueryExceptionLogTest.php"` passe.
- [x] 1.4 ADR 0005 : ajouter à la puce sur `config/` les phrases de design D2, sans toucher au reste. Preuve : elles sont dans le diff, à leur place.
- [x] 1.5 `CHANGELOG.md`, sous `## [Unreleased]`, `### Removed`, après les lignes « Configuration: » : « Configuration: the blocks of `cache`, `database`, `filesystems` and `queue` equal to the defaults of Laravel; every loaded value stays the same. » Preuve : la ligne est dans le diff.
- [x] 1.6 `make image`, puis `make image-smoke`. Preuve : la commande sort en code 0, `/up` et `/login` répondent 200.
- [x] 1.7 `make format`, puis `make check` au vert. Commiter sous `refactor: drop the config blocks equal to the defaults`. Preuve : `git status` est vide.

## 2. Passe navigateur avec `make dev`

- [x] 2.1 `.ai/skills/verify-golf-handicaps/SKILL.md` : ajouter la section « Dev server » de design D3 entre « Drive » et « Evidence », et à la fin de « Doctor » la phrase « Seule exception : pendant que `make dev` tourne, suivre « Dev server ». » Preuve : le diff du fichier ne montre que ces ajouts.
- [x] 2.2 `CHANGELOG.md`, `### Changed`, après la ligne « `verify-golf-handicaps` map » : « `verify-golf-handicaps`: a section says how to check a scenario that needs `make dev`, started only once `drive doctor` passes. » Preuve : la ligne est dans le diff.
- [x] 2.3 Suivre le skill du lancement au nettoyage, section « Dev server » comprise. Pendant que `make dev` tourne : `drive login`, l'accueil, `/rounds`, la page d'un round qui a une photo et sa photo, puis `drive doctor`, puis `make test-backend FILES=tests/Feature/ServerRenderingTest.php`. Preuves, à citer dans le compte rendu, pour les scénarios de `specs/browser-verification` :
  - `drive doctor` sort en code 0 avant `make dev`, puis en code 1 avec « assets compilés » pour seul ✗ ;
  - `public/hot` existe avant la première page et après le test, qui passe ;
  - les pages et la photo s'affichent, la console est sans erreur ;
  - après le nettoyage, `public/hot` n'existe plus et `drive doctor` dit « Aucun navigateur n'écoute » ;
  - `reports/data-backup/pending` n'existe plus non plus, sauf si la consigne de la session dit que les données sont déjà à l'abri : `make data-save` et `make data-restore` sont alors sautés, et la sauvegarde reste en place (design D3).

  Aucune page ne change : la carte du skill reste telle quelle.
- [x] 2.4 Relire « What Changes » et nommer la preuve de chaque ligne dans le compte rendu. `make format`, `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs: say how to run the browser pass with the development server`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement : le delta de `browser-verification` rejoint la spec principale.
- La pull request ferme l'issue GitHub 111.
