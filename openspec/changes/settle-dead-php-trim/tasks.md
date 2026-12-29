# Tasks

Aucun comportement ne change. Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Brut d'un import enregistré

- [x] 1.1 `tests/Feature/Imports/SaveImportedRoundTest.php` (design D1) : ajouter le test « the list shows the gross of a round saved from an import ». Il envoie `importedReferenceCard($this->gab->id, $this->manu->id)` à `POST /imports/{import}/round`, attend la redirection vers `/rounds`, puis attend dans `rounds.0.players` de `/rounds` exactement Gab, 72, `colorSlot` 0, puis Manu, 88, `colorSlot` 1. Ajouter à l'en-tête du fichier la spec `rounds`, « Brut tiré des statistiques du joueur », et la mutation de 1.2. Preuve : `make test-backend FILES=tests/Feature/Imports/SaveImportedRoundTest.php` passe.
- [x] 1.2 Prouver le test par la mutation de design D1 : dans `SaveImportedRound`, contrôler et écrire la carte par `RoundCardChecks::ensureCoherent()` et `RoundCardWriter::write()` sur un `new Round`, sans `CreateRound`, puis annuler aussitôt. Preuves : avec la mutation, ce fichier n'a qu'un échec, le nouveau test, sur une réponse 500 ; `git diff -- app` est vide ensuite et le fichier repasse.
- [x] 1.3 `CHANGELOG.md`, `## [Unreleased]`, `### Changed`, après la dernière ligne : « Tests: the list of rounds is read after an import is saved; an import saved without the statistics of its players now turns a test red. » Preuve : la ligne est dans le diff.
- [x] 1.4 `make format`, puis `make check` au vert. Commiter sous `test: read the list of rounds after an import is saved`. Preuve : `git status` est vide.

## 2. Calcul pur, risque archivé et vérification

- [x] 2.1 ADR 0010 (« Calcul pur »), `ARCHITECTURE.md` (« Calcul pur ») et docblock de la classe `Whs` : y mettre les textes de design D2. Preuves : `git grep -nE "handicap de jeu et de parcours|un pour un|one for one" -- ARCHITECTURE.md docs/adr app` ne renvoie rien ; `git diff -- app` ne montre que des lignes de commentaire dans `Whs.php` ; `make test-backend FILES=tests/Unit/Handicaps` passe.
- [x] 2.2 Design archivé de `remove-dead-php-and-merge-duplicates`, « Risks / Trade-offs » : y mettre le texte de design D3. Preuve : `git diff -- openspec/changes/archive` ne montre qu'une ligne changée, et l'atténuation y est la même.
- [x] 2.3 `CHANGELOG.md`, `### Changed`, après la ligne de 1.3 : « Architecture guide and ADR 0010: `Whs` computes the course handicap and `NetRanking` the playing handicap; they no longer announce a one-for-one port. » Preuve : la ligne est dans le diff.
- [x] 2.4 Relire les quatre scénarios du delta de `rounds` et nommer leur test dans le compte rendu : « Import enregistré » dans `SaveImportedRoundTest.php`, les trois autres dans `tests/Feature/Rounds/RoundPagesTest.php`. Y donner aussi l'état de `WorkerHeartbeat` : `git grep -n "same 300 second" -- app` ne renvoie rien, sans modification à faire. Preuve : les deux fichiers de test passent.
- [x] 2.5 `make format`, `make openspec ARGS="validate --all --strict"` et `make check` au vert. Pas de passe navigateur (design D4). Commiter sous `docs: say which class computes each handicap`. Preuves : `git status` est vide ; `git diff --name-only $(git merge-base origin/main HEAD)` ne montre que `SaveImportedRoundTest.php`, `Whs.php`, l'ADR 0010, `ARCHITECTURE.md`, le design archivé, `CHANGELOG.md` et ce changement.

## Workflow follow-up

- Archiver le changement : le delta remplace l'exigence « Brut tiré des statistiques du joueur » de la spec `rounds`.
- La pull request ferme l'issue #117.
