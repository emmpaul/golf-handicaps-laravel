# Design : isoler le tirage des rounds de démonstration

## Context

Voir `proposal.md` pour le besoin. `fake()->seed()` appelle `mt_srand()`, et le destructeur de `Faker\Generator` le rappelle sans graine : l'état est celui du processus, pas celui du générateur.

## Decisions

### D1. Un `Randomizer` propre au seeder

`new Randomizer(new Mt19937(2026))`, créé dans `run()`. Son état vit dans l'objet : ni `mt_srand()` ni un autre générateur ne l'atteint. `Mt19937` avec la même graine donne la même suite que `mt_rand()`, donc les rounds existants ne changent pas, ni les valeurs que citent les tests et la carte du skill `verify-golf-handicaps`.

`drawPlayers()` reprend le tirage de `fake()->randomElements()` : un nombre de joueurs, puis des joueurs au hasard, un doublon étant tiré de nouveau.

Écarté :

- libérer les générateurs avant le seeding (`gc_collect_cycles()`) : le test passerait, mais le seeder dépendrait toujours d'un état partagé ;
- écrire les 24 rounds en littéraux : 24 cartes à relire pour le même résultat.

### D2. Pas d'ADR

Aucun motif d'architecture nouveau. La ligne « Données de développement » d'`ARCHITECTURE.md` dit d'où viennent les tirages.

## Risks / Trade-offs

- [Une version de PHP qui changerait la suite de `Mt19937`] → le test des cinq premiers rounds, en littéraux, le dirait.
