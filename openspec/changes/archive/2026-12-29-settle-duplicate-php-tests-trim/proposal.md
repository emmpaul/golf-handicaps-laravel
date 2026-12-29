# Proposition : régler les points mineurs de la pull request #120

## Why

La pull request #120 (changement archivé `remove-duplicate-php-tests`) a laissé six points mineurs, repris par l'issue #121. Relus dans le dépôt, il en reste deux sujets :

- quatre en-têtes de test ont perdu un scénario dont la preuve est passée ailleurs, mais `AccessTest` et `PendingImportsShareTest`, qui la portent désormais, ne nomment pas ces scénarios. Une session qui cherche la preuve d'un scénario par son nom ne la trouve pas, et pourrait retirer ces tests ou en écrire un double ;
- le design archivé dit que seule la page « Calcul de l'index » exige une réponse sans nom ni score. Trois autres adresses l'exigent aussi, et le risque accepté pour elles n'est écrit nulle part dans le changement.

## What Changes

- **`AccessTest.php`** : un commentaire au-dessus du jeu des pages sans session et un au-dessus du jeu des sous-adresses nomment les scénarios prouvés et leur spec.
- **`PendingImportsShareTest.php`** : l'en-tête nomme « Rien à vérifier » de `home-dashboard`.
- **Design archivé de `remove-duplicate-php-tests`, D2** : la justification couvre `/`, `/handicaps` et `/strokes`, dit quels tests prouvent l'absence de données et quel risque est accepté.
- **`CHANGELOG.md`** : une ligne.

Points de l'issue sans modification à faire (design, « Context » et D3) : les en-têtes de `HomePageTest`, `HandicapsPageTest`, `StrokesPageTest` et `PendingImportsTest`, déjà corrigés ; le titre du test de la fabrique d'historique, déjà changé ; les tâches archivées.

Non-objectifs :

- ajouter ou retirer un test, ou changer une attente ;
- vérifier de nouveau, adresse par adresse, que la redirection ne porte aucune donnée : l'issue accepte ce risque ;
- changer la façon dont les sessions du pipeline se transmettent leurs preuves ;
- réécrire les tâches archivées, faites et cochées.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune : aucun comportement ne change. `home-dashboard`, `handicap-index` et `match-strokes` portent déjà les scénarios que les commentaires nomment. `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- **Tests** : des commentaires dans deux fichiers. Aucune assertion ne change.
- **Documentation** : un paragraphe d'un design archivé et `CHANGELOG.md`.
- **Code, base, routes, paquets, production** : rien ne change.
- **Accès et confidentialité** : rien ne change. Sans session, chaque page redirige toujours vers `/login`, sans donnée du groupe. Le changement écrit ce que les tests n'attrapent pas : une fuite propre à une seule des trois adresses.
- **Changements dont celui-ci dépend** : `remove-duplicate-php-tests`, terminé et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées.
- **Retour arrière** : annuler la pull request. Aucune donnée ne change.
