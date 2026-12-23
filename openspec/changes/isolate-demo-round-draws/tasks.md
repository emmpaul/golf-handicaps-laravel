# Tasks

Le code des sections 1 et 2 est dans le commit `77a77b5`, écrit avant ce changement. Chaque preuve a été refaite à l'écriture de ces tâches.

## 1. Tirage propre au seeder (design D1)

- [x] 1.1 RED : dans `tests/Feature/Seeders/DemoDatabaseSeederTest.php`, « a Faker generator freed during the seeding does not change the rounds » libère un `Faker\Generator` à chaque round créé et attend les cinq premiers rounds en littéraux. Mutation nommée : les tirages repris de `fake()->seed(2026)`. Avec l'ancien seeder, ce test seul échoue.
- [x] 1.2 GREEN : `DemoRoundsSeeder` tire d'un `Randomizer(new Mt19937(2026))`. `make test-backend FILES=tests/Feature/Seeders/DemoDatabaseSeederTest.php` passe.
- [x] 1.3 Comparer les 25 rounds écrits par l'ancien et le nouveau seeder, trou par trou, par un test jetable non versionné. Attendu : deux listes identiques.

## 2. Documentation

- [x] 2.1 `ARCHITECTURE.md`, « Données de développement » : l'origine des tirages. `CHANGELOG.md`, `### Fixed` : l'échec intermittent de `make test-backend`.

## 3. Vérification

- [x] 3.1 `make openspec ARGS="validate --all --strict"` et `make check` au vert. Pas de passe navigateur : aucune page ne change, et les rounds affichés sont les mêmes.

## Workflow follow-up

- Archiver ce changement avec `withstand-worst-case-data`, dont la branche porte le code.
