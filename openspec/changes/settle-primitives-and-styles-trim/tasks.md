# Tasks

Aucun fichier de production ne change. Après un `make check` rouge, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Contour de focus et pastille d'un parcours confirmé

- [ ] 1.1 `resources/js/tests/touch-styles.test.ts` : remplacer les deux premières lignes du commentaire au-dessus de « keyboard focus in base.css » par le texte de design D2. Preuves : `git diff` ne montre que des lignes de commentaire dans ce fichier ; `make test-frontend FILES=resources/js/tests/touch-styles.test.ts` passe.
- [ ] 1.2 `DESIGN.md`, « Contraste », ligne « Focus » : remplacer la dernière phrase par celle de design D2. Preuves : `git grep -lE "(focus-visible|focus-within):-?outline" -- 'resources/js/*.tsx' ':!resources/js/components/ui'` ne renvoie que `logout-button.tsx`, `pages/players/index.tsx`, `segmented-control.tsx` et `import-tile.tsx`, les quatre que nomment les deux textes ; `git grep -n "gardent les chiffres" -- DESIGN.md` ne renvoie rien.
- [ ] 1.3 `CHANGELOG.md`, sous `## [Unreleased]`, `### Changed`, après la dernière ligne : « Design guide: the keyboard focus line names the four components that still draw their own outline. » Preuve : la ligne est dans le diff.
- [ ] 1.4 Relire les trois scénarios du delta de `visual-theme` et nommer leur preuve dans le compte rendu. Pour « Parcours confirmé », `make test-frontend FILES=resources/js/tests/pages/courses.test.tsx` passe : un test y attend l'absence de pastille sur un parcours confirmé, un autre « Proposition à confirmer » sur le même parcours relancé, dans « À régler ». Preuve : le nom des tests et le résultat sont dans le compte rendu.
- [ ] 1.5 `make format`, `make openspec ARGS="validate --all --strict"` et `make check` au vert. Pas de passe navigateur (design D4). Commiter sous `docs: say which controls draw their own focus outline`. Preuves : `git status` est vide ; `git diff --name-only $(git merge-base origin/main HEAD)` ne montre que `touch-styles.test.ts`, `DESIGN.md`, `CHANGELOG.md` et ce changement.

## Workflow follow-up

- Archiver le changement : le delta remplace l'exigence « Pastilles d'état » de la spec `visual-theme`.
- La pull request ferme l'issue #115.
