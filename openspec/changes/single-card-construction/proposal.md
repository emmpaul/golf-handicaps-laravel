# Proposition : une carte construite d'un tableau à un seul endroit

## Why

`RoundCard::fromArray()` n'a aucun appelant dans `app/`, mais 32 dans 10 fichiers de tests (issue GitHub 73). L'application construit ses cartes par `RoundCardShape::card()`, qui fait la même chose et convertit en plus les nombres en entiers.

Les tests d'Actions prouvent donc un chemin que l'application n'emprunte jamais. Avec un index de trou lu dans la distance par `RoundCardShape::card()`, `RoundActionsTest` et `RoundCardChecksTest` restent verts aujourd'hui. Les tests HTTP, eux, passent par le vrai chemin.

Les changements dont celui-ci dépend sont terminés et archivés : `players-and-rounds` et `scorecard-ai-import`.

## What Changes

- Les 32 appels des tests passent par `RoundCardShape::card()`, comme l'application.
- `RoundCard::fromArray()` disparaît.
- Aucun test ne part, et aucune valeur attendue ne change.

Non-objectifs :

- changer ce que `RoundCardShape::card()` accepte ou convertit ;
- toucher aux cartes qui ne viennent pas d'un tableau de l'éditeur : round enregistré, brouillon lu par l'IA, écran vide, jeu de démonstration ;
- remplacer des tests d'Actions par des tests HTTP.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune. Les exigences « Contrôles de cohérence » et « Enregistrement bloqué tant que la carte est incohérente » (spec `rounds`) et « Reprise de la correction enregistrée » (spec `scorecard-import`) décrivent déjà le comportement, qui ne change pas. `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- Domaine `Rounds` : une méthode retirée de `RoundCard`. Dix fichiers de tests, dont `tests/Pest.php`.
- Aucune route, aucune migration, aucune dépendance, aucune page.
- Documentation : `CHANGELOG.md`. `ARCHITECTURE.md` et l'ADR 0009 ne nomment pas la méthode retirée et ne changent pas. Pas d'ADR nouvelle.
- Accès et confidentialité : rien ne change. Les pages restent derrière la session du code d'accès, et aucune donnée nouvelle ne sort.
- Changements ouverts : `virtual-match` et `isolate-demo-round-draws` sont terminés et n'attendent que leur archivage. Aucun conflit.
- Retour arrière : annuler le commit. Aucune donnée n'est écrite autrement.
