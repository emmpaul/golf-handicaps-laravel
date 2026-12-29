# Proposition : retirer de `config/` les blocs égaux au défaut de Laravel

## Why

La pull request 110 (changement archivé `remove-unused-config`) a laissé deux points mineurs, repris par l'issue GitHub 111 :

- l'ADR 0005 pose que `config/` ne garde que ce que le projet choisit. Or `cache.php`, `queue.php`, `database.php` et `filesystems.php` gardent des blocs égaux au défaut du cadriciel, sans raison écrite. Un lecteur les prend pour des choix du projet ;
- le skill `verify-golf-handicaps` ne dit pas comment prouver un scénario qui demande `make dev`. Son lancement finit quand `drive doctor` sort en code 0, ce qui est impossible dès que `public/hot` existe. L'agent qui suit alors le conseil affiché, `make dev-stop`, arrête Vite et le navigateur, puis fait la passe hors de la condition à prouver.

## What Changes

- **Quatre fichiers de configuration réduits** à ce qui diffère du défaut de Laravel :
  - `cache.php` : `serializable_classes` ;
  - `queue.php` : `connections.database` et `heartbeat_path` ;
  - `database.php` : `connections.pgsql` ;
  - `filesystems.php` : `disks.photos`.
- **ADR 0005** : la règle dit ce que contient un fichier gardé, et nomme ce qui n'a pas été réduit.
- **Skill `verify-golf-handicaps`** : une section donne l'ordre à suivre avec `make dev`, du lancement au nettoyage.
- **Commentaire de `ProtectedRoutesTest`** : il renvoie à `config/filesystems.php` pour le disque `local`, qui n'y sera plus.
- **`CHANGELOG.md`** : une ligne par changement.

Non-objectifs :

- changer une valeur de la configuration chargée ;
- réduire `config/app.php`, `octane.php` ou `session.php`, que l'issue ne vise pas ;
- changer ce que `drive doctor` vérifie, son message ou son code de sortie ;
- faire de `make dev` la condition ordinaire de la passe navigateur : elle reste sur les assets compilés ;
- réécrire l'archive de `remove-unused-config` (design D4).

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `browser-verification` : nouvelle exigence, le mode d'emploi couvre la vérification d'un scénario qui demande le serveur de développement.

La réduction de `config/` ne change aucun comportement, donc aucune spec.

## Impact

- **Code** : quatre fichiers sous `config/` (142 lignes en moins), un commentaire de test, `SKILL.md`, ADR 0005, `CHANGELOG.md`.
- **Production** : aucune variable à changer dans Dokploy. Avec les variables de `docker-compose.yml`, la configuration chargée est identique avant et après.
- **Base, routes, dépendances** : rien ne change.
- **Accès et confidentialité** : rien ne change. Le masquage des valeurs dans les erreurs SQL et le disque `photos`, jamais servi par `storage/{path}`, restent écrits dans `config/`.
- **Changements dont celui-ci dépend** : `remove-unused-config`, terminé et archivé. Les changements ouverts (`issue-factory`, `lost-writes-and-hidden-menu`, `virtual-match`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées et n'attendent que leur archivage.
- **Retour arrière** : annuler la pull request, ou redéployer l'image précédente par `IMAGE_TAG`. Aucune donnée ne change.
