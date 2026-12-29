# Proposition : retirer les tests de composants et de `lib` en double

## Why

Les tests de composants, de `lib` et des feuilles de styles comparent parfois une constante à elle-même, rejouent un cas voisin ou recopient la même aide. Chaque changement se paie alors plusieurs fois (issue GitHub 97, audit du 25 décembre 2026).

Le moment est bon : les issues 89, 94 et 96 sont fermées. Les voisins qui restent prouvent ce que leur titre annonce, et une partie des aides partagées existe déjà.

Le changement entier a été essayé dans une copie du dépôt. Les mutations du tableau de `design.md` y rougissent un test gardé, la suite passe de 1379 à 1341 tests, et la couverture de `resources/js` ne bouge pas.

## What Changes

Seuls les tests et leurs aides changent. Chaque ligne nomme les constats de l'issue.

**Une seule copie de chaque aide**, dans `resources/js/tests/` :

- le repère qui remplace l'orbe d'attente, posé pour tous les tests par `setup.ts` (L30-6) ;
- la réponse JSON et la promesse que le test règle (L27-2), les photos de la file d'attente (X-tests-ts-9) ;
- l'appareil hors ligne et son service worker (X-tests-ts-10) ;
- la lecture des déclarations d'une feuille de styles (L36-7, L35-3).

**Aides déjà là, appelées au lieu d'être recopiées** : L26-2, L30-4, L34-10, L35-1.

**Tests et cas retirés**, car un voisin rougit sous la même mutation : L19-5, L20-1, L20-2, L23-3, L23-4, L24-4, L26-1, L28-2, L28-3, L28-4, L29-2, L30-1, L36-5, L36-11, X-tests-ts-16 et X-tests-ts-17.

**Tests retirés sans voisin** : L36-1 avec X-tests-ts-2. Ces deux tests comparaient une constante du fichier de test à sa copie ; aucune mutation du code ne les rougissait.

**Assertions et contrôles réduits** : L17-2, L19-7, L23-7, L25-1, L28-5, L30-3, L32-6, L36-2.

**Bouchons, paramètres, exports et commentaires sans effet retirés** : L20-4, L23-5, L27-3, L30-5 avec X-tests-ts-5, L30-8, L32-7, L35-4, L35-5, L35-6, L36-8, L36-9, L36-10.

**Tests corrigés au lieu d'être retirés**, car ils laissaient passer une faute :

- L18-4 : l'ouverture de l'application sans réseau, que rien ne vérifiait ;
- L32-1 et L32-2 : retirer un joueur d'une partie virtuelle garde l'autre joueur du même round ;
- L32-5 : le double bogey commence à +2, la borne.

**Les deux points « À trancher »** suivent la proposition de l'issue, corrigée par sa contre-vérification :

- X-tests-ts-17 : quinze jetons quittent le tableau hexadécimal ; `color-rule-soft`, `color-bar`, `color-ink-3` et les alias restent (design D2) ;
- X-tests-ts-10 : l'aide sert à deux fichiers ; `network()` d'`app-layout.test.tsx` reste (design D3).

**Gardés**, comme le demande la contre-vérification de l'issue :

- de L23-4, un cas, qui nomme le scénario « Plus d'onglet Coups » ;
- de L23-7, la ligne `max-md:` des 44 px ; de L32-6, le bouton « Ignorer » absent ; de L17-2, la rangée du haut en premier dans `main` ;
- de L25-1, le test de `RULE_LINES` ; de L30-3, la case et le choix « Nouveau joueur… » après un refus ;
- de L28-2, les deux tests du jeton périmé ; de L36-11, `interrupt()` et son cas dans `writeCallbacks` ;
- de L36-7 et L35-3, les lecteurs de `palette.ts` et de `theme-tokens.test.ts`, qui font autre chose.

**Déjà réglés depuis l'audit** : L30-2 par l'issue 89 ; L17-3 par l'issue 94 ; L30-7 par l'issue 96, avec une partie de L30-6 et de X-tests-ts-5. `tabular-figures.test.ts`, cité par L36-7, n'existe plus.

Non-objectifs :

- changer le code de l'application ;
- chercher d'autres doublons que ceux de l'issue 97 ; seule exception, `diskFailure()`, recopiée depuis l'audit dans les trois fichiers qui prennent l'aide des photos ;
- ajouter un outil de couverture au projet (design D7).

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune : aucun comportement ne change, et chaque scénario de spec touché garde un test. `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- **Code** : 52 fichiers de test ou d'aide sous `resources/js`, dont quatre nouveaux (`tests/answers.ts`, `tests/css.ts`, `tests/offline.ts`, `tests/photos.ts`), et `CHANGELOG.md`. À l'essai, 288 lignes ajoutées et 662 retirées. Rien dans les composants, les pages, `app/` ni la configuration.
- **Base, routes, paquets** : rien ne change.
- **Accès et confidentialité** : aucun comportement ne change. Les tests n'emploient que les données de référence déjà versionnées.
- **Changements dont celui-ci dépend** : `close-test-proof-gaps` (issue 89), `remove-dead-react-and-merge-duplicates` (issue 94) et `remove-duplicate-page-tests` (issue 96), terminés et archivés. Les changements ouverts (`issue-factory`, `lost-writes-and-hidden-menu`, `virtual-match`, `isolate-demo-round-draws`) sont terminés et n'attendent que leur archivage.
- **Retour arrière** : annuler la pull request. Les doublons reviennent, l'application ne bouge pas.
