# Design : points mineurs de la pull request #106

## Context

Voir `proposal.md` pour le besoin. Les chemins sont sous `resources/js/`. Chaque fait ci-dessous a été vérifié dans le code ou par un test jetable, le 2026-12-29.

- **Fragment, moment du défaut.** Au chargement, Inertia 3.9.1 ajoute le fragment à sa page interne et à l'entrée d'historique (`page.setUrlHash`), mais l'adaptateur React ignore ce premier rendu (`if (initialRender) return`) : `usePage().url` vaut `/rounds`. Il vaut `/rounds#x` quand l'historique ramène à cette entrée. Un fragment tapé sur une page déjà ouverte donne au retour une adresse absolue, `http://localhost/rounds#x`. Ouvrir `/rounds#x` puis toucher l'onglet ne prouve donc rien : le `design.md` archivé de #106 dit le contraire.
- **Index.** `useSwap(key, value)` (`lib/motion.ts`) garde dans `current` la clé et la valeur à effacer. Son effet s'arrête quand la clé est la même : `current.value` reste la valeur du premier affichage du joueur. Depuis #106, `players` est relu avec l'onglet, donc l'index peut changer sans que le joueur change.
- **Barres.** `DifferentialBars` calcule `Math.max(4, Math.round(max(0, d) / largest × 110))`, avec `largest` au moins égal à 1,0. Un différentiel de 0,5 seul donne 55 px ; 0,5 face à 40,0 donne 4 px.
- **Connexion.** Avec le vrai `<Form>`, une erreur réseau pendant le second envoi rend `processing` faux et garde `errors` : « Code incorrect », `aria-invalid` et `aria-describedby` reviennent. `tests/pages/login.test.tsx` impose `errors` et `processing` par un contexte : il reste vert si la page efface ses erreurs à l'envoi.
- **Accueil.** `PageTopRow` lit `pagePath(url)`. Aucun test ne lui donne une adresse absolue.

## Goals / Non-Goals

**Goals:**

- Corriger l'index qui réapparaît dans `useSwap`, à sa cause.
- Donner à chaque scénario ajouté un test ou une étape de la passe navigateur qui échoue si le comportement se perd.

**Non-Goals:**

- Changer `offline-banner.tsx`, `login.tsx`, `page-top-row.tsx` ou le calcul des barres.

## Decisions

### D1. `useSwap` suit la valeur à clé égale, pendant le rendu

Quand la clé est la même et que la valeur a changé, `useSwap` appelle `setCurrent({ key, value })` pendant le rendu, comme `useChangedSinceMount` dans le même fichier. Rien ne s'anime : `shown` vaut déjà `value` tant que la clé ne change pas.

La comparaison est `Object.is`. Une valeur recréée à chaque rendu (objet, tableau) bouclerait ; la docblock demande donc une valeur stable. Le seul appelant passe une chaîne.

Écarté : l'écrire dans l'effet. L'effet demanderait un rendu de plus après l'affichage, pour le même résultat. Écarté aussi : remonter la section avec une clé React, qui supprimerait l'effacement de l'ancien index.

### D2. La spec du fragment est bornée, le bandeau ne change pas

L'issue demande de borner l'exigence aux usages corrigés. Le bandeau garde sa propre lecture de l'adresse, parce que la clé d'une copie contient la requête, que `pagePath` retire.

Les deux phrases suivantes de l'exigence sont resserrées, sans changer de sens : `make openspec ARGS="validate --all --strict"` refuse une description de plus de 500 caractères dans une spec principale, donc après l'archivage.

### D3. Un test de connexion avec le vrai formulaire

L'issue propose d'ajouter au test existant une étape où l'attente finit avec la même erreur gardée. Cette étape y est déjà : c'est la dernière. Elle ne garde pas le scénario, puisque le test fournit lui-même l'erreur.

`tests/pages/login-visit.test.tsx` monte la page par `createInertiaApp`, avec un client HTTP simulé (`http.setClient`) : la première réponse refuse le code, la seconde requête est coupée par un `HttpNetworkError`. Essayé : il passe avec le code actuel et échoue si `<Form>` efface ses erreurs dans `onStart`, alors que `login.test.tsx` reste vert.

- Fichier à part, car `login.test.tsx` remplace `Form` et `usePage` pour tout le fichier.
- Le test annule l'événement `networkError` (`router.on('networkError', () => false)`), sinon Inertia relance l'erreur et Vitest la compte comme non gérée. `installOfflineHandling` fait de même dans l'application.
- Il remet l'ancien client et retire l'écouteur à la fin.

### D4. Les planchers de l'échelle entrent dans la spec

Le code ne change pas. Les deux règles ne vivaient que dans le `design.md` archivé et dans une constante. Un test garde chacune.

## Risks / Trade-offs

- [Les tests des barres, de l'accueil et de la connexion passent dès leur écriture] → chacun nomme sa mutation, essayée puis retirée avant le commit.
- [`login-visit.test.tsx` dépend du format de réponse d'Inertia] → il n'emploie que `createInertiaApp`, `http.setClient` et `HttpNetworkError`, exportés par le paquet ; `lib/offline.test.tsx` emploie déjà les deux derniers.
- [La passe navigateur ne peut pas lire 140 ms d'effacement à l'œil] → un script jetable relève le texte de l'index à chaque image pendant le changement.

Aucune ADR : aucune décision d'architecture.
