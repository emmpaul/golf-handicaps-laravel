# Proposition : régler les points mineurs de la pull request #112

## Why

La pull request #112 (changement archivé `trim-root-and-build-files`) a laissé trois points mineurs, repris par l'issue #113 :

- la spec `app-version` affirme que l'archive des sources de la version 0.5.0 contient `CHANGELOG.md`. C'est faux : le tag `v0.5.0` porte encore la règle qui l'exclut, et une archive suit les règles de son tag ;
- aucune ADR n'explique pourquoi `pint.json`, `public/.htaccess`, `.npmrc` et les crochets de `create-project` sont absents, ni pourquoi des réglages égaux au défaut restent. Une mise à jour du squelette peut remettre les premiers, un nettoyage retirer les seconds ;
- la preuve de l'activation du service worker reste verte quand cette activation est cassée, car le navigateur de la passe garde le service worker d'une passe précédente.

## What Changes

- **Spec `app-version`** : l'obligation vise toute version publiée après la 0.5.0, et le scénario prend la 0.6.0 pour exemple.
- **ADR 0005** : une puce étend la règle de `config/` à la racine, au build, à la stack et à la CI. Elle nomme ce qui est parti et ce qui reste exprès.
- **Design archivé de `trim-root-and-build-files`** : la première phrase de D8, « Aucune décision d'architecture n'est prise », renvoie désormais à l'ADR 0005.
- **Carte du skill `verify-golf-handicaps`** : `access.md` dit comment prouver que le service worker prend en main la première page ouverte, en partant d'un navigateur sans service worker ni cache. La preuve est refaite ainsi.
- **`CHANGELOG.md`** : une ligne pour la carte.

Non-objectifs :

- republier la 0.5.0 ou déplacer son tag ;
- changer `public/sw.js`, dont l'activation est correcte (design, « Context ») ;
- réécrire la tâche 6.2 archivée : elle dit ce qui a été fait à sa date (design D3) ;
- retirer ou ajouter un réglage : l'ADR décrit l'état présent.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `app-version` : l'exigence « Journal des changements » ne vise que les archives des versions publiées après la 0.5.0.

## Impact

- **Documentation** : `docs/adr/0005-ecarts-au-squelette.md`, `.ai/skills/verify-golf-handicaps/features/access.md`, le `design.md` archivé et `CHANGELOG.md`. L'index des ADR ne change pas.
- **Code, base, routes, dépendances, production** : rien ne change.
- **Accès et confidentialité** : rien ne change. La preuve n'ouvre que `/offline.html` et `/login`, sans session.
- **Changements dont celui-ci dépend** : `trim-root-and-build-files` et `drop-default-config-blocks`, terminés et archivés. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées et ne touchent pas `app-version`.
- **Retour arrière** : annuler la pull request. Aucune donnée ne change.
