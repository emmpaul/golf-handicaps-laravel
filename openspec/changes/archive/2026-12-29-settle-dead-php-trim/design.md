# Design

## Context

Voir `proposal.md` pour le besoin. Faits vérifiés dans le dépôt le 2026-12-29, les deux premiers par un essai annulé ensuite :

| Point de l'issue #117 | État |
| --- | --- |
| Import enregistré | Avec un `SaveImportedRound` qui contrôle et écrit la carte lui-même, sans `CreateRound`, toute la suite Pest reste verte. Seul le test de D1 échoue : `/rounds` répond 500. |
| Suppression pendant la lecture | Un round supprimé après la lecture de ses lignes et avant celle des statistiques donne une erreur 500 (« Undefined array key »). |
| Calcul pur | `Whs` n'a plus `playingHandicap()`, et `courseHandicap()` exige une rating. `NetRanking` calcule le handicap de jeu et passe `CourseRating::fallback()` sans rating. `resources/js/lib/strokes.ts` garde les deux cas de Next. |
| `WorkerHeartbeat` | Déjà réglé avant la fusion de la pull request #116 : « The container healthcheck reads this file in plain PHP: the worker is healthy below 300 seconds. » `git grep -n "same 300 second" -- app` ne renvoie rien. |

## Goals / Non-Goals

**Goals :**

- Le chemin de l'import est tenu par un test qui lit la page, pas la table.
- Chaque phrase corrigée est vraie aujourd'hui et se vérifie par une commande.

**Non-Goals :**

- Un test du croisement avec une suppression : il figerait une erreur acceptée, pas un comportement voulu.

## Decisions

### D1. Un test par la page, dans `SaveImportedRoundTest.php`

Le test enregistre l'import par `POST /imports/{import}/round`, puis lit `rounds.0.players` sur `/rounds`. Les deux lignes vont à Gab et à Manu, comme dans le scénario.

Il passe dès son écriture, puisque le comportement existe. Sa preuve est donc une mutation : dans `SaveImportedRound`, `RoundCardChecks::ensureCoherent()` puis `RoundCardWriter::write()` à la place de `CreateRound`.

- *Ajouter la lecture à `saveReferenceRoundOverHttp()`* : ses deux tests portent sur la photo, les alias et le plafond de l'IA. Un échec n'y nommerait pas la règle.
- *Remplacer `grossByName()` par une lecture des statistiques* : elle vérifie les coups écrits, une autre règle.

### D2. Texte de « Calcul pur »

Dans l'ADR 0010, la première phrase de la puce devient :

> - **Calcul pur.** `App\Domain\Handicaps\Whs` donne le score ajusté, le différentiel, l'index et le handicap de parcours. `NetRanking` en tire le handicap de jeu, sur `CourseRating::fallback()` sans rating, puis le net et le rang de compétition. Leurs formules viennent de `handicap.ts` et `strokes.ts` de Next, sur des valeurs `final readonly` (`CourseRating`, `RatedCourse`, `RoundDifferential`, `HandicapIndex`, `NetEntry`). Sans rating, `resources/js/lib/strokes.ts` arrondit l'index, comme Next, et donne le même nombre.

La phrase sur la règle d'architecture reste. Dans `ARCHITECTURE.md`, « Calcul pur », seul le début change ; `NetRanking` y est déjà bien décrit :

> - Calcul pur : `App\Domain\Handicaps\Whs` (score ajusté, différentiel, index, handicap de parcours) et `NetRanking`, aux formules reprises de `handicap.ts` et `strokes.ts` de Next, sur des valeurs `final readonly` (…)

Dans `Whs.php`, le début du docblock de la classe devient :

```php
/**
 * The WHS-inspired computation of the Next.js application (src/domain/handicap.ts and the
 * course handicap of src/domain/strokes.ts): pure, without base nor framework. The course
 * handicap always takes a rating: without a confirmed one, NetRanking passes the fallback.
```

La suite (« Differentials and indexes are integer tenths… ») ne change pas.

Deux écarts avec le texte de l'issue. Elle propose « Seul strokes.ts garde playingHandicap() » : `NetRanking` a une méthode privée du même nom, donc le texte dit ce que `strokes.ts` calcule. Elle ne cite pas `Whs.php` : son commentaire contredirait les deux textes corrigés.

Pas de nouvelle ADR : la décision reste la même, sa description devient juste.

### D3. Le risque se corrige dans le design archivé

Dans les risques de `openspec/changes/archive/2026-12-29-remove-dead-php-and-merge-duplicates/design.md`, le début du deuxième devient :

> - [Une correction qui change de joueur, ou la suppression d'un round, entre la lecture des rounds et celle des statistiques donne une erreur 500]

L'atténuation reste la même. Le projet corrige une archive quand une de ses phrases était inexacte à sa date (`settle-root-and-build-trim`, D2) : c'est le cas, et l'issue le demande. Les tâches archivées 1.3, 3.1 et 5.2 restent telles quelles : y ajouter une preuve dirait faite une vérification qui ne l'a pas été.

### D4. Pas de passe navigateur

Aucune page, aucun style, aucun texte affiché ne change. Le test de D1 lit les données que la page reçoit.

## Risks / Trade-offs

- [La mutation de `SaveImportedRound` reste dans l'arbre] → la tâche 1.2 la retire et le prouve par `git diff -- app`.
