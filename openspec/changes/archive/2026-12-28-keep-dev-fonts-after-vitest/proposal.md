# Proposition : garder les polices de `make dev` après Vitest

## Why

Avec `make dev` lancé, toute exécution de Vitest (`make test-frontend`, `make test`, `make check`) fait perdre ses polices à l'application : au rechargement suivant, la page s'affiche en Times. On juge alors une interface qui n'est pas la bonne, et rien ne dit pourquoi. Le seul remède est de relancer `make dev` (issue #28).

Le plugin de polices de `laravel-vite-plugin` 3.2.0 efface `public/fonts-manifest.dev.json` à la sortie de tout processus qui crée un serveur Vite, Vitest compris. La directive `@fonts` lit ce fichier tant que `public/hot` existe ; sans lui, elle ne produit rien. La dernière version publiée, 3.2.2, a le même défaut.

## What Changes

- Vitest charge la configuration de Vite sans les polices : il n'efface plus le manifeste du serveur de développement.
- Un test Vitest protège cette règle, et vérifie que le serveur de développement et le build gardent les polices.

Non-objectifs :

- mettre à jour `laravel-vite-plugin` : aucune version publiée ne corrige le défaut ;
- corriger le paquet en amont : le geste revient au mainteneur, il est noté dans le suivi de `tasks.md` ;
- changer les polices, leurs graisses ou leur chargement en production.

Aucune dépendance envers un autre changement ouvert.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `local-development-environment` : une exigence s'ajoute, les tests frontend laissent intactes les polices du serveur de développement en cours.

## Impact

- **Code** : `vite.config.ts`, un test sous `resources/js/tests/`, `DESIGN.md` (« Polices ») et `CHANGELOG.md` (`### Fixed`).
- **Production** : aucun effet, `make build` et l'image gardent les mêmes polices.
- **Base et dépendances** : aucune migration, aucun paquet ajouté ni mis à jour.
- **Accès et confidentialité** : rien ne change.
- **Retour arrière** : annuler la pull request. Le défaut revient, avec son contournement : relancer `make dev`.
