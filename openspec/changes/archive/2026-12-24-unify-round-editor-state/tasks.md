# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Les fichiers cités sans chemin sont sous `resources/js/components/round-editor/`.

## 1. Cases quittées attachées à leur ligne (design D1)

- [x] 1.1 RED : dans `round-editor.test.tsx`, un `describe` « RoundEditor, cells left and lines removed » porte les quatre scénarios de « Cases quittées au retrait d'une ligne ». Chacun part de `editor()` et d'un clic sur « Ajouter une ligne », et compare la liste entière des `aria-label` des éléments `[aria-invalid="true"]` :
    - clic dans « Ligne 1 trou 3 », puis « Retirer la ligne 1 » : `[]` ;
    - clic dans « Ligne 2 trou 3 », puis « Retirer la ligne 1 » : `['Ligne 1 trou 3']` ;
    - clic dans « Ligne 2 trou 3 », « Retirer la ligne 2 », puis « Ajouter une ligne » : `[]` ;
    - clic dans la liste « Joueur de la ligne 1 », puis « Retirer la ligne 1 » : `[]`.

  Cliquer directement sur le bouton de retrait, sans `userEvent.tab()` : la tabulation entrerait dans la case voisine, qui serait quittée à son tour. Mutation nommée, dans le commentaire de tête : les cases quittées retenues par position. Preuve : `make test-frontend FILES=resources/js/components/round-editor/round-editor.test.tsx` échoue sur ces quatre tests et eux seuls, avec `['Ligne 1 trou 3']`, `[]`, `['Ligne 2 trou 3']` et `['Joueur de la ligne 1']`.
- [x] 1.2 GREEN : nommer les cases de joueur par la `key` de leur ligne, selon D1, dans `gridRows`, `line-players.tsx`, `setCell`, `setTotal` et `shownInvalidCells`, avec `playerCell` dans `form-state.ts`. Corriger les commentaires d'`EditorAction` et de `GridRow` qui citent `player<n>`. Preuves : les quatre tests de 1.1 et tous les tests existants du fichier passent sans modification de ces derniers ; `grep -rn 'player\${' resources/js/components/round-editor` ne rend plus rien ; `git diff --stat` ne montre ni `resources/js/lib/round-checks.ts` ni `tests/fixtures/round-checks.json`.
- [x] 1.3 `CHANGELOG.md`, sous `## [Unreleased]`, `### Fixed` : « Round editor: removing a line of players no longer moves the empty cells marked in error to another line, nor clears those of the lines that stay. » Preuve : la ligne est dans le diff.
- [x] 1.4 `make format`, puis `make check` au vert. Commiter sous `fix(ui): keep the cells left in error with their line of players`. Preuve : `git status` est vide.

## 2. Un seul module d'état (design D2, D4, D5)

- [x] 2.1 RED : écrire `form-state.test.ts`, sans rendu, sur `openForm`, `formReducer` et `formView`, avec les cartes de `@/tests/reference-round` et des valeurs attendues en littéraux. Les `key` se lisent dans `state.card.lines`. Cas et mutations nommées :
    - marques : `emptyEditorState('2026-10-17')` a 57 problèmes et aucune case marquée ; après `leave` de `par:1`, `invalid` vaut `par:1` seul et les problèmes restent 57 ; avec `flagUntouchedEmpty`, 57 cases marquées sans aucun `leave` ; un score de 16 au trou 2 est marqué sans `leave` (mutation : un contrôle en défaut traité comme une case vide) ;
    - doublon : `duplicateFound` le retient, `leave` le garde, `duplicateDismissed` l'efface, et chacun des sept types d'`EditorAction` l'efface aussi (mutation : la remise à `null` oubliée) ;
    - lignes : `addLine` sur 4 lignes en laisse 4, `removeLine` sur la seule ligne la garde (mutation : une garde retirée) ;
    - totaux lus : sur une carte dont la ligne 1 a les totaux 38, 34 et 72 et la ligne 2 aucun, `total` met TOT à 71 sur la ligne 1 seule et reste sans effet sur la ligne 2 ;
    - parcours connu : `course` remplit parcours, tees, pars, index et distances, et garde la date et les scores (mutation : les lignes remises à vide) ;
    - carte envoyée : `roundCard` ouvert sur `REFERENCE_CARD` égale `REFERENCE_CARD`, sans `key`.

  Preuve : `make test-frontend FILES=resources/js/components/round-editor/form-state.test.ts` échoue, parce que ces trois fonctions n'existent pas.
- [x] 2.2 GREEN : écrire `FormState`, `FormGesture`, `openForm`, `formReducer` et `formView` dans `form-state.ts`, et brancher `RoundEditor` dessus, selon D2. Retirer l'export d'`editorReducer` et de `shownInvalidCells`. Preuves : `form-state.test.ts` passe ; `round-editor.test.tsx`, `autosave.test.ts` et les tests de `resources/js/tests/pages/` passent sans modification ; `grep -nw 'touched\|setDuplicateOf\|checkRoundCard' resources/js/components/round-editor/round-editor.tsx` ne rend rien.
- [x] 2.3 Vérifier deux mutations de 2.1, la remise à `null` du doublon et la garde de la dernière ligne : casser le code, voir le test rouge, rétablir. Preuve : le compte rendu nomme le test rouge de chacune, et `git diff` ne garde aucune trace.
- [x] 2.4 Documentation. `DESIGN.md`, « Éditeur (`round-editor/*`) » : `form-state` tient l'état et rend les problèmes et les cases à marquer, `round-editor` dessine et envoie. `ARCHITECTURE.md`, « Joueurs et rounds », après « Contrôles doubles » : une ligne sur `form-state.ts` (carte, cases quittées, doublon ; à l'écran, une case de joueur se nomme par la clé stable de sa ligne ; `player<n>` reste le format des contrôles). Pas de ligne au `CHANGELOG.md` pour ce regroupement, qui n'a aucun effet visible. Preuve : `grep -n 'form-state' DESIGN.md ARCHITECTURE.md` montre les deux lignes.
- [x] 2.5 `make format`, puis `make check` au vert. Commiter sous `refactor(ui): gather the round editor state in one module`. Preuve : `git status` est vide.

## 3. Vérification

- [x] 3.1 Passe navigateur avec le skill `verify-golf-handicaps`, à 390 px, sur `/rounds/new` : ajouter une ligne, entrer dans « Ligne 1 trou 3 », retirer la ligne 1, et voir la ligne qui reste sans case ambre ; recharger, puis refaire le geste avec « Ligne 2 trou 3 » et voir le trou 3 de la ligne qui reste en ambre. Sur la modification du round du 17 octobre 2026, corriger « Ligne 1 trou 1 » de 5 à 4 et enregistrer : Gab passe de 72 à 71. Preuves : captures avant et après dans `reports/captures/unify-round-editor-state/`, relues, et la console de chaque étape au compte rendu.
- [x] 3.2 `.ai/skills/verify-golf-handicaps/features/rounds.md`, « Saisie manuelle » : ajouter les commandes `drive` de la première partie de 3.1 et l'état qui prouve, tels que vus. Preuve : les commandes écrites sont celles qui ont tourné en 3.1.
- [x] 3.3 Relire les quatre scénarios du delta et nommer, dans le compte rendu, le test ou la capture qui prouve chacun. `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs: add the lines of the round editor to the verification map`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement une fois les critères d'acceptation vérifiés et `make check` vert.
- La pull request ferme l'issue GitHub 69.
