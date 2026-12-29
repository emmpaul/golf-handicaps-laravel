# Tasks

Aucun comportement ne change : seuls des commentaires et de la documentation bougent, il n'y a donc pas de test RED. Après un échec de `make check`, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Scénarios nommés et justification archivée

- [ ] 1.1 `tests/Feature/AccessTest.php` : ajouter les deux commentaires de design D1, chacun juste au-dessus de son test. Preuves : `git grep -nE "« (Sans session|Sous-adresse inconnue) » of" -- tests/Feature/AccessTest.php` renvoie deux lignes ; `git diff -- tests/Feature/AccessTest.php` n'ajoute que des lignes de commentaire et n'en retire aucune ; `make test-backend FILES=tests/Feature/AccessTest.php` passe.
- [ ] 1.2 `tests/Feature/Imports/PendingImportsShareTest.php` : ajouter à l'en-tête le paragraphe de design D1. Preuves : `git grep -n "Rien à vérifier" -- tests` renvoie une ligne, dans ce fichier ; son diff n'ajoute que des lignes de commentaire et n'en retire aucune ; `make test-backend FILES=tests/Feature/Imports/PendingImportsShareTest.php` passe.
- [ ] 1.3 `openspec/changes/archive/2026-12-29-remove-duplicate-php-tests/design.md`, D2 : remplacer le dernier paragraphe par le texte de design D2. Preuves : `git grep -n "l'exige pour cette page" -- openspec/changes/archive` ne renvoie rien ; `git diff -- openspec/changes/archive` ne montre qu'une ligne remplacée.
- [ ] 1.4 `CHANGELOG.md`, `## [Unreleased]`, `### Changed`, après la dernière ligne : « Tests: `AccessTest` and `PendingImportsShareTest` name the scenarios they prove since their duplicates were removed. » Preuve : la ligne est dans le diff.
- [ ] 1.5 Relire les points de l'issue #121 déjà réglés. Preuves : `git grep -n "in AccessTest" -- tests/Feature` renvoie une ligne dans chacun de `HomePageTest.php`, `HandicapsPageTest.php` et `StrokesPageTest.php` ; `git grep -n "the history factory needs no other preparation" -- tests` renvoie une ligne ; `git grep -n "history and rating factories" -- tests` ne renvoie rien.
- [ ] 1.6 `make format`, `make openspec ARGS="validate --all --strict"` et `make check` au vert. Pas de passe navigateur (design D4). Commiter sous `test: name the scenarios the kept tests prove`. Preuves : `git status` est vide ; `git diff --name-only $(git merge-base origin/main HEAD)` ne montre que `AccessTest.php`, `PendingImportsShareTest.php`, le design archivé, `CHANGELOG.md` et ce changement.

## Workflow follow-up

- Archiver le changement. Il n'a pas de delta : aucune spec principale ne change.
- La pull request ferme l'issue #121.
