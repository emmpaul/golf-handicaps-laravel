# Design : une carte construite d'un tableau à un seul endroit

## Context

Voir `proposal.md` pour le besoin. Les faits ci-dessous ont été vérifiés dans le dépôt.

- `RoundCardShape::card()` a trois appelants : `RoundCardRequest`, `ImportCorrectionRequest` et `ImportCorrection::fromArray()`.
- Les deux méthodes lisent les mêmes clés. `card()` convertit en plus les nombres en entiers et accepte une case absente. Les cartes des tests ont toutes leurs cases, en entiers ou `null` : les deux méthodes en tirent la même carte.
- Une ébauche de D1, retirée depuis, a passé `make analyse` et les 1051 tests de `make test-backend` sans changer une valeur attendue.

Deux erreurs mises dans `RoundCardShape::card()`, essayées sur les 31 tests de `RoundActionsTest` et `RoundCardChecksTest` :

| Mutation                          | Avant | Avec D1                             |
| --------------------------------- | ----- | ----------------------------------- |
| `strokeIndex` lu dans `distance`  | verts | 26 tests rouges, dans les 2 fichiers |
| `parTotals` toujours `null`       | verts | le cas « par OUT 37 » rouge         |

## Goals / Non-Goals

**Goals :**

- Une erreur dans la construction que l'application emploie fait rougir les tests d'Actions.

**Non-Goals :**

- Interdire `new RoundCard(…)` : `RoundCard::fromRound()`, `ImportEditorState` et `DemoRoundsSeeder` partent de valeurs déjà typées, pas d'un tableau de l'éditeur.

## Decisions

### D1. Les tests appellent `RoundCardShape::card()`, `RoundCard::fromArray()` disparaît

Chaque `RoundCard::fromArray($card)` devient `RoundCardShape::card($card)`, et l'import suit : aucun des dix fichiers n'emploie `RoundCard` autrement. Le commentaire de `RoundCard::toArray()`, « the inverse of fromArray() », nomme `RoundCardShape::card()`.

Écarté :

- **Garder `RoundCard::fromArray()` et y déplacer la conversion.** Les trois appelants de l'application changeraient aussi, et la conversion quitterait la classe qui porte les règles de validation dont elle dépend.
- **Une fonction d'aide dans `tests/Pest.php`.** Elle cacherait un appel d'une ligne et redonnerait aux tests un nom à eux.
- **Un test d'architecture contre une seconde construction.** Il ne lirait que des noms de méthodes. La méthode retirée suffit.

## Risks / Trade-offs

- [`fromArray()` déclarait la forme du tableau, `card()` accepte tout tableau] → PHPStan n'analyse pas `tests/` : aucun contrôle ne se perd. `card()` ne valide rien, donc une carte de test sans `holes` ou sans `lines` échoue toujours sur la clé absente.
- [Une case absente d'une carte de test devient `null` au lieu d'une erreur] → les contrôles de cohérence la signalent comme une case vide, sauf une distance, qui est facultative. Toutes les cartes actuelles ont leurs 18 distances ou `null`.
