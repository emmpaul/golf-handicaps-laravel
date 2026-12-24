# Design : un propriétaire pour « même parcours » et pour l'ordre des rounds

## Context

Voir `proposal.md` pour le besoin. Les faits ci-dessous ont été vérifiés dans le dépôt ; une ébauche de D1, D2 et D4, retirée depuis, a passé PHPStan et les tests des domaines touchés.

Les copies partent de requêtes de formes différentes :

| Forme                     | Où                                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Jointure round → rating   | `RecomputePlayerStats`, `PlayerIndexComputation`, `RoundList`, `CourseOverview`                                                             |
| Filtre sur `rounds`       | `CourseRounds`, `VirtualMatch`, `VirtualMatchSuggestion`, `FindDuplicateRound`                                                              |
| Filtre sur `course_ratings` | `RoundLeaderboard`, `VirtualMatch`, `RemoveCourseRating`                                                                                  |
| Clé `distinct on`         | `KnownCourses`, `CourseOverview`, `QueueRatingLookupsCommand`                                                                               |
| Cible d'`on conflict`     | `SaveCourseRating`, `QueueCourseRatingLookup`                                                                                               |
| Plus récent d'abord       | `KnownCourses`, `LatestRound`, `RoundList`, `VirtualMatchSuggestion`, `CourseOverview`, `CourseRounds`, `PlayerHandicapHistory`, `PlayerIndexComputation` (2 fois), `PlayerStandings`, `VirtualMatch` |
| Plus ancien d'abord       | `RecomputePlayerStats`, `QueueRatingLookupsCommand`, et `FindDuplicateRound`, à date de jeu fixée                                            |

- Ces requêtes partent de `Round`, `RoundPlayer`, `PlayerRoundStat`, `Score` ou `CourseRating`, tantôt en Eloquent, tantôt après `toBase()`.
- `Rounds` dépend de `Courses` et de `Handicaps`, `Courses` dépend de `Handicaps`, et `Handicaps` d'aucun des deux.
- `lower('İ')` donne `i` dans PostgreSQL ; `mb_strtolower('İ')` donne `i` suivi d'un point combinant.
- Une recherche relancée repasse sa ligne à `pending` et garde sa rating appliquée : aucune lecture ne doit filtrer sur `status = 'confirmed'`.

## Goals / Non-Goals

**Goals :**

- Une nouvelle lecture n'a à connaître ni l'expression SQL, ni les trois colonnes du tri, ni le piège du statut.
- Une copie ajoutée plus tard fait rougir la suite.

**Non-Goals :**

- Une couche de lecture générique ou un repository : chaque Query garde sa requête.
- Une colonne générée pour la clé d'un parcours : elle demanderait une migration sans rien simplifier de plus.

## Decisions

### D1. `App\Domain\CourseMatch`

```php
final class CourseMatch
{
    /**
     * @param  literal-string  $table  rounds ou course_ratings
     * @return literal-string
     */
    public static function key(string $table): string;

    /**
     * @param  literal-string  $table
     * @return Closure(Builder): void
     */
    public static function on(string $table, string $courseName, string $tees): Closure;

    public static function ratingOfRound(JoinClause $join): void;
}
```

- `key('rounds')` rend `lower(trim(rounds.course_name)), lower(trim(rounds.tees))`. Elle sert à `distinct on`, à `order by`, à `partition by` et, avec `course_ratings`, à `on conflict (…)`, où PostgreSQL retrouve l'index unique. `on` et `ratingOfRound` s'écrivent avec elle, en comparant deux paires : `(…) = (…)`.
- `on` se branche par `->tap(CourseMatch::on('rounds', $courseName, $tees))`, la jointure par `->leftJoin('course_ratings', CourseMatch::ratingOfRound(...))`. `tap()` existe sur les deux constructeurs de requêtes et garde le type de la chaîne pour PHPStan. `Builder` est le contrat `Illuminate\Contracts\Database\Query\Builder`, que les deux implémentent.
- `literal-string` est exigé par les signatures de `whereRaw`, `selectRaw` et `orderByRaw` : une valeur venue d'une requête ne peut pas devenir un nom de table.
- Le docblock de `ratingOfRound` porte le piège du statut. L'appelant lit `rating_t` et `slope`, nuls sans rating confirmée.
- `CourseRounds` garde ses trois lectures et perd son `onCourse()` privé.
- L'index unique reste écrit dans sa migration, qui ne dépend pas du code de l'application. S'il différait de `key()`, PostgreSQL refuserait l'`on conflict` et les tests de `SaveCourseRating` échoueraient.

