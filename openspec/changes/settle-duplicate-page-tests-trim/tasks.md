# Tasks

Le code de production est juste : le RED de chaque attente est la mutation qu'elle doit attraper. Une mutation s'applique seule au composant, et se retire aussitôt après le constat. Après un échec de `make check`, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Deux preuves retrouvées

- [x] 1.1 `resources/js/tests/pages/courses.test.tsx` : ajouter `senderSends: 3` aux quatre cas, l'attente et les lignes d'en-tête de design D1. Preuves : `make test-frontend FILES=resources/js/tests/pages/courses.test.tsx` passe avec 78 tests ; chacune des trois premières mutations du tableau de `design.md` rougit les cas de la colonne « Après », et rien d'autre dans ce fichier.
- [x] 1.2 `resources/js/tests/pages/import-index.test.tsx` : ajouter l'attente et les lignes d'en-tête de design D2. Preuves : `make test-frontend FILES=resources/js/tests/pages/import-index.test.tsx` passe avec 45 tests ; la quatrième mutation du tableau rougit « while a failed import is read again… », et lui seul.
- [x] 1.3 `CHANGELOG.md`, `## [Unreleased]`, `### Fixed`, après « Tests: the background of a score over par in the round editor is checked again. » : « Tests: a send button missing from the course being sent, and the empty correction link missing from the import being read again, turn a test red again. » Preuve : la ligne est dans le diff.
- [x] 1.4 Relire les points de l'issue #123 déjà réglés. Preuves : `git grep -n "the same four tests go red" -- resources/js/tests/pages/import-index.test.tsx` renvoie une ligne ; `git grep -n "the test of Manu reads « ▼ 0,1 »" -- resources/js/tests/pages/handicaps.test.tsx` renvoie une ligne ; `git grep -n "▼ 5,0" -- resources/js/tests/pages/handicaps.test.tsx` ne renvoie rien.
- [x] 1.5 `make format`, `make openspec ARGS="validate --all --strict"` et `make check` au vert. Pas de passe navigateur (design D4). Commiter sous `test: expect the disabled actions to stay on screen`. Preuves : `git status` est vide ; `git diff --name-only $(git merge-base origin/main HEAD)` ne montre que `courses.test.tsx`, `import-index.test.tsx`, `CHANGELOG.md` et ce changement.

## Workflow follow-up

- Archiver le changement. Il n'a pas de delta : aucune spec principale ne change.
- La pull request ferme l'issue #123.
