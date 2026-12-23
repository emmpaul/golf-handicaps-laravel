# Proposition : isoler le tirage des rounds de démonstration

## Why

`DemoDatabaseSeederTest` échouait de temps en temps, sur `main` comme sur les branches : les rounds de démonstration n'étaient pas toujours ceux que le test attend. `make check` et la CI rougissaient alors sans rapport avec le changement en cours.

`DemoRoundsSeeder` tirait ses rounds de `fake()->seed(2026)`. Faker tire de l'état aléatoire partagé par tout le processus PHP, et le destructeur d'un générateur Faker appelle `mt_srand()`. Quand le ramasse-miettes libérait le générateur d'un test précédent au milieu du seeding, la graine 2026 était perdue et la suite des rounds changeait. L'exigence « Deux lancements MUST produire les mêmes parcours, dates et scores » n'était donc pas toujours tenue.

L'instabilité est apparue pendant l'apply de `withstand-worst-case-data`, et le correctif est dans la même branche (commit `77a77b5`). La proposition de ce changement-là se limite au front et écarte le jeu de démonstration : le correctif a donc son propre changement, écrit après le code, à la suite de la relecture de la branche.

Aucune entrée de `ROADMAP.md` : c'est un correctif du jeu de démonstration livré par `players-and-rounds`, archivé. Aucune dépendance ouverte.

## What Changes

- `DemoRoundsSeeder` tire ses rounds d'un générateur qui lui est propre, avec la même graine 2026. Rien d'autre dans le processus ne peut changer la suite de ses tirages.
- Un test libère un générateur Faker à chaque round écrit et attend les mêmes rounds.

Les valeurs ne changent pas : les 25 rounds sont identiques avant et après, trou par trou.

Non-objectifs :

- changer les parcours, les dates, les joueurs ou les scores de la démonstration ;
- retirer Faker des fabriques, dont les valeurs n'ont pas à être les mêmes d'un lancement à l'autre.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `development-seed-data` : l'exigence « Jeu de démonstration » dit que les rounds ne dépendent pas des autres tirages du processus.

## Impact

- `database/seeders/DemoRoundsSeeder.php`, `tests/Feature/Seeders/DemoDatabaseSeederTest.php`, `ARCHITECTURE.md` et `CHANGELOG.md`.
- Aucun effet sur l'application, ses pages, ses routes ou le schéma de la base. Aucune dépendance nouvelle : `Random\Randomizer` vient de PHP.
- Accès et confidentialité : rien ne change. Le seeder refuse toujours la production.
- Retour arrière : annuler le commit `77a77b5`. Les rounds restent les mêmes, l'échec intermittent revient.
