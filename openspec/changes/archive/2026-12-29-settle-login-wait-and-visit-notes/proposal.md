# Proposition : régler les points mineurs de la pull request #130

## Why

La pull request #130 (changement archivé `settle-tabs-login-and-bar-scale`) a laissé cinq points mineurs, repris par l'issue #131. Trois restent à corriger :

- La spec principale se contredit : l'exigence de la connexion désactive « Entrer » « jusqu'à la réponse », alors qu'un de ses scénarios le veut actif après une coupure du réseau, donc sans réponse. Lue à la lettre, elle bloquerait la page. Elle ne dit rien non plus d'un premier envoi coupé.
- L'ADR 0018 et l'en-tête de `login.test.tsx` disent que jsdom ne peut pas jouer une vraie visite Inertia. `login-visit.test.tsx`, dans le même dossier, en joue une. Le prochain test d'écriture ignorerait cette voie.
- Une étape de la passe navigateur peut réussir sans rien prouver : elle demande d'écrire un second round sans dire qu'il doit changer l'index.

## What Changes

- **Spec `loading-feedback`, « Attente de l'ouverture de session »** : « Entrer » est désactivé jusqu'à la réponse ou à l'échec de l'envoi. Un scénario s'ajoute pour le premier envoi coupé. Le code fait déjà les deux.
- **ADR 0018 et en-tête de `login.test.tsx`** : ils disent où se joue une vraie visite sous jsdom, et ce que la passe navigateur reste seule à prouver.
- **Neuf autres fichiers de test** : leur commentaire répète « jsdom cannot run a visit ». L'issue ne les cite pas, mais les laisser contredirait l'ADR corrigée. `resources/js/tests/writes.ts`, que tout test d'écriture emploie, renvoie à l'exemple ; les huit autres perdent la parenthèse.
- **Carte du skill `verify-golf-handicaps`** : dans `handicaps.md`, le second round doit changer l'index, et ce changement se vérifie avant de toucher un autre onglet. Dans `access.md`, une phrase décrit le premier envoi coupé.
- **`CHANGELOG.md`** : deux lignes sous `### Changed`.

Non-objectifs :

- modifier `tasks.md` du changement archivé, que visent les deux derniers points de l'issue : ces tâches sont faites, et leur résultat est en place (design D3) ;
- changer le code de l'application, un texte affiché ou ce que vérifie un test ;
- réécrire les tests d'écriture avec de vraies visites ;
- annoncer la panne de réseau sur `/login`.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `loading-feedback` : « Attente de l'ouverture de session » dit que l'attente finit aussi à l'échec de l'envoi, et gagne le scénario du premier envoi coupé.

## Impact

- **Fichiers** : `docs/adr/0018-une-ecriture-inertia-a-la-fois.md`, dix commentaires sous `resources/js/`, `access.md` et `handicaps.md` de la carte du skill, `CHANGELOG.md`, et la spec `loading-feedback` à l'archivage.
- **Application, base, routes, dépendances** : rien ne change.
- **Accès et confidentialité** : rien ne change. Le code d'accès reste demandé, et un envoi coupé n'ouvre aucune session.
- **Changements dont celui-ci dépend** : `settle-tabs-login-and-bar-scale`, terminé et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées et aucun ne touche la spec `loading-feedback`.
- **Retour arrière** : annuler la pull request.
