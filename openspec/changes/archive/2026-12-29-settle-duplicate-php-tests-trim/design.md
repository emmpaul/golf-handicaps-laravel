# Design

## Context

Voir `proposal.md` pour le besoin. État des points de l'issue #121, vérifié dans le dépôt le 2026-12-29 :

| Point | État |
| --- | --- |
| Justification de D2 | À faire dans le design archivé, voir D2. |
| En-têtes de `HandicapsPageTest`, `StrokesPageTest`, `HomePageTest` (deux points) | Déjà réglé : ils renvoient à `AccessTest`. Il reste à nommer les scénarios dans `AccessTest`, voir D1. |
| En-tête de `PendingImportsTest` (même point que `StrokesPageTest`) | Déjà réglé : « Rien à vérifier » en est parti. Il reste à le nommer dans `PendingImportsShareTest`, voir D1. |
| Preuves entre sessions, tâches 4.1 et 4.2 | Sans suite : les tâches sont faites et archivées, voir D3. |
| Titre du test de `FactoryDiscoveryTest` | Déjà réglé : « the history factory needs no other preparation ». |

Mutations jouées sur toute la suite Pest (951 tests), puis annulées :

| Mutation | Tests rouges |
| --- | --- |
| Toutes les redirections de `RequirePasscode` portent « Gab Manu 72 BETHPAGE BLACK » | `IndexComputationPageTest` et `RoundComparePageTest`, un test chacun |
| Toutes portent « BETHPAGE BLACK » seul | `RoundComparePageTest` |
| Seules celles de `/`, `/handicaps` et `/strokes` portent « Gab Manu 72 BETHPAGE BLACK » | aucun |
| `PendingImports::count()` rend un de trop | les deux tests de `PendingImportsShareTest` qui lisent le nombre, `PendingImportsTest`, `HomePageTest` |

La troisième et la quatrième ont été jouées ensemble ; tous les échecs portent sur le compte des imports.

## Goals / Non-Goals

**Goals :**

- Chercher le nom d'un scénario déplacé mène au test qui le prouve.
- Le design archivé dit ce qui n'est plus attrapé.

**Non-Goals :**

- Un test qui vérifie que les en-têtes citent les scénarios.

## Decisions

### D1. Les scénarios nommés là où ils sont prouvés

Dans `AccessTest.php`, juste au-dessus de « a page without a session redirects to the login page » :

```php
// « Sans session » of home-dashboard (« Accueil protégé », /), handicap-index (« Un joueur à la
// fois sur la page Handicaps », /handicaps) and match-strokes (« Page Coups protégée et sans
// écriture », /strokes): the redirection of each address. The answer without the data of the
// group is proved for every address at once, since RequirePasscode builds one redirection, by
// IndexComputationPageTest (names, score) and RoundComparePageTest (names, course).
```

Juste au-dessus de « a sub-address of a section without its own page answers 404 » :

```php
// « Sous-adresse inconnue » of handicap-index (« Un joueur à la fois sur la page Handicaps ») and
// match-strokes (« Page Coups protégée et sans écriture »).
```

Dans l'en-tête de `PendingImportsShareTest.php`, un paragraphe entre celui de la spec et « Mutations that turn these tests red » :

```php
 * Spec home-dashboard, « Imports à vérifier »: « Rien à vérifier », for the number the row reads:
 * a saved import does not count, and the number is 0 without import. home.test.tsx proves that the
 * row is hidden at 0.
```

Le commentaire d'`AccessTest` dit aussi où est prouvée l'autre moitié de « Sans session ». Sans cela, il annoncerait plus que ce que le test vérifie. `PendingImportsShareTest` a la même limite : la rangée absente se prouve dans `resources/js/tests/pages/home.test.tsx`, « shows no imports row at 0… ».

- *Tout mettre dans l'en-tête d'`AccessTest`* : le fichier commente déjà par jeu les scénarios d'`app-shell`, et l'issue demande « au-dessus des deux jeux ».

### D2. La justification se corrige dans le design archivé

Le projet corrige une archive quand une de ses phrases était inexacte à sa date (`settle-dead-php-trim`, D3). C'est le cas. Dans D2 de `openspec/changes/archive/2026-12-29-remove-duplicate-php-tests/design.md`, le dernier paragraphe (« `IndexComputationPageTest` garde ses attentes […] pour cette page. ») devient :

> `IndexComputationPageTest` garde ses attentes sur les noms et le score. Les scénarios « Sans session » de `/`, `/handicaps` et `/strokes` exigent aussi une réponse sans donnée du groupe. `RequirePasscode` construit la même redirection pour toutes les adresses : `IndexComputationPageTest`, pour les noms et le score, et `RoundComparePageTest`, pour les noms et le parcours, prouvent donc cette moitié pour toutes, et `AccessTest` prouve la redirection de chacune. Une fuite propre à une seule de ces adresses n'est plus attrapée, ce qui est accepté.

Un écart avec le texte de l'issue : il ne cite qu'`IndexComputationPageTest`, qui ne cherche pas de nom de parcours, alors que `/` et `/strokes` l'exigent. La deuxième mutation du tableau le montre, et `RoundComparePageTest` l'attrape.

La phrase de la proposition archivée, « chaque scénario de spec touché garde un test », reste : elle est vraie avec cette explication.

### D3. Les tâches archivées restent telles quelles

L'issue propose d'ajouter des consignes aux tâches 2.1, 2.2, 2.7, 3.7, 4.1 et 4.2. Elle a été écrite avant leur archivage. Y ajouter des consignes après coup dirait suivi un texte qui n'existait pas ; `settle-dead-react-trim` (D3) a tranché de même. Le fichier `preuves.md` et les relevés de couverture n'existent pas et ne servent plus : le bilan de la vérification est dans la description de la pull request #120.

### D4. Ni ADR, ni passe navigateur

Aucune décision d'architecture. Aucune page, aucun style, aucun texte affiché ne change.

## Risks / Trade-offs

- [Une fuite de données limitée à `/`, `/handicaps` ou `/strokes` passe inaperçue] → accepté par l'issue : il faudrait une exception par adresse dans `RequirePasscode`, qui n'en a aucune.
- [Un scénario renommé laisse un commentaire faux] → déjà vrai de tous les en-têtes de test du dépôt.
