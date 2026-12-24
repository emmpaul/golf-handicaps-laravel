# Design : le net d'un joueur-round calculé à un seul endroit

## Context

Voir `proposal.md` pour le besoin. Les faits ci-dessous ont été vérifiés dans le dépôt. Une ébauche de D1 à D4 côté PHP, retirée depuis, a passé PHPStan et les tests d'architecture. Dans les tests des handicaps, des rounds et de l'accueil, elle n'a fait rougir que des tests qui lisent une signature ou une forme changée.

| Fichier                | Repli sans rating                             | Handicap de jeu et net                          |
| ---------------------- | --------------------------------------------- | ----------------------------------------------- |
| `RecomputePlayerStats` | `new CourseRating(par × 10, 113)`             | aucun, il calcule le différentiel               |
| `RoundLeaderboard`     | tableau `rated: false`, par × 10, 113         | `NetRanking::rank()`                            |
| `RoundList`            | `new RatedCourse(par × 10, 113, par)`         | `NetRanking::rank()`                            |
| `VirtualMatch`         | `ratingT: null`, 113, puis par × 10 par ligne | `Whs::courseHandicap()` puis `competitionRanks()` |

- `RoundLeaderboard::rating()` et `VirtualMatch::rating()` font la même requête. `RoundDetail` appelle la première, puis redonne son résultat à `for()`.
- `RoundList` et `RecomputePlayerStats` lisent la rating par `CourseMatch::ratingOfRound`, pour plusieurs rounds en une requête.
- Les `CHECK` de `course_ratings` posent `rating_t` et `slope` ensemble. PHPStan ne le sait pas : chaque lecture teste les deux colonnes.

## Goals / Non-Goals

**Goals :**

- Un appelant donne le par et la rating de chaque joueur-round, sans connaître le repli.
- « Par de chaque round » et « sans rating » se testent sans base.

**Non-Goals :**

- Fondre les lectures de `RoundLeaderboard`, `RoundList` et `VirtualMatch` : chaque Query garde ses requêtes.

## Decisions

### D1. `CourseRating` porte le repli

```php
final readonly class CourseRating
{
    public function __construct(public int $ratingT, public int $slope) {}

    /** null sans rating confirmée : l'une des deux colonnes est nulle. */
    public static function confirmed(?int $ratingT, ?int $slope): ?self;

    /** Sans rating confirmée : le par total du round × 10 et 113. */
    public static function fallback(int $par): self;

    /** @return array{ratingT: int, slope: int} */
    public function toArray(): array;
}
```

`RecomputePlayerStats` écrit `CourseRating::confirmed(…) ?? CourseRating::fallback(array_sum($roundPars))`.

Écarté : se passer du repli pour le net, puisque `Whs::courseHandicap($index, null)` arrondit l'index et donne le même nombre. Le « sans rating » aurait alors deux définitions, une pour le différentiel et une pour le net, égales par le calcul seulement.

### D2. Chaque `NetEntry` porte son par et sa rating

```php
final readonly class NetEntry
{
    public function __construct(
        public int $gross,
        public ?int $indexBeforeT,
        public int $par,
        public ?CourseRating $rating,
    ) {}
}
```

- `NetRanking::rank(array $entries): array` perd son deuxième paramètre. Pour chaque ligne qui a un index, il prend `$entry->rating ?? CourseRating::fallback($entry->par)`, puis `Whs::courseHandicap()` avec un `RatedCourse` sur le par de la ligne. `RankedNet` ne change pas.
- `competitionRanks()` devient privée : `VirtualMatch` était son seul appelant extérieur.
- `RoundList::statsByRound()` rend `array<string, array<string, NetEntry>>`, par round puis par joueur : le par et la rating sont dans l'entrée.
- `VirtualMatch::leaderboard()` appelle `rank()`, puis garde son tri par rang, stable dans l'ordre du choix.

Écarté :

- **Un `RatedCourse` par ligne** : l'appelant devrait choisir le repli pour le construire.
- **Un appel de `rank()` par round** : le rang d'une partie virtuelle se calcule sur toutes les lignes.
- **Un test qui interdit « 113 » hors de deux fichiers** : la signature de `NetEntry` suffit, un appelant n'a plus de raison d'écrire le repli.

### D3. Une Query lit la rating confirmée d'un parcours

