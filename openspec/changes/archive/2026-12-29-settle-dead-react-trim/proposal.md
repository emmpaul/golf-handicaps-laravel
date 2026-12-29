# Proposition : régler les points mineurs de la pull request #118

## Why

La pull request #118 (changement archivé `remove-dead-react-and-merge-duplicates`) a laissé six points mineurs, repris par l'issue #119. Relus dans le dépôt, trois sont déjà réglés par le code fusionné. Il reste :

- trois types exportés que personne n'importe, `ImportStatus`, `GridRow` et `TotalRow`. La pull request, qui retirait ce genre d'exports, a elle-même créé ceux-ci. Un `export` annonce un lecteur ailleurs : une session le cherche avant de toucher au type, et `make check` ne signale pas ce cas ;
- la carte du skill `verify-golf-handicaps` demande un import avec une distance de 1200, sans dire comment l'obtenir. Aucun import de démonstration n'en a. Cet état est la seule preuve à l'écran du scénario « Case déjà en erreur à l'ouverture » de `visual-theme`.

## What Changes

- **`components/import/import-list.tsx`** : `ImportStatus` perd son `export`.
- **`components/round-editor/score-grid.tsx`** : `GridRow` et `TotalRow` perdent leur `export`. Celui de `GridRows`, que `round-editor.tsx` importe, reste.
- **Carte du skill, `features/rounds.md`** : la preuve d'une case déjà en erreur dit comment préparer l'import, par une correction enregistrée puis un rechargement.
- **`CHANGELOG.md`** : une ligne pour les types, une pour la carte.

Points de l'issue sans modification à faire (design, « Context » et D3) : les quatre commentaires de la tâche 4.6, le rappel DO47 de la tâche 4.5, et les cinq textes devenus faux des tâches 3.1, 3.5 et 4.3. Le code fusionné est celui que l'issue demande ; seules les tâches archivées restaient imprécises.

Non-objectifs :

- retirer les autres `export` sans lecteur de `resources/js`, antérieurs à la pull request #118 ;
- ajouter un outil qui les détecte : ce serait une dépendance de plus ;
- ajouter un import en erreur au jeu de démonstration ;
- réécrire les tâches archivées, faites et cochées.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune : aucun comportement ne change. `visual-theme` et `rounds` décrivent déjà la case en erreur à l'ouverture, et `browser-verification` la carte. `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- **Code** : trois mots `export` dans deux fichiers. Le JavaScript livré est le même, puisque les types disparaissent à la compilation.
- **Documentation** : `.ai/skills/verify-golf-handicaps/features/rounds.md` et `CHANGELOG.md`.
- **Base, routes, paquets, production** : rien ne change.
- **Accès et confidentialité** : rien ne change. L'écran d'un import exige toujours la session du code d'accès. La passe navigateur se fait sur le jeu de démonstration, données locales mises à l'abri.
- **Changements dont celui-ci dépend** : `remove-dead-react-and-merge-duplicates`, terminé et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées.
- **Retour arrière** : annuler la pull request. Aucune donnée ne change.
