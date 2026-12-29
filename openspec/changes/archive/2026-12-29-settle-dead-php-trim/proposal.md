# Proposition : régler les points mineurs de la pull request #116

## Why

La pull request #116 (changement archivé `remove-dead-php-and-merge-duplicates`) a laissé des points mineurs, repris par l'issue #117 :

- la spec `rounds` promet que l'enregistrement d'un import écrit les statistiques de ses joueurs, mais ni scénario ni test ne le vérifie. Si cette écriture se perdait, la page Rounds répondrait 500 juste après un import, sans qu'un test rougisse ;
- l'ADR 0010 et `ARCHITECTURE.md` attribuent encore à `Whs` le handicap de jeu, que `NetRanking` calcule, et parlent d'un port « un pour un » de Next, qui ne l'est plus. Chaque session lit ces textes avant de planifier ;
- le risque accepté dans le design archivé ne cite qu'un des deux cas qui mettent la page Rounds en erreur un instant.

## What Changes

- **Spec `rounds`** : un scénario « Import enregistré » dans « Brut tiré des statistiques du joueur ». Le comportement ne change pas : il est déjà celui de l'application.
- **`SaveImportedRoundTest.php`** : un test lit `/rounds` après l'enregistrement d'un import.
- **ADR 0010 et `ARCHITECTURE.md`, « Calcul pur »** : `Whs` donne le score ajusté, le différentiel, l'index et le handicap de parcours ; `NetRanking` en tire le handicap de jeu. Le commentaire de la classe `Whs`, qui dit aussi « one for one », suit.
- **Design archivé de `remove-dead-php-and-merge-duplicates`** : le risque cite aussi la suppression d'un round.
- **`CHANGELOG.md`** : une ligne pour le test, une pour la documentation.

Point de l'issue sans modification à faire : le commentaire de `WorkerHeartbeat` ne parle déjà plus du « même » seuil (design, « Context »).

Non-objectifs :

- lire la liste des rounds dans une transaction, ou remettre un brut par défaut : le mainteneur a accepté ce risque ;
- changer un calcul, un écran ou une écriture ;
- reprendre les tâches archivées, faites et cochées.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `rounds` : l'exigence « Brut tiré des statistiques du joueur » gagne le scénario « Import enregistré ».

## Impact

- **Tests** : un test de plus dans `SaveImportedRoundTest.php`.
- **Documentation** : la spec `rounds`, l'ADR 0010, `ARCHITECTURE.md`, un design archivé, `CHANGELOG.md`.
- **Code** : un commentaire de `Whs.php`. Base, routes, paquets et production ne changent pas.
- **Accès et confidentialité** : rien ne change. La page Rounds exige toujours la session du code d'accès.
- **Changements dont celui-ci dépend** : `remove-dead-php-and-merge-duplicates`, terminé et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées. `virtual-match` modifie aussi `rounds`, mais pas cette exigence.
- **Retour arrière** : annuler la pull request. Aucune donnée ne change.