`App\Domain\Handicaps\Queries\ConfirmedRating::for(string $courseName, string $tees): ?CourseRating` porte la requête que `RoundLeaderboard::rating()` et `VirtualMatch::rating()` écrivaient chacune ; ces deux méthodes disparaissent. `RoundLeaderboard` et `VirtualMatch` la reçoivent par leur constructeur. Elle n'a pas d'état, donc rien ne passe d'une requête à l'autre sous Octane.

`RoundLeaderboard::for(Round $round)` perd son paramètre `$rating` et rend `array{rating: array{ratingT: int, slope: int}|null, lines: list<…>}`. `RoundDetail` y prend les deux, `LatestRound` les lignes. Les comptes de requêtes ne changent pas : une lecture de `course_ratings` par page d'un round, 7 requêtes pour l'accueil, 3 pour `VirtualMatch`.

Écarté : lire la rating par une jointure dans la requête des lignes. Elle économiserait une requête, mais un round dont aucune ligne n'a de statistiques perdrait la rating de sa page.

### D4. Une seule forme de la prop `rating`

`round.rating` et `match.rating` valent `{ ratingT, slope }`, ou `null` sans rating confirmée. `rated` disparaît : il répétait la nullité. Une partie virtuelle réunit des rounds de pars différents, donc elle n'a pas de par × 10 à envoyer. La page d'un round recevait 710 et 113 sans jamais les afficher.

- `show.tsx` écrit « SANS RATING » quand `rating` est `null`.
- `compare.tsx` écrit « sans rating (slope 113) » en toutes lettres, comme `strokes-planner.tsx`.

### D5. Tests

| Test                                                                                    | Devenir                                                                                                                                                         |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NetRankingTest`, quatre tests de `rank()`                                              | restent, avec le par et la rating dans chaque entrée                                                                                                            |
| `NetRankingTest`, trois tests de `competitionRanks()`                                   | partent : « after two tied… » attend les rangs 4, 2, 1, 2 ; « Gab (10) and Manu (174)… tied first » couvre l'ex æquo et le net nul ; « without parameter the page opens… » de `RoundComparePageTest` couvre la liste vide |
| `VirtualMatchTest`, « each line plays on the par of its own round… »                    | ses deux jeux deviennent des cas de `NetRankingTest`. Le jeu avec rating reste aussi ici : il prouve que `VirtualMatch` donne le par du round de chaque ligne       |
| `VirtualMatchTest`, « Manu has the same playing handicap and net as on the page of his round » | part : un seul calcul reste. Son jeu « only the Blue tees rated » passe dans `ConfirmedRatingTest`                                                        |
| `RoundLeaderboardTest`, `RoundPagesTest`, `RoundComparePageTest`, et les deux tests de page du front | restent, avec la nouvelle forme                                                                                                                     |

Restent sans changement : les tests du choix des joueurs-rounds, ceux du nombre de requêtes, `RecomputePlayerStatsTest`, `RoundListTest`, `HomePageTest` et `CourseHandicapTest`.

Valeurs des deux cas de `NetRankingTest`, pour Gab (74, index 1,0, par 71) puis Manu (88, index 17,4, par 72) :

| Rating     | Gab             | Manu             | Mutation : le par de la première ligne pour toutes |
| ---------- | --------------- | ---------------- | -------------------------------------------------- |
| 71,4 / 144 | 2, 72 net, 2e   | 22, 66 net, 1er  | Manu lit 23 et 65                                  |
| sans       | 1, 73 net, 2e   | 17, 71 net, 1er  | prise dans le repli seul, Manu lit 16 et 72        |

## Risks / Trade-offs

- [Une page de round gardée hors ligne avant le déploiement porte l'ancienne prop : sans rating, la page neuve écrirait « 71,0 / 113 » au lieu de « SANS RATING »] → l'ADR 0016 accepte ce mélange de versions. Il ne touche que cette mention, et la visite en ligne suivante le répare. Un code de compatibilité resterait plus longtemps que le problème.
- [Une page ouverte pendant le déploiement recevrait la nouvelle prop avec l'ancien code] → Inertia compare la version des assets et recharge la page.
- [Une erreur dans `NetRanking` touche désormais les quatre affichages] → ses tests unitaires portent chaque règle en littéraux, et chaque lecture garde un test de câblage.

## Migration Plan

Aucune migration. Déploiement par l'image habituelle ; retour arrière en annulant les commits.
