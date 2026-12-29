# Proposition : régler les points mineurs de la pull request #128

## Why

La pull request #128 (changement archivé `correct-outdated-docs`) a laissé trois points mineurs, repris par l'issue #129. Ils visent la note d'essai qui termine « Retour arrière » de `docs/deployment.md` et l'exigence qui la demande. La note est en place et l'exigence dans la spec principale : c'est là que les défauts se corrigent.

- La note demande la date et les versions d'un essai futur, l'exigence demande aussi le lieu. Un opérateur qui suit la note peut enfreindre l'exigence.
- Ni l'une ni l'autre ne demande le résultat. Un retour raté, noté « de `v0.5.0` à `v0.4.0` le 2027-01-15 », se lirait comme une preuve que la procédure marche.
- La note ne dit pas quoi faire de « Aucun essai […] n'a été consigné sur le serveur » quand un essai s'ajoute dessous : la section se contredirait.

## What Changes

- **Spec `deployment`, « Retour à l'image précédente »** : chaque essai consigné donne aussi son résultat. Le scénario de l'essai sur le serveur cite le lieu et le résultat ; deux scénarios s'ajoutent, l'essai en échec et l'essai sur la stack locale.
- **`docs/deployment.md`, fin de « Retour arrière »** : la note dit que l'essai du 2026-10-29 a réussi, demande la date, les versions, le lieu et le résultat de tout essai futur, réussi ou non, et dit quelles phrases il change.
- **Archive de `correct-outdated-docs`** : dans `proposal.md`, le résumé de l'exigence cite aussi le lieu, qu'elle demandait déjà.

Non-objectifs :

- faire l'essai du retour sur le serveur : seul le mainteneur peut le lancer ;
- demander le résultat des autres essais de la page (restauration, bascule) : hors de l'issue ;
- modifier du code, une commande ou la stack.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `deployment` : l'exigence « Retour à l'image précédente » demande en plus le résultat de chaque essai consigné.

## Impact

- **Fichiers** : `docs/deployment.md`, une ligne de la proposition archivée, et la spec `deployment` à l'archivage.
- **Application, base, image, stack** : rien ne change. Domaines touchés : aucun.
- **`CHANGELOG.md`** : aucune ligne, la pull request ne contient que de la documentation, comme la #128.
- **Accès et confidentialité** : rien ne change. « Le serveur » suffit comme lieu : aucune adresse ni nom d'hôte n'est ajouté.
- **Changements dont celui-ci dépend** : `correct-outdated-docs`, terminé et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées et aucun ne touche la spec `deployment`.
- **Retour arrière** : annuler la pull request.
