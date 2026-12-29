# Design

## Context

Le motif et le périmètre sont dans `proposal.md`. Le changement complet a été essayé dans une copie jetable partie de ce4c118. Ce que l'essai a montré :

| Fait | Preuve |
| --- | --- |
| Les pages reçoivent les mêmes données | props Inertia de 47 adresses, même base, code d'avant puis d'après : seules `name` (partagée) et `source` (page Parcours) disparaissent |
| La démonstration écrit les mêmes données | même empreinte des rounds, trous, scores, statistiques et ratings avant et après |
| « Même jour » est prouvé sur `LatestRound` | `HomePageTest` échoue si `LatestRound` trie par la seule date de jeu, ou sans `created_at` |
| Des statistiques absentes passent inaperçues aujourd'hui | le test « Statistiques absentes » échoue sur le code actuel, qui répond 200 |
| `down()` n'a pas besoin de `dropUnique` | après `migrate:rollback` de cette migration, `imports` n'a plus ni la colonne ni son index unique |
| Les commandes `golf:*` ne dépendent pas de `routes/console.php` | `artisan list golf` les donne toutes sans ce fichier : `Application::configure()` lit déjà `app/Console/Commands` |

## Goals / Non-Goals

**Goals :**

- Chaque méthode, paramètre et constante cité a un appelant en production, ou part.
- Une règle écrite deux fois n'a plus qu'une source, là où l'issue la cite.

**Non-Goals :**

- Un test qui vérifie l'absence d'un fichier ou d'une méthode : il ne prouverait aucun comportement.
- Un helper « entier ou null » partagé (X-doublons-semantiques-12) : une classe fourre-tout à la racine du domaine, que l'ADR 0019 refuse.

## Decisions

### D1. Brut de la liste : `player_round_stats`, sans repli

Décision du mainteneur : chaque joueur d'un round a toujours ses statistiques. `RoundList::get()` perd la requête sur `scores` et lit `$stats[$round->id][$line->player_id]->gross`. Le défaut `0`, le `?? []` et le filtre `isset` de `netWinners()` partent : un repli cacherait l'oubli d'un recalcul.

`netWinners()` reçoit tout `$stats` et y cherche chaque ligne. Lui passer `$stats[$round->id]` ferait échouer un round sans aucune ligne, que des tests fabriquent (`PendingImportsShareTest`).

La liste passe de cinq à quatre requêtes ; avec le compte des imports à vérifier, `/rounds` passe de six à cinq.

L'ADR 0010 gagne la garantie : toute écriture d'un round remplit les statistiques de ses joueurs dans sa transaction, les lectures s'y fient sans repli, et `golf:recompute-stats` répare une base où elles manquent. Pas de nouvelle ADR : c'est la même décision, énoncée.

- *Garder la somme des scores* : deux sources pour un même nombre.
- *Une contrainte en base* : « une ligne a ses statistiques » demanderait un déclencheur différé, pour un cas qu'aucun chemin ne produit.

### D2. Points « À trancher »

| Point | Décision |
| --- | --- |
| X-code-mort-php-14, `playingHandicap()` | Supprimée, `$course` non nullable. `NetRanking` passe déjà `CourseRating::fallback()`. `course-handicap.json` garde tous ses cas : Vitest les lit tous, Pest les quatre qui ont une rating |
| L04-2, toast de succès | Un helper dans `Controller` (D3) |
| X-code-mort-php-18, requêtes vides | Supprimées, `RoundCardRequest` devient concrète. `StoreImportedRoundRequest` reste : elle surcharge `withReading()` |
| X-doublons-semantiques-7, `RoundDetail` | Lit `RoundCard::fromRound($round)` (D4) |
| X-doublons-semantiques-18, `out` / `in` / `total` | `RoundCardShape::totals()` devient publique et remplace celle d'`ImportEditorState`. La troisième copie est partie avec l'import SQLite, et la réserve de l'issue avec elle |
| X-doublons-semantiques-10, ordre des joueurs | `orderBy('players.id')` part des trois Queries : l'index unique sur `lower(name)` interdit l'égalité. Pas de portée `orderedByName()` pour une ligne |
| L11-2, brut lu deux fois | Tranché par le mainteneur (D1) |

### D3. Toast de succès : `Controller::withSuccessToast()`

L04-2 et L04-3 s'excluent : l'un remplit `Controller`, l'autre la supprime. Le helper l'emporte, parce qu'il règle les deux : la classe de base n'est plus vide.

`protected function withSuccessToast(RedirectResponse $redirect, string $message): RedirectResponse` pose le flash et rend la redirection. Il remplace `SavesRoundCards::saved()`, `CourseRatingLookupController::back()` et les quatre appels directs. `SavesRoundCards` ne garde que le contrôle de doublon. Le toast d'erreur reste dans `bootstrap/app.php`.

### D4. `RoundDetail` : types élargis

`RoundCard` déclare `par`, `strokeIndex` et les coups `int|null`, parce qu'une carte en saisie peut être incomplète. Le type de retour de `RoundDetail::for()` suit : `list<Hole>`, importé de `RoundCard` par `@phpstan-import-type`, et `strokes: list<int|null>`. Un `@var` forcerait le type sans preuve. Le contrat de la page ne change pas : un round enregistré n'a pas de case vide.

`sortBy('hole')` part de `RoundCard::fromRound()` : la relation `scores` trie déjà par trou.

### D5. Constats appliqués autrement que proposé

- **X-code-mort-php-10** : écarté, une spec exige l'état (`proposal.md`).
- **L06-4** : `isFresh()` est supprimée. Le healthcheck ne l'appelle pas : il démarrerait le cadriciel toutes les 30 s.
- **L07-1** : `$provisional` part de `HandicapIndex`. `PlayerStandings::PROVISIONAL_BELOW` reste la seule source, et les tests des pages Joueurs, Handicaps et accueil la gardent.
- **L05-6** : seules partent les notes que le code redit. « Image » et « Effort » restent. « Call » se réduit au délai par défaut de 60 s, qui explique le `timeout: 90`.
- **L07-3** : `RecomputePlayerStats::handle()` prend `array`, annoté `array<string>`. Larastan refuse `list<string>` aux deux appelants qui passent `pluck()->all()`.
- **L05-7** : `ReadingFailure` est déjà importée par `LookUpCourseRating`, qui s'en sert pour une autre note.
- **L09-4** : `Import::$created_at` devient non nul dans le docblock. Chaque import est écrit par Eloquent, qui le remplit.

## Risks / Trade-offs

- [Un round de production sans statistiques rendrait `/rounds` inutilisable] → Le service `migrate` lance `golf:recompute-stats` à chaque déploiement, avant `web` : la garantie est vraie au démarrage. Les écritures la gardent ensuite.
- [Une correction qui change de joueur, ou la suppression d'un round, entre la lecture des rounds et celle des statistiques donne une erreur 500] → Quelques millisecondes, pour un groupe d'amis ; recharger suffit. Aujourd'hui, le même croisement affiche un brut de 0.
- [Une future écriture oublie le recalcul] → La page échoue aussitôt, au lieu d'un gagnant qui manque sans bruit. L'ADR 0010 le dit.
- [Un retrait casse un appelant] → Larastan au niveau 8 et `vp check` contrôlent les types ; la tâche 6.1 compare les données des pages.