### D2. `App\Domain\RoundOrder`

```php
final class RoundOrder
{
    public static function latestFirst(Builder $query): void;
    public static function oldestFirst(Builder $query): void;
}
```

- Tri par `rounds.played_on`, `rounds.created_at` puis `rounds.id`, branché par `->tap(RoundOrder::latestFirst(...))` à la place exacte des trois `orderBy` : après la clé d'un `distinct on`, avant `round_players.position`.
- `FindDuplicateRound` prend `oldestFirst`. Sa date de jeu est fixée par le filtre : le doublon rendu reste le premier enregistré.
- Ne changent pas : les tris propres à une lecture, comme l'écart de jours et le tri final de `VirtualMatchSuggestion` ou le dépassement de `PlayerIndexComputation::cappedHole()`.

### D3. À la racine de `App\Domain`, en deux classes

L'issue laisse le nom et le domaine à trancher. Les deux classes vont à la racine, comme `LocalTime` : trois domaines s'en servent, et elles ne dépendent d'aucun. Une règle d'architecture ne leur permet qu'`Illuminate`.

Deux classes et non une : `PlayerHandicapHistory`, `PlayerStandings` et `LatestRound` trient sans comparer de parcours, et aucun nom juste ne couvre les deux règles.

Écarté :

- **Dans `Courses`** : `Handicaps` dépendrait de `Courses`, qui dépend déjà de `Handicaps`. L'ADR 0001 l'interdit.
- **Dans `Handicaps`** : les sens seraient respectés, mais personne n'y chercherait la définition d'un parcours.
- **Des scopes Eloquent sur `Round`**, comme `Player::withColorSlot` : plusieurs lectures partent de `RoundPlayer`, de `PlayerRoundStat` ou de `Score`, et un scope n'existe plus après `toBase()`.
- **Un domaine partagé neuf** : un dossier pour deux petites classes.

### D4. Le parcours de l'adresse se cherche en SQL

- `KnownCourses::find(string $courseName, string $tees): ?array{courseName, tees}` lit le round le plus récent du parcours, par `CourseMatch::on` et `RoundOrder::latestFirst`. Son texte est donc celui de l'entrée de la liste. Elle remplace `RoundController::knownCourse()`. Un paramètre absent donne « pas de parcours demandé », sans requête.
- `CompareRoundsRequest::stringQuery()` rend `null` pour un texte qui n'est pas de l'UTF-8 valide. Sans cette garde, PostgreSQL refuse l'octet et la page répond 500, ce que la comparaison PHP évitait.

Écarté : garder la comparaison en PHP avec une table de correspondance pour « İ ». Ce serait une dix-septième copie, à tenir d'accord avec la base.

### D5. Une nouvelle copie fait rougir la suite

Un test de `tests/Arch/ArchitectureTest.php` lit les fichiers PHP d'`app/` :

- `/lower\(trim\((?!\.\.\.)/` ne se trouve que dans `CourseMatch.php`. Le motif attrape aussi `mb_strtolower(trim(` ; la parenthèse négative laisse passer les docblocks qui écrivent `lower(trim(...))` ;
- `/orderBy(Desc)?\('(rounds\.)?played_on'/` ne se trouve que dans `RoundOrder.php`.

### D6. Tests

`tests/Feature/CourseMatchTest.php` et `tests/Feature/RoundOrderTest.php` portent les cas de chaque règle, sur la base. Dans les lectures :

