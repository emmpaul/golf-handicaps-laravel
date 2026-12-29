# Proposition : régler les points mineurs de la pull request #124

## Why

La pull request #124 (changement archivé `remove-duplicate-component-tests`) a laissé cinq points mineurs, repris par l'issue #125. Relus dans le dépôt, ils laissent trois textes faux :

- `DESIGN.md` dit que `theme-contrast.test.ts` compare aux hex du tableau des couleurs. Il n'en compare plus que trois, et trois alias : un lecteur croit les quinze autres hex gardés par un test ;
- le commentaire de `declarations()`, l'aide partagée qui lit les feuilles de styles, dit les règles imbriquées écartées. Elle garde leurs déclarations, et un prochain test qui s'y fierait lirait de fausses valeurs ;
- la proposition et le design archivés disent que chaque test est parti parce qu'un voisin rougit sous la même mutation. Deux tests sont partis sans voisin.

## What Changes

- **`DESIGN.md`, « Garde-fous »** : la ligne de `theme-contrast.test.ts` nomme les trois jetons et les trois alias comparés en hex, et renvoie à `theme-tokens.test.ts` pour les autres.
- **`resources/js/tests/css.ts`** : le commentaire de `declarations()` dit que le bloc ne doit pas contenir de règle imbriquée, et pourquoi. Le code de l'aide ne change pas.
- **Archive de `remove-duplicate-component-tests`** : `proposal.md` et `design.md` disent pourquoi L36-1 et X-tests-ts-2 sont partis sans voisin ; `design.md` gagne la mutation de L36-5 et corrige la description de `css.ts`.
- **`CHANGELOG.md`** : deux lignes.

Point de l'issue sans modification à faire (design D4) : les consignes et les tâches archivées 3.5, 3.6, 4.2 et 4.3.

Non-objectifs :

- remettre les tests retirés, ou les hex retirés du tableau de `theme-contrast.test.ts` ;
- changer le code de `declarations()`, ou lui écrire un test ;
- changer la façon dont les sessions du pipeline se transmettent leurs preuves.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune : aucun comportement ne change. `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- **Documentation** : une ligne de `DESIGN.md`, deux fichiers archivés et `CHANGELOG.md`.
- **Tests** : un commentaire. Le nombre de tests ne change pas.
- **Code, base, routes, paquets, production** : rien ne change.
- **Accès et confidentialité** : rien ne change.
- **Changements dont celui-ci dépend** : `remove-duplicate-component-tests`, terminé et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées.
- **Retour arrière** : annuler la pull request. Aucune donnée ne change.
