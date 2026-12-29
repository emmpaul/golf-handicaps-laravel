# Proposition : corriger la documentation que le code contredit

## Why

Les agents lisent `ARCHITECTURE.md`, les ADR et le guide de déploiement avant chaque changement : une phrase fausse mène à du code faux. L'audit du 25 décembre 2026 (issue #99) a relevé quatre passages dépassés, tous de gravité faible.

Chacun a été revérifié le 2026-12-29 sur le commit 8077f58 :

| Constat | État | Preuve |
| --- | --- | --- |
| BUG-7, `PendingImports` rendrait l'import le plus récent | Déjà corrigé par 60e74b4 | `ARCHITECTURE.md:68` ne parle plus que du compte ; la classe n'a que `count()` |
| BUG-8, le dernier round viendrait de `RoundList::get(1)` | Corrigé ligne 68 par 60e74b4, reste un oubli ligne 25 | `HomeController` lit `LatestRound`, absent de la liste des Queries de `app/Domain/Rounds` |
| BUG-26, `migrate` ne lancerait que les migrations | Ouvert | `docker-compose.yml` enchaîne quatre commandes, l'ADR 0008 et `docs/PORT_TO_LARAVEL.md` en citent une |
| BUG-27, essai du retour entre `v0.1.0` et `v0.1.1` | Ouvert | Versions publiées : `v0.1.0`, `v0.2.0`, `v0.3.0`, `v0.4.0`, `v0.5.0` ; aucun essai sur le serveur n'est noté |

La vérification de BUG-26 a trouvé deux autres phrases qui oublient la dernière commande, `golf:queue-rating-lookups` : l'ADR 0010 dit que `migrate` « finit par » `golf:recompute-stats`, et la restauration de `docs/deployment.md` dit que sa sortie finit par « N joueurs recalculés. ».

## What Changes

- **`ARCHITECTURE.md`** : `LatestRound` rejoint la liste des Queries de `app/Domain/Rounds` (BUG-8). La ligne 68 ne change pas.
- **ADR 0008 et topologie de `docs/PORT_TO_LARAVEL.md`** : `migrate` y a ses quatre commandes, dans l'ordre (BUG-26).
- **ADR 0010 et « Restauration » de `docs/deployment.md`** : la mise en file des recherches de rating vient après le recalcul (BUG-26).
- **« Retour arrière » de `docs/deployment.md`** (BUG-27) : la promesse d'un essai entre `v0.1.0` et `v0.1.1` part. Selon la décision du mainteneur, la section dit qu'aucun essai n'a été consigné sur le serveur, et que seul le retour du mode worker à l'image `v0.2.0` a été essayé, sur la stack locale le 2026-10-29. Un essai fait plus tard sera noté au même endroit, avec sa date et ses versions.

Non-objectifs :

- faire l'essai du retour sur le serveur : seul le mainteneur peut le lancer ;
- l'essai de restauration sur le staging, encore marqué « à faire » : une autre vérification, hors de l'issue ;
- compléter le reste de la topologie de `docs/PORT_TO_LARAVEL.md`, qui ne montre ni le service `backup` ni son volume ;
- réécrire `docs/archive/` et les changements archivés, qui racontent l'état de leur date ;
- modifier du code, une commande ou la stack.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `deployment` : l'exigence « Retour à l'image précédente » demande en plus que la doc dise ce qui a été essayé, avec la date, les versions et le lieu, ou qu'aucun essai n'a été consigné sur le serveur.

L'exigence « Migrations avant le web et le worker » décrit déjà les quatre étapes de `migrate` : elle ne change pas.

## Impact

- **Fichiers** : `ARCHITECTURE.md`, `docs/adr/0008-deploiement-image-unique-dokploy.md`, `docs/adr/0010-index-en-dixiemes-et-table-derivee.md`, `docs/PORT_TO_LARAVEL.md`, `docs/deployment.md`.
- **Application, base, image, stack** : rien ne change. Domaines touchés : aucun.
- **`CHANGELOG.md`** : aucune ligne, la pull request ne contient que de la documentation.
- **Accès et confidentialité** : rien ne change. Aucune adresse, aucun secret ni nom de serveur n'est ajouté.
- **Dépendances** : aucune. L'issue #81 est fermée et son changement, `remove-sqlite-import`, archivé.
- **Retour arrière** : annuler la pull request.
