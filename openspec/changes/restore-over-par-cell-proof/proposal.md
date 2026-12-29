# Proposition : rétablir la preuve de la case au-dessus du par

## Why

La pull request 108 (changement archivé `close-test-proof-gaps`) a laissé deux points mineurs, repris par l'issue GitHub 109 :

- plus aucun test ne lit la case d'un score au-dessus du par dans l'éditeur de round. Un bogey peint comme un score sous le par laisserait la suite entière verte ;
- la proposition archivée affirme que « les scénarios concernés existent déjà », ce qui est inexact. Un relecteur croirait adossées à un scénario des preuves qui tiennent une règle du code.

Les deux points ont été vérifiés dans le dépôt. Avec `strokes !== holePar` au lieu de `strokes < holePar` dans `scoreClass` (`score-grid.tsx`), les 1360 tests du frontend passent. Avec l'attente rétablie, le test visé rougit.

## What Changes

- **Test de l'éditeur de round** : le test qui lit une case sous le par et une case au par lit de nouveau une case au-dessus du par, le 5 de Gab au trou 2, par 4. Son titre le dit, et la mutation attrapée est nommée au-dessus.
- **Proposition archivée `close-test-proof-gaps`** : la phrase inexacte de « Modified Capabilities » est remplacée par le texte de l'issue. Il distingue les exigences des scénarios, ajoute `visual-theme` et nomme les trois preuves qu'aucun scénario n'énonce.
- **`CHANGELOG.md`** : une ligne pour le test.

Non-objectifs :

- changer le code de l'application : `scoreClass` est correct ;
- ajouter un scénario aux specs pour le départage par `id`, la photo gardée après une transaction annulée ou l'exclusion de `/build/` ;
- réécrire le reste de l'archive, ou un autre changement archivé ;
- chercher d'autres trous de preuve.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune : aucun comportement ne change. Le test rétabli tient l'exigence de `rounds` dont le scénario « Cases de la grille » réserve le fond et la bordure rouges à « une case de score sous le par ». `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- **Code** : `resources/js/components/round-editor/round-editor.test.tsx` et `CHANGELOG.md`. Aucun fichier de production.
- **Documentation** : `openspec/changes/archive/2026-12-28-close-test-proof-gaps/proposal.md`, une phrase.
- **Base, routes, paquets** : rien ne change.
- **Accès et confidentialité** : rien ne change. Le test emploie la carte de référence déjà versionnée.
- **Changements dont celui-ci dépend** : `close-test-proof-gaps` et `remove-duplicate-component-tests`, terminés et archivés. Les changements ouverts (`issue-factory`, `lost-writes-and-hidden-menu`, `virtual-match`, `isolate-demo-round-draws`) sont terminés et n'attendent que leur archivage.
- **Retour arrière** : annuler la pull request. Le trou de preuve et la phrase inexacte reviennent, l'application ne bouge pas.