| Test qui part                                                                                      | Ce qui le couvre                                                                                                   |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `PlayerIndexComputationTest`, « the rating and slope returned recompute the differential… »         | plus de copie à surveiller ; la rating relancée passe dans `CourseMatchTest` ; câblage : « the rating and slope are those of the confirmed rating… », avec un jeu de plus |
| `VirtualMatchTest`, « the course and tees are matched without case… »                               | câblage de `playerRounds()` : « a pick of a deleted round, of other tees… » ; câblage de `rating()` : « Manu has the same playing handicap and net… », avec un jeu de plus |
| `VirtualMatchTest`, « two rounds of the same day are listed by date of saving… »                    | « the add list holds every player round of the course, the latest round first… »                                    |
| `VirtualMatchSuggestionTest`, « course and tees are compared without case… »                       | « a round on other tees or another course is not suggested »                                                       |
| `VirtualMatchSuggestionTest`, « at an equal gap and on the same date the round saved last is kept » | « at an equal gap the latest round is kept »                                                                        |

Les deux jeux de plus viennent du même manque : dans ces deux fichiers, une fois les tests partis, aucun cas n'aurait en base la seule rating d'autres tees, et une lecture qui prend n'importe quelle rating passerait au vert. Chaque jeu n'a donc qu'une rating, BETHPAGE BLACK / Blue à 775 / 155, pour des rounds sur BETHPAGE BLACK / Red :

- `VirtualMatchTest` : sur le par 72, Manu garde 17 et 71 net, comme sans rating. Sans le filtre de `VirtualMatch::rating()`, il lirait 29 et 59 ;
- `PlayerIndexComputationTest` : la rating et le slope rendus restent nuls. Avec une jointure qui prend toute rating, ils seraient 775 et 155.

`VirtualMatch` appelle `CourseMatch` deux fois, et aucun des deux tests ne couvre l'autre appel : chacun se prouve séparément.

`FindDuplicateRoundTest`, « course and tees are compared without case… », est remplacé : aucun test de ce fichier ne rougit aujourd'hui si le filtre du parcours disparaît. Le nouveau cas attend qu'un autre parcours ou d'autres tees ne donnent aucun doublon.

Restent, parce qu'ils prouvent un scénario écrit ou une requête propre à la lecture : `KnownCoursesTest`, `CoursesPageTest`, `RoundPagesTest`, `RecomputePlayerStatsTest`, `SaveCourseRatingTest`, `RemoveCourseRatingTest`, `QueueCourseRatingLookupTest`, `QueueRatingLookupsCommandTest`, `CourseRatingSchemaTest`, et chaque test du nombre de requêtes.

### D7. ADR 0019

`docs/adr/0019-regles-partagees-a-la-racine-du-domaine.md` porte D3 : où va une règle que plusieurs domaines partagent, et sous quelle forme. L'ADR 0010 reste vraie et ne change pas.

## Risks / Trade-offs

- [Un tri branché au mauvais endroit d'un `distinct on` rend un autre round sans erreur] → chaque lecture garde un test à deux dates de jeu, et le remplacement se fait ligne pour ligne.
- [`(a, b) = (c, d)` au lieu de deux égalités change le plan de la requête] → PostgreSQL décompose une égalité de paires en deux égalités et emploie toujours l'index unique. Les volumes sont de quelques centaines de rounds.
- [La page Partie virtuelle fait une requête de plus] → une ligne lue, seulement quand l'adresse nomme un parcours.
- [Un round enregistré entre la lecture de la liste et celle du parcours demandé] → la page montre un parcours absent de sa liste jusqu'au prochain chargement. Une seule personne à la fois saisit ; accepté.
- [Le test de D5 lit du texte, pas du SQL : une copie écrite autrement lui échappe] → il attrape la copie par recopie, celle que l'issue décrit.

## Migration Plan

Aucune migration. Déploiement par l'image habituelle ; retour arrière en annulant les commits.
