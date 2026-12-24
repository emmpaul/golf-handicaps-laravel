# Tasks

Chaque section finit par `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Ne pas lancer deux `make test-backend FILES=…` à la fois : ils partagent la base `testing`. Une mutation s'essaie puis se retire avant la suivante.

## 1. Les tests construisent leurs cartes comme l'application (design D1)

- [ ] 1.1 Montrer le trou avant de changer le code. Dans `RoundCardShape::card()`, lire `strokeIndex` dans `$hole['distance']`, puis remettre le code ; ensuite rendre `parTotals: null`, puis remettre le code. Preuve : `make test-backend FILES="tests/Feature/Rounds/RoundActionsTest.php tests/Unit/Rounds/RoundCardChecksTest.php"` reste vert sous chacune des deux mutations.
- [ ] 1.2 Remplacer les 32 `RoundCard::fromArray(` par `RoundCardShape::card(` dans les dix fichiers de `tests/`, avec leur import. Aucune valeur attendue ne change. Preuves :
    - `grep -rn 'RoundCard::fromArray' tests` ne rend rien, et `grep -rno 'RoundCardShape::card(' tests | wc -l` rend 32 ;
    - la commande de 1.1 passe sans mutation ;
    - elle rougit sous chacune : la première dans les deux fichiers, la seconde sur le cas « par OUT 37 ».
- [ ] 1.3 Inscrire la mutation qui rougit dans le commentaire de tête de chaque fichier de test, en anglais : dans `RoundActionsTest.php`, l'index d'un trou lu dans sa distance par `RoundCardShape::card()`, qui fait refuser la carte de référence ; dans `RoundCardChecksTest.php`, les totaux du par perdus par `RoundCardShape::card()`, avec le cas « par OUT 37 » qui ne trouve plus son problème. Preuve : `grep -l 'RoundCardShape::card()' tests/Feature/Rounds/RoundActionsTest.php tests/Unit/Rounds/RoundCardChecksTest.php` rend les deux fichiers.
- [ ] 1.4 Retirer `RoundCard::fromArray()` et son commentaire ; celui de `toArray()` nomme `RoundCardShape::card()` comme son inverse. Preuve : `grep -n 'fromArray' app/Domain/Rounds/RoundCard.php` ne rend rien.
- [ ] 1.5 `CHANGELOG.md`, sous `## [Unreleased]`, `### Changed` : « Tests: the round cards are built by `RoundCardShape::card()`, as in the application; `RoundCard::fromArray()`, which only the tests called, is removed. » Preuve : la ligne est dans le diff.
- [ ] 1.6 `make format`, puis `make check` au vert. Commiter sous `refactor: build a round card from an array in one place`. Preuve : `git status` est vide.

## 2. Vérification

- [ ] 2.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, sur le jeu de démonstration : le parcours « Modification d'un score » de `features/rounds.md`, sur le round du 17 octobre 2026. À voir, sans erreur dans la console : « Round enregistré. », et le total de Gab qui passe de 72 à 71. La carte des fonctionnalités ne change pas : aucune page ne change. Preuve : le compte rendu cite les valeurs lues et les captures.
- [ ] 2.2 Relire la section « What Changes » de la proposition et nommer, pour chaque point, le test, la commande ou le fichier qui le prouve ; `git diff origin/main -- tests` ne montre aucun test retiré ni valeur attendue modifiée. Preuve : la liste est dans le compte rendu.
- [ ] 2.3 `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the card construction`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement après `make check` au vert. Il n'a pas de delta : aucune spec principale ne change.
- Fermer l'issue GitHub 73 par la pull request.
