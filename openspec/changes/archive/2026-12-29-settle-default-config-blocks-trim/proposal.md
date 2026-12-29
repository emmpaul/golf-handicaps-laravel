# Proposition : régler les points mineurs de la pull request #133

## Why

La pull request #133 (changement archivé `drop-default-config-blocks`) a laissé trois points mineurs, repris par l'issue #134 :

- **Un arrêt de Vite passe inaperçu.** Si Vite s'arrête pendant une passe navigateur qui demande `make dev`, l'agent finit le parcours sur les assets compilés, ou sur une page sans assets, et croit avoir prouvé le scénario. Le mode d'emploi ne lui demande jamais de vérifier que Vite répond encore.
- **Une montée de version de Laravel peut changer un réglage en silence.** `config/` n'écrit plus les valeurs égales au défaut. L'ADR 0005 demande de comparer la configuration chargée seulement quand on retire un réglage, pas quand Laravel change de version.
- **Un scénario n'a jamais été joué.** « Autre point en échec pendant le développement » est dans la spec, mais aucune tâche ne le prouvait. La pull request #133 le dit « non vérifié en conditions réelles ».

## What Changes

- **Spec `browser-verification`, « Vérification avec le serveur de développement »** : le mode d'emploi dit comment vérifier, à la fin du parcours, que Vite répond encore. Un scénario s'ajoute pour un Vite arrêté pendant le parcours.
- **Skill `verify-golf-handicaps`, section « Dev server »** : une même commande dit que Vite répond, avant le parcours et à la fin. Si elle échoue à la fin, l'agent relance `make dev` et refait le parcours.
- **ADR 0005** : la comparaison des relevés `config:show` se fait aussi à chaque montée de version de Laravel.
- **Design archivé de `drop-default-config-blocks`** : un risque disait que la pile de fumée montrerait un défaut changé ; c'est faux pour la table des migrations, et la phrase est corrigée (design D3).
- **Passe navigateur de ce changement** : elle joue le scénario jamais prouvé, et les deux façons dont Vite peut s'arrêter.
- **`CHANGELOG.md`** : deux lignes sous `### Changed`.

Non-objectifs :

- changer ce que `drive doctor` vérifie, son message ou son code de sortie (design D1) ;
- modifier les tâches et les décisions archivées de `drop-default-config-blocks`, que l'issue cite aussi (design D3) ;
- remettre un réglage dans `config/`, ou monter Laravel de version ;
- automatiser la comparaison des relevés.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `browser-verification` : « Vérification avec le serveur de développement » demande de vérifier que Vite répond encore à la fin du parcours, et gagne le scénario du serveur arrêté.

La règle de l'ADR 0005 guide le mainteneur et les agents ; elle ne change aucun comportement, donc aucune spec.

## Impact

- **Fichiers** : `.ai/skills/verify-golf-handicaps/SKILL.md`, `docs/adr/0005-ecarts-au-squelette.md`, une phrase du design archivé, `CHANGELOG.md`, et la spec `browser-verification` à l'archivage.
- **Application, base, routes, dépendances, production** : rien ne change.
- **Accès et confidentialité** : rien ne change. La commande ajoutée interroge seulement le Vite local.
- **Changements dont celui-ci dépend** : `drop-default-config-blocks`, terminé et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées et aucun ne touche la spec `browser-verification`.
- **Retour arrière** : annuler la pull request.
