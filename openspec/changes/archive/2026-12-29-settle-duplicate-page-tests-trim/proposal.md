# Proposition : régler les points mineurs de la pull request #122

## Why

La pull request #122 (changement archivé `remove-duplicate-page-tests`) a laissé sept points mineurs, repris par l'issue #123. Relus dans le dépôt, il en reste deux, deux preuves perdues avec les tests retirés :

- sur la page Parcours, un bouton d'envoi peut disparaître de la ligne en cours d'envoi sans qu'aucun test rougisse ;
- sur la page Importer, « Ouvrir l'écran de correction vide » peut disparaître de l'import relancé sans qu'aucun test rougisse.

Les specs demandent des boutons et un lien désactivés, donc encore à l'écran. Aujourd'hui l'application les respecte ; une régression passerait inaperçue.

## What Changes

- **`courses.test.tsx`** : chaque cas de « lets $other open and fill during $write… » attend aussi le nombre de boutons d'envoi de la ligne qui envoie.
- **`import-index.test.tsx`** : « while a failed import is read again… » attend aussi les trois actions de l'import relancé, présentes et désactivées.
- **En-têtes de ces deux fichiers** : ils nomment les mutations désormais attrapées.
- **`CHANGELOG.md`** : une ligne.

Points de l'issue sans modification à faire (design, « Context » et D3) : les en-têtes d'`import-index.test.tsx` et de `handicaps.test.tsx`, déjà corrigés dans la pull request #122 ; les tâches archivées.

Non-objectifs :

- modifier un composant : le code est juste, seule sa preuve manque ;
- remettre les tests retirés par la pull request #122 ;
- prouver que « Vérifier » reste à l'écran pendant la suppression de son import. Aucun test ne l'attrape, mais la pull request #122 n'a rien retiré à ce sujet et l'issue n'en parle pas ;
- changer la façon dont les sessions du pipeline se transmettent leurs preuves.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune : aucun comportement ne change. `loading-feedback`, `course-ratings` et `scorecard-import` portent déjà les règles que ces tests prouvent. `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- **Tests** : deux attentes ajoutées dans deux fichiers. Le nombre de tests ne change pas.
- **Documentation** : `CHANGELOG.md`.
- **Code, base, routes, paquets, production** : rien ne change.
- **Accès et confidentialité** : rien ne change. Les données des tests sont celles déjà présentes.
- **Changements dont celui-ci dépend** : `remove-duplicate-page-tests`, terminé et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées.
- **Retour arrière** : annuler la pull request. Aucune donnée ne change.
