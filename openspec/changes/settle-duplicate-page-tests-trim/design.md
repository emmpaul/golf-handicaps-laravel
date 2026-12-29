# Design

## Context

Voir `proposal.md` pour le besoin. État des points de l'issue #123, vérifié dans le dépôt le 2026-12-29 :

| Point | État |
| --- | --- |
| En-tête d'`import-index.test.tsx`, liens des autres imports (deux points) | Déjà réglé : il annonce « the same four tests ». La mutation rejouée rougit bien les quatre tests « one retry or deletion at a time », et eux seuls. |
| En-tête de `handicaps.test.tsx`, tendance (deux points) | Déjà réglé : il nomme le test de Manu et « ▼ 0,1 ». |
| Preuves entre sessions, tâche 4.2 | Sans suite : les tâches sont faites et archivées, voir D3. |
| Bouton d'envoi qui disparaît de la ligne en cours d'envoi | À faire, voir D1. |
| Lien de correction vide qui disparaît de l'import relancé | À faire, voir D2. |

Mutations jouées une à une, puis annulées. « Avant » porte sur toute la suite Vitest (1360 tests), « après » sur le seul fichier corrigé, à l'essai :

| Mutation | Avant | Après |
| --- | --- | --- |
| « Enregistrer » rendu seulement si `sending === null` (`manual-rating-form.tsx`) | aucun rouge | les quatre cas |
| « Retirer la rating » rendu seulement si `sending === null` (`manual-rating-form.tsx`) | aucun rouge | « a save » et « a removal » |
| `CourseAction` ne rend rien si `sending !== null` (`course-action.tsx`) | aucun rouge | les quatre cas |
| « Ouvrir l'écran de correction vide » rendu seulement si `!busyHere` (`import-list.tsx`) | aucun rouge | « while a failed import is read again… » |

Sans mutation, les deux fichiers corrigés passent : 78 et 45 tests.

## Goals / Non-Goals

**Goals :**

- Un bouton ou un lien que la spec veut désactivé, et qui disparaît, rougit un test.

**Non-Goals :**

- Un nouveau test, ou une aide partagée entre les deux fichiers.

## Decisions

### D1. Le nombre de boutons de la ligne qui envoie

Dans l'`it.each` de « lets $other open and fill during $write, but sends nothing until the answer », chaque cas gagne `senderSends: 3`, juste après `sender`. Avant la première boucle, à côté de l'attente sur `other` :

```tsx
expect(sendButtons(sender)).toHaveLength(senderSends);
```

Le nombre est un littéral par cas, comme `sends`. Il vaut 3 dans les quatre : « Enregistrer », « Relancer la recherche » et « Retirer la rating » pour BETHPAGE BLACK / Red ; « Enregistrer », « Confirmer » et « Relancer la recherche » pour PAYNES VALLEY / Blue.

- *Une seule constante 3 hors des cas* : un cas ajouté avec une autre ligne la rendrait fausse, et l'issue demande le nombre dans chaque cas.
- *Comparer les noms des boutons* : le nombre suffit à voir une disparition, et la ligne `other` se vérifie déjà ainsi.

L'en-tête, après la mutation d'« Enregistrer » pendant le retrait, gagne :

```tsx
// a send button hidden instead of disabled on the row that sends → the same
// test goes red, in the cases where that row has this button;
```

### D2. Les trois actions de l'import relancé

Dans « while a failed import is read again, keeps active only the links of the other imports and the photo tiles », juste avant `expect(activeActions(retried)).toEqual([])` :

```tsx
expect(actions(retried)).toEqual([
    "Ouvrir l'écran de correction vide",
    'Relancer la lecture',
    'Supprimer',
]);
```

`actions()` lit toutes les actions, `activeActions()` les seules actives : ensemble, elles disent « présentes et désactivées ». Le titre reste vrai.

L'en-tête, sous « Mutations of « Une relance ou une suppression à la fois » », après la ligne « the same four tests go red », gagne :

```tsx
// - « Ouvrir l'écran de correction vide » hidden instead of disabled on the
//   import read again → the « while a failed import is read again » test goes
//   red;
```

- *Remettre les attentes `aria-disabled` dans le test de relance* : ce serait refaire le doublon que la pull request #122 a retiré.

### D3. Les tâches archivées restent telles quelles

L'issue propose de préciser les tâches 3.2, 3.8 et 4.2, et les règles d'en-tête de `tasks.md`. Elle a été écrite avant leur archivage. Y ajouter des consignes après coup dirait suivi un texte qui n'existait pas ; `settle-duplicate-php-tests-trim` (D3) a tranché de même. La description de la pull request #122 dit déjà que le bilan des 45 constats n'est pas versionné.

### D4. Ni ADR, ni passe navigateur

Aucune décision d'architecture. Aucune page, aucun style, aucun texte affiché ne change.

## Risks / Trade-offs

- [Un bouton ajouté exprès à une ligne rougit les cas de D1] → voulu : le nombre se corrige avec le changement, comme `sends`.
- [Une mutation oubliée dans le code] → elle s'essaie seule et se retire aussitôt ; la tâche 1.5 vérifie la liste des fichiers.
