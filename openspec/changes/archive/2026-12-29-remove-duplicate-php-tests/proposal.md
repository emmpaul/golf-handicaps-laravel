# Proposition : retirer les tests PHP en double

## Why

Des tests d'action recopient des tests HTTP, des cas répètent la même mutation, et des aides de `tests/Pest.php` sont réécrites sur place dans une douzaine de fichiers. Chaque changement de comportement se paie plusieurs fois (issue GitHub 95, audit du 25 décembre 2026).

Le moment est bon : l'issue 89, qui comble les trous de preuve, est fermée. Les voisins qui restent prouvent maintenant ce que leur titre annonce.

Chaque retrait a été essayé dans une copie du dépôt : la mutation que le test attrape rend rouge un voisin gardé (tableau de `design.md`). La suite passe de 997 à 950 tests et la couverture de `app/` ne perd aucune ligne.

## What Changes

Seuls les tests changent. Chaque ligne nomme les constats de l'issue.

**Aides partagées**, dans `tests/Pest.php`, une seule copie de chacune :

- la carte de référence sur un autre parcours et d'autres tees (L52-10, X-tests-php-16) ;
- les coups et les pars de la carte de référence (L49-8) ;
- les lignes de `course_ratings` par parcours, tees et statut (L52-9, X-tests-php-15) ;
- la photo envoyée par le navigateur (L54-6) ;
- un round par jour pour un joueur (L53-5) ;
- les quatre en-têtes de sécurité (X-tests-php-13) ;
- les variables d'environnement posées puis remises (L51-2, X-tests-php-12) ;
- le job qui ne part pas quand la transaction est annulée (X-tests-php-14).

**Aides déjà là, appelées au lieu d'être recopiées** : `createRoundCard()`, `queriesDuring()`, `sgtFixture()` et `createPlayersOnTest()` (X-tests-php-17, L53-6, L54-2, L54-3, L55-3, L57-6, L58-2, L58-3). Deux aides à un seul usage disparaissent (L52-7, L52-8).

**Tests et cas retirés**, car un voisin rougit sous la même mutation :

- accès et adresses : X-tests-php-1, X-tests-php-2, X-tests-php-3, X-tests-php-6, L51-1, L53-1, L54-4, L57-1, L57-5, L58-7, L59-1 ;
- joueurs, parcours et imports : L50-1, L52-1, L52-2, L55-1, L55-2, L55-5, L57-2, L57-3 ;
- calculs, lectures et outils : L48-1, L49-2, L49-3, L49-6, L50-2, L50-3, L58-8 ;
- fabriques, démonstration et table partagée avec TypeScript : L48-3, L48-4, L50-4, L53-4, L59-6, X-tests-php-10.

**Assertions sans effet retirées ou remplacées** : L52-3, L52-4, L52-5, L53-7, L53-8, L54-1, L54-7, L55-4, L55-6, L58-6. Pour L52-3, l'attente nouvelle attrape une écriture faite sans session, que l'ancienne laissait passer.

**Le point « À trancher »** (X-tests-php-1) suit la règle de l'issue : seuls partent les doublons stricts. Les tests sans session qui sont seuls à attraper une ouverture par adresse restent (design D2).

**Gardés en partie**, car aucun voisin ne prend le relais :

- de X-tests-php-3, les lignes `/strokes` et `/courses`, seules à ouvrir ces pages sur une base sans joueur (design D3) ;
- de L53-4 et X-tests-php-10, les états `manual()` et `failed()` de la fabrique, seuls à prouver qu'ils n'ont pas de rating (design D5).

**Déjà réglés depuis l'audit** : L53-3 et L57-8 par l'issue 89, L48-2 par l'issue 81. `RoundListTest`, cité par X-tests-php-17, n'existe plus. `DeleteImportTest`, cité par X-tests-php-14, a été récrit par l'issue 89.

**Écarté** : L49-7. Le test qui compte les cas de la table des handicaps de jeu reste, pour la raison qui garde celui de L50-4 (design D6).

Non-objectifs :

- changer le code de l'application ;
- retirer des tests en double du frontend (issues 96 et 97) ; seul le nom d'un cas de la table partagée part de `round-checks.test.ts` ;
- réunir les autres lecteurs de `course_ratings`, qui lisent des colonnes différentes ;
- chercher d'autres doublons que ceux de l'issue 95.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune : aucun comportement ne change, et chaque scénario de spec touché garde un test. `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- **Code** : 59 fichiers sous `tests/`, dont un supprimé, une ligne de `resources/js/lib/round-checks.test.ts`, et `CHANGELOG.md`. Environ 500 lignes de moins. Rien sous `app/`, `config/`, `database/`, `routes/`, ni dans les composants de `resources/js`.
- **Base, routes, paquets** : rien ne change.
- **Accès et confidentialité** : aucun comportement ne change. La liste des routes ouvertes et la réponse sans nom ni score de `/handicaps/calcul` restent testées.
- **Changements dont celui-ci dépend** : `close-test-proof-gaps` (issue 89), terminé et archivé. Les changements ouverts (`issue-factory`, `lost-writes-and-hidden-menu`, `virtual-match`, `isolate-demo-round-draws`) sont terminés et n'attendent que leur archivage.
- **Retour arrière** : annuler la pull request. Les doublons reviennent, l'application ne bouge pas.
