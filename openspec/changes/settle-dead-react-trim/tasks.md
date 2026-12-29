# Tasks

Aucun comportement ne change : il n'y a pas de test RED. Chaque section finit par `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Types exportés sans lecteur

- [x] 1.1 Retirer le mot `export` de `ImportStatus` dans `resources/js/components/import/import-list.tsx`, et de `GridRow` et `TotalRow` dans `resources/js/components/round-editor/score-grid.tsx` (design D1). Les types et leurs docblocks restent. Preuves : `git grep -nE "export type (ImportStatus|GridRow|TotalRow)\b" -- resources` ne renvoie rien ; `git grep -n "export type GridRows" -- resources` renvoie une ligne ; `git diff -- resources` ne montre que trois lignes changées ; `make lint` et `make test-frontend FILES="resources/js/components/round-editor resources/js/components/import"` passent.
- [x] 1.2 `CHANGELOG.md`, `## [Unreleased]`, `### Removed`, après la ligne « Front-end code nothing used » : « Front end: the `export` of three types that only their own file reads. » Preuve : la ligne est dans le diff.
- [x] 1.3 `make format`, puis `make check` au vert. Commiter sous `refactor: stop exporting three types nothing imports`. Preuve : `git status` est vide.

## 2. Carte du skill et vérification

- [ ] 2.1 `.ai/skills/verify-golf-handicaps/features/rounds.md`, « Fondu d'une case en erreur » : retirer la dernière phrase du paragraphe « État qui prouve » et ajouter les deux paragraphes de design D2. `CHANGELOG.md`, `### Changed`, après les autres lignes `verify-golf-handicaps` : « `verify-golf-handicaps` map: how to get an import that opens with a distance already in error. » Preuves : `git grep -n "Un import dont le brouillon" -- .ai` ne renvoie rien ; les deux textes sont dans le diff ; `make test-backend FILES=tests/Feature/VerificationMapTest.php` passe.
- [ ] 2.2 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, en suivant à la lettre les deux paragraphes de 2.1. Un script `playwright-core` jetable, sous `reports/settle-dead-react-trim/`, ouvre le bloc par `summary` et relève, sur les 60 premières images après le rechargement, la valeur, le fond et la bordure de « Distance trou 3 », l'ouverture du bloc et les `transitionrun` de la case. Preuves : 1200, bloc déplié, un seul fond et une seule bordure, ambre, sur toutes les images, et zéro transition ; « Distance 1200 hors de 1 à 999 » dans la barre du bas ; console sans erreur ; après le nettoyage, `drive doctor` dit « Aucun navigateur n'écoute » ; `reports/data-backup/pending` n'existe plus non plus, sauf si la consigne de la session dit que les données sont déjà à l'abri : `make data-save` et `make data-restore` sont alors sautés, et la sauvegarde reste en place (design, « Risks »). Si l'écran contredit la carte, corriger la carte.
- [ ] 2.3 Relire les six points de l'issue #119 et donner l'état de chacun dans le compte rendu. Preuves, pour les trois déjà réglés : `git grep -nE "La couleur du joueur sur la marche|La pastille du joueur sur un round retenu|Un opérateur de la formule|D6: text-link-13|\(default\): the gap|default mode «|without stroke, « −1|in the order of the choice,|the card of a round carry|colonnes de score gardent 44" -- resources tests` ne renvoie rien ; `git grep -n "DO47" -- resources/js/components/rounds` renvoie deux lignes, `SCORE_CELL` et le commentaire JSX.
- [ ] 2.4 `make format`, `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs: say how to open an import with a distance in error`. Preuves : `git status` est vide ; `git diff --name-only $(git merge-base origin/main HEAD)` ne montre que `import-list.tsx`, `score-grid.tsx`, `rounds.md`, `CHANGELOG.md` et ce changement.

## Workflow follow-up

- Archiver le changement. Il n'a pas de delta : aucune spec principale ne change.
- La pull request ferme l'issue #119.
