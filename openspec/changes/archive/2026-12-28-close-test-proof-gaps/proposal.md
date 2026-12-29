# Proposition : combler les preuves manquantes des tests

## Why

Des tests sont verts sans prouver ce que leur titre annonce : mauvais joueur visé, mauvaise borne, exception avalée, scénario joué sur une classe que l'accueil n'emploie plus. Un autre peut effacer un vrai rapport de mesure, l'aide `loadConfigUnder()` laisse une trace dans l'environnement, et un en-tête annonce un mauvais chiffre (issue GitHub 89, audit du 25 décembre 2026).

Les issues 93, 95, 96 et 97 vont retirer des tests en double. Tant que ces trous existent, elles peuvent supprimer un voisin qui est la seule vraie preuve : ce changement passe avant elles.

Les douze constats ont été vérifiés dans le dépôt. Neuf sont des trous de preuve : une erreur mise exprès dans le code laisse vert le test visé (tableau de `design.md`). BUG-63, que l'issue disait seulement plausible, en fait partie. Les trois autres sont le rapport effacé, l'environnement et l'en-tête.

## What Changes

Chaque ligne nomme le constat de l'issue.

Backend :

- **BUG-58** : sans session, `/handicaps/calcul` est testé contre le score que la page montrerait vraiment, le 72 de Gab.
- **BUG-60** : le test de la photo gardée après une annulation constate que l'import était bien supprimé avant l'annulation, et n'avale plus aucune exception.
- **BUG-62** : `PerfProbeCommandTest` écrit son rapport dans un dossier temporaire, plus dans `reports/perf/`.
- **BUG-64** : le scénario « Même jour » de l'accueil est joué sur la page d'accueil.
- **BUG-65** : `loadConfigUnder()` retire une variable qui était absente, au lieu de la laisser à `null`.
- **BUG-68** : l'en-tête d'`AiPricingTest` annonce 32 400.
- **BUG-69** : la table partagée entre PHP et TypeScript gagne un cas qui distingue l'arrondi au plus proche de l'arrondi vers le haut.
- **BUG-63** : le départage des ex æquo par `id` est testé avec des joueurs insérés dans l'ordre inverse de leurs identifiants.

Frontend :

- **BUG-39** : le test de la case au par lit une case au par.
- **BUG-53** : la taille et le gris de « Index 1,0 » sont vérifiés par leurs classes exactes.
- **BUG-54** : le « 0 » en grand du meilleur joueur en mode « Écart » est vérifié.
- **BUG-55** : la règle `/build/` du service worker est vérifiée par une adresse sans point.

Non-objectifs :

- changer le code de l'application : il est correct sur les douze points ;
- retirer ou réunir des tests en double (issues 95, 96 et 97), ou retirer `RoundList::get($limit)` et ses tests (issue 93) ;
- corriger la ligne d'`ARCHITECTURE.md` qui attribue encore le dernier round à `RoundList` (issue 99) ;
- chercher d'autres trous de preuve que ceux de l'issue 89.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune : seuls les tests changent. Les exigences concernées existent déjà : `handicap-index` (scénario « Sans session » de « Page « Calcul de l'index » »), `scorecard-import` (exigence « Suppression d'un import »), `home-dashboard` (scénario « Même jour »), `match-strokes` (exigence « Handicap de jeu sur le parcours choisi », scénarios « Ligne de joueur » et « Le meilleur joueur en mode « Écart » »), `rounds` (scénario « Cases de la grille »), `visual-theme` (exigence « Couleur de joueur ») et `offline-mode` (exigence « Pages visitées gardées sur l'appareil »). Trois preuves tiennent une règle du code qu'aucun scénario n'énonce : le départage par `id` de deux joueurs créés au même instant, la photo gardée après une transaction annulée et l'exclusion de `/build/` des pages gardées. Le comportement ne change pas, les specs non plus. `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- **Code** : onze fichiers de tests, `tests/TestCase.php`, `tests/fixtures/course-handicap.json` et `CHANGELOG.md`. Rien sous `app/`, `config/`, `public/`, ni dans les composants de `resources/js`.
- **Base, routes, dépendances** : rien ne change.
- **Accès et confidentialité** : aucun comportement ne change. La preuve qu'aucun score ne sort sans session devient réelle.
- **Dépendances** : aucune. Les changements ouverts (`issue-factory`, `lost-writes-and-hidden-menu`, `virtual-match`, `isolate-demo-round-draws`) sont terminés et n'attendent que leur archivage.
- **Retour arrière** : annuler la pull request. Les trous reviennent, l'application ne bouge pas.
