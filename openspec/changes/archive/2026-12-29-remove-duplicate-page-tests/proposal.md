# Proposition : retirer les tests de pages React en double

## Why

Les tests de `resources/js/tests/pages` répètent des scénarios déjà prouvés à côté, recopient leurs données et leurs aides, et posent des bouchons sans effet. Chaque changement de page se paie plusieurs fois (issue GitHub 96, audit du 25 décembre 2026).

Le moment est bon : les issues 89, qui comble les trous de preuve, et 94, qui retire le code React mort, sont fermées. Les voisins qui restent prouvent ce que leur titre annonce.

Le changement entier a été essayé dans une copie du dépôt : les mutations du tableau de `design.md` y rougissent un test gardé. La suite passe de 1384 à 1379 tests et la couverture de `resources/js` ne bouge pas.

## What Changes

Seuls les tests changent. Chaque ligne nomme les constats de l'issue.

**Une seule copie de chaque aide**, dans `resources/js/tests/` :

- la rangée du haut d'une page, `topRow()` (L42-2) ;
- les attentes affichées, `waits()` (X-tests-ts-11) ;
- le parcours connu de référence et les sept lignes de règle (X-tests-ts-12) ;
- le bouchon Inertia de `/rounds/new`, que `rounds-editor-pages.test.tsx` appelle enfin (X-tests-ts-8).

**Aides déjà là, appelées au lieu d'être recopiées** : L37-7, L37-8, L37-10, L38-2, L39-5, L40-6, L40-7, L40-8, L41-1, L43-7.

**Tests retirés**, car un voisin rougit sous la même mutation : L37-1, L37-3, L39-1, L42-5, et L38-1 avec X-tests-ts-3, dont la preuve passe dans `app-nav.test.tsx` (design D2).

**Assertions en double ou sans effet, retirées ou simplifiées** : L37-2, L37-4, L37-5, L37-6, L38-9, L39-2, L39-3, L40-2, L40-3, L41-6, L41-7, L41-8, L43-2, L43-5.

**Bouchons, réglages et options sans effet retirés** : L37-9, L40-10, L41-3, L41-4, L41-5, L42-3, L42-4.

**Commentaires corrigés** : L38-3, L41-10, L42-7, L43-8.

**Gardés**, comme le demande la contre-vérification de l'issue :

- de L37-6, les trois comparaisons du nom et du lieu SGT, qui prouvent deux éléments séparés ;
- de L40-2, les boutons désactivés de la relance et de la suppression, seuls à exiger l'attribut `disabled` ;
- de L41-6, le texte visible « Ajouter l’alias » ; de L41-7, la croix cherchée dans sa pastille ; de L43-5, le message sans parcours ;
- de X-tests-ts-12, le parcours « Bethpage Black » de `round-editor.test.tsx` et les identifiants de `players.test.tsx` ;
- de X-tests-ts-8, le bouchon Inertia des neuf autres pages, chacune à sa propre adresse ;
- de X-tests-ts-11, `cell()`, qui ne nomme qu'une expression.

Non-objectifs :

- changer le code de l'application ;
- retirer les doublons des tests de composants et de `lib` (issue 97) : seules leurs copies des quatre aides ci-dessus partent ;
- prouver que la page ne recalcule pas la moyenne de l'étape 05 : ce trou, relevé par L38-3, existe déjà (design D3) ;
- ajouter un outil de couverture au projet (design D5).

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune : aucun comportement ne change, et chaque scénario de spec touché garde un test. `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- **Code** : 23 fichiers de test ou d'aide sous `resources/js`, dont deux nouveaux, `tests/top-row.ts` et `tests/rule-texts.ts`, et `CHANGELOG.md`. À l'essai, 199 lignes ajoutées et 581 retirées. Rien dans les composants, les pages, `app/` ni la configuration.
- **Base, routes, paquets** : rien ne change.
- **Accès et confidentialité** : aucun comportement ne change. Les tests n'emploient que les données de référence déjà versionnées.
- **Changements dont celui-ci dépend** : `close-test-proof-gaps` (issue 89) et `remove-dead-react-and-merge-duplicates` (issue 94), terminés et archivés. Les changements ouverts (`issue-factory`, `lost-writes-and-hidden-menu`, `virtual-match`, `isolate-demo-round-draws`) sont terminés et n'attendent que leur archivage.
- **Suite** : l'issue 97 réutilise ces aides ; son constat L30-7 (parcours connu) sera déjà réglé.
- **Retour arrière** : annuler la pull request. Les doublons reviennent, l'application ne bouge pas.
