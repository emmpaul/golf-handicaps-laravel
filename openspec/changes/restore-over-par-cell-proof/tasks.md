# Tasks

Chaque section finit par `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Aucun fichier de production ne change dans les commits.

## 1. Case au-dessus du par

- [ ] 1.1 Dans `resources/js/components/round-editor/round-editor.test.tsx`, compléter « paints a score under par in `signal`, a score at par on `surface-1` » (design D1). Preuves, avec `make test-frontend FILES=resources/js/components/round-editor/round-editor.test.tsx` : avant le correctif, le fichier reste vert avec `strokes !== holePar` dans `scoreClass` de `score-grid.tsx` ; après, cette mutation rougit l'attente du trou 2, `strokes <= holePar` rougit celle du trou 3, et le fichier passe sans mutation. Chaque mutation s'essaie seule et se retire aussitôt.
  - entre l'attente du trou 7 et celle du trou 3, ajouter celle de « Ligne 1 trou 2 », classes `bg-surface-1` et `border-rule`, sous le commentaire « Gab's 5 at hole 2, par 4: over par. » ;
  - le titre devient « paints a score under par in `signal`, a score at or over par on `surface-1` » ;
  - le commentaire au-dessus du test garde sa mutation et nomme la seconde, en anglais : un score au-dessus du par pris pour un score sous le par (`strokes !== holePar`) peint le trou 2 en `signal`.
- [ ] 1.2 `CHANGELOG.md`, sous `## [Unreleased]`, `### Fixed`, à la suite des autres lignes « Tests: » : « Tests: the background of a score over par in the round editor is checked again. » Preuve : la ligne est dans le diff.
- [ ] 1.3 `make format`, puis `make check` au vert. Commiter sous `test(ui): check the cell of a score over par again`. Preuves : `git status` est vide ; `git show --stat` ne montre que le fichier de test, `CHANGELOG.md` et ce `tasks.md`.

## 2. Proposition archivée et vérification

- [ ] 2.1 Dans `openspec/changes/archive/2026-12-28-close-test-proof-gaps/proposal.md`, « Modified Capabilities », remplacer la phrase qui va de « Les scénarios concernés existent déjà » à « (pages gardées). » par le texte ci-dessous (design D2). « Aucune : seuls les tests changent. » reste avant, « `.openspec.yaml` porte donc `skip_specs: true`. » reste après. Preuves : `git diff` ne montre que cette ligne ; chaque exigence et chaque scénario cité se retrouve par `grep` dans `openspec/specs/<capacité>/spec.md`.

  > Les exigences concernées existent déjà : `handicap-index` (scénario « Sans session » de « Page « Calcul de l'index » »), `scorecard-import` (exigence « Suppression d'un import »), `home-dashboard` (scénario « Même jour »), `match-strokes` (exigence « Handicap de jeu sur le parcours choisi », scénarios « Ligne de joueur » et « Le meilleur joueur en mode « Écart » »), `rounds` (scénario « Cases de la grille »), `visual-theme` (exigence « Couleur de joueur ») et `offline-mode` (exigence « Pages visitées gardées sur l'appareil »). Trois preuves tiennent une règle du code qu'aucun scénario n'énonce : le départage par `id` de deux joueurs créés au même instant, la photo gardée après une transaction annulée et l'exclusion de `/build/` des pages gardées. Le comportement ne change pas, les specs non plus.

- [ ] 2.2 `git diff --name-only $(git merge-base origin/main HEAD)`, qui compte aussi le travail non commité, ne montre que le fichier de test, `CHANGELOG.md`, la proposition archivée et ce changement. Pas de passe navigateur : aucune page ne change (design D3). Preuve : la liste des fichiers est dans le compte rendu.
- [ ] 2.3 `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs(openspec): name what backs the archived test proofs`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement après `make check` au vert. Il n'a pas de delta : aucune spec principale ne change.
- La pull request ferme l'issue GitHub 109.
