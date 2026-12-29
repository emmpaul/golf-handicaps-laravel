# Tasks

Aucun code ne change, donc aucun test à écrire d'abord : la preuve de chaque tâche est le diff et une recherche. Les textes à écrire sont dans `design.md`, à recopier tels quels. Après un échec de `make check`, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Textes corrigés

- [x] 1.1 `DESIGN.md`, « Garde-fous » : écrire le début de la ligne de `theme-contrast.test.ts` selon design D1, la fin inchangée. Preuves : `git diff -- DESIGN.md` ne montre qu'une ligne remplacée ; les six noms cités sont ceux du tableau de « dark palette values » dans `resources/js/tests/theme-contrast.test.ts`.
- [x] 1.2 `resources/js/tests/css.ts` : remplacer le commentaire de `declarations()` par celui de design D2, sans toucher au code. Preuves : `git grep -n "nested rules left out" -- resources/js` ne renvoie rien ; `make test-frontend FILES="resources/js/tests/reveal.test.ts resources/js/tests/reduced-motion.test.ts resources/js/tests/touch-styles.test.ts"` passe.
- [x] 1.3 `openspec/changes/archive/2026-12-29-remove-duplicate-component-tests/` : faire dans `proposal.md` et `design.md` les trois corrections de design D3, et ajouter la ligne de L36-5 au tableau. `tasks.md` ne change pas (design D4). Preuves : `git diff --stat -- openspec/changes/archive` ne montre que ces deux fichiers ; `git grep -n "L36-1 avec X-tests-ts-2, L36-5" -- openspec/changes/archive` et `git grep -n "qui ignore commentaires et règles imbriquées" -- openspec/changes/archive` ne renvoient rien ; `git grep -n "^| L36-5 |" -- openspec/changes/archive` renvoie une ligne.
- [x] 1.4 `CHANGELOG.md`, `## [Unreleased]`, `### Changed`. Preuve : les deux lignes sont dans le diff.
  - après « Design guide: the keyboard focus line… » : « Design guide: the line of the contrast test names the three colours and three aliases it compares with the hex table. » ;
  - après « Tests: `AccessTest` and `PendingImportsShareTest` name the scenarios… » : « Tests: the shared stylesheet reader says that it takes no nested rule. »
- [x] 1.5 `make format`, `make openspec ARGS="validate --all --strict"` et `make check` au vert. Pas de passe navigateur (design D5). Commiter sous `docs: say which colours the contrast test compares`. Preuves : `git status` est vide ; `git diff --name-only $(git merge-base origin/main HEAD)` ne montre que `DESIGN.md`, `css.ts`, les deux fichiers archivés, `CHANGELOG.md` et ce changement.

## Workflow follow-up

- Archiver le changement. Il n'a pas de delta : aucune spec principale ne change.
- La pull request ferme l'issue #125.
