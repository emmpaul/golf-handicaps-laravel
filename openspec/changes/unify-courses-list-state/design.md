# Design : réunir l'état de la liste des parcours

## Context

Voir `proposal.md` pour le besoin. Les chemins sans dossier sont sous `resources/js/components/courses/`.

- `CoursesIndex` tient `open`, `held`, `query`, `sort` et `page` par `useState`, `writing` par `useSingleWrite`, et `answered`, `closed` et `turned` par des refs lues dans un effet sans dépendances.
- Pendant le rendu, il oublie la ligne `open` et les lignes `held` dont le parcours a quitté le groupe, puis ramène `page` à la page affichée.
- `lib/courses.ts` contient les fonctions pures. `CourseRow` et `ListPager` s'en servent aussi.
- @inertiajs/react 3.9.1 pose les props d'une réponse dans un `flushSync`, avant d'appeler `onSuccess` puis `onFinish`. Les parcours d'une réponse sont donc toujours rendus avant l'issue de l'écriture.

Une ébauche de D1 à D4, retirée depuis, a passé sans modification les 96 cas de `courses.test.tsx`, le lint, les types et `make duplicates`.

## Goals / Non-Goals

**Goals :**

- Un seul fichier à lire pour changer une règle de la liste.
- Un geste donne un état complet : ni ref « jusqu'au rendu qui suit », ni correction dispersée dans le rendu.

**Non-Goals :**

- Un hook `useCourseList` : il faudrait un rendu pour tester des règles qui n'en ont pas besoin.
- Un nouveau contrat pour `CourseRow`, `CourseSearch` ou `ListPager`.

## Decisions

### D1. Un état, des gestes, une vue

`list-state.ts`, sans React, sur le modèle de `round-editor/form-state.ts` :

```ts
/** Un parcours dans son groupe : un parcours qui change de groupe donne une autre ligne. */
export type RowId = string;

/** Un objet neuf à chaque demande (D3). */
export type ListFocus = { on: 'title' | 'confirmed' };

export type ListState = {
    courses: readonly CourseWithLookup[];
    query: string;
    sort: CourseSort;
    page: number;
    open: RowId | null;
    held: readonly RowId[];
    waiting: RowId | null;
    focus: ListFocus | null;
};

export type ListGesture =
    | { type: 'receive'; courses: readonly CourseWithLookup[] }
    | { type: 'toggle'; row: RowId }
    | { type: 'search'; query: string }
    | { type: 'sort'; sort: CourseSort }
    | { type: 'turn'; page: number }
    | { type: 'send'; row: RowId }
    | { type: 'settle'; outcome: WriteOutcome['kind'] };

export type ListRow = { id: RowId; course: CourseWithLookup; open: boolean };
export type ListGroup = { count: number; rows: ListRow[] };

export function openList(courses: readonly CourseWithLookup[]): ListState;
export function listReducer(state: ListState, gesture: ListGesture): ListState;
export function listView(state: ListState): {
    toSettle: ListGroup;
    confirmed: ListGroup;
};
```

`RowId` est un texte fait du groupe, du nom et des tees. Deux lignes se comparent par `===`, et l'identifiant sert de `key` à React. La page ne le découpe jamais : elle le reçoit de `listView` et le rend dans un geste.

| Geste | Effet |
| --- | --- |
| `receive` | remplace les parcours |
| `toggle` | ouvre la ligne ; ouverte, la retire de `open` et de `held` ; sans effet si elle est `waiting` |
| `search`, `sort` | change le filtre ou le tri, revient à la page 1, referme tout |
| `turn` | change de page, referme tout, demande le focus sur « Confirmés » |
| `send` | met la ligne dans `waiting` et dans `held` |
| `settle` | vide `waiting` ; `accepted` retire la ligne de `held`, `refused` et `unanswered` l'y laissent ; `left` ne change rien, l'écran part |

Tous les gestes qui changent l'état finissent par la même fonction interne. Elle oublie les lignes `open` et `held` dont le parcours n'est plus là, puis cale `page` : celle du parcours confirmé que désigne `open`, sinon `page` ramenée à la dernière qui existe. `state.page` est donc toujours la page à l'écran, et `listView` la lit sans la corriger.

`waiting` n'est pas oubliée quand son parcours change de groupe : l'issue doit encore savoir quelle ligne la réponse a refermée.

Écarté :

- **garder `{ key, group }` comme objet** : il faut une fonction de comparaison à chaque usage, pour deux champs que rien ne lit séparément ;
- **donner les parcours à `listView` sans les mettre dans l'état** : ni la page suivie ni le focus ne se calculeraient dans le geste. Il resterait une correction pendant le rendu et une ref par destination.

### D2. Les parcours reçus entrent par un geste

`CoursesIndex` fait `useReducer(listReducer, courses, openList)`, puis, pendant le rendu :

```ts
if (courses !== state.courses) {
    dispatch({ type: 'receive', courses });
}
```

C'est l'ajustement d'état au changement d'une prop que React permet dans le composant lui-même, déjà employé par `useChangedSinceMount`. Il remplace les trois corrections actuelles. Un `useEffect` montrerait une image avec l'ancienne liste.

La relecture toutes les 2 s donne chaque fois un nouveau tableau, donc un second passage du seul `CoursesIndex` avant ses enfants : négligeable pour quelques dizaines de parcours.

### D3. Le focus est une demande, la page l'applique

`toggle` et `settle` demandent le titre quand la ligne refermée a quitté l'écran, ou quand la réponse a refermé la sienne. `turn` demande « Confirmés ». Les autres gestes laissent `focus` tel quel.

L'effet de la page dépend de `[focus]` seul. Comme chaque demande est un objet neuf, il part une fois par demande, même deux fois de suite pour la même destination, et la relecture ne le relance pas. Rien n'est à remettre à `null`.

La page garde ce qui dépend du DOM : le titre ne prend le focus que si `document.activeElement` est `body`, et « Confirmés » le prend toujours, puis vient en haut de l'écran sans animation.

Le calcul se fait dans `settle` parce que les parcours de la réponse sont déjà là (voir Context).

### D4. L'écriture reste à `useSingleWrite`

`useSingleWrite` garde `writing`, la ligne et la nature de l'écriture, qui désactive les contrôles et place l'attente (ADR 0018). Ses rappels envoient `send` au départ et `settle` à l'issue.

`waiting` répète la ligne de `writing`. C'est voulu : « une ligne ne se referme pas pendant son écriture » est une règle de la liste, et le module ne peut pas lire l'état d'un hook. Les deux changent dans les mêmes rappels, donc dans le même rendu, `left` compris, où les deux restent.

Écarté : passer `writing` dans `toggle`. La page devrait connaître la règle pour savoir quoi fournir.

### D5. Tests

`list-state.test.ts` porte les règles. `courses.test.tsx` garde ce qui demande un rendu : focus réel, boutons désactivés, saisie gardée, textes, mise en page, et au moins un parcours complet par geste.

Onze tests, soit 15 des 96 cas, quittent `courses.test.tsx`. Chacun a son équivalent sans rendu, sur les mêmes parcours et les mêmes valeurs :

| Test retiré de `courses.test.tsx` | Cas de `list-state.test.ts` qui le couvre |
| --- | --- |
| « does not open by itself a row whose course left the group and came back » | ligne ouverte, puis ligne refusée, dont le parcours part et revient : rien d'ouvert |
| « comes back to the first page after $gesture » (2 cas) | `search` « w » et `sort` « name » depuis la page 3 : page 1, 23 et 25 parcours |
| « closes the open row and the refused one after $gesture » (3 cas) | `search`, `sort` et `turn` : `open` et `held` vides |
| « stays on « 21–25 sur 25 » when $gesture » (2 cas) | Bethpage corrigé à 100, puis refermé, ou CALA NOVA ouvert : page 3, mêmes cinq parcours |
| « goes to « 11–20 sur 25 » by « Page précédente » » | `turn` vers 2 depuis cette page : page 2, rien d'ouvert |
| « shows « 21–24 sur 24 » once its rating is removed » | retrait accepté : page 3, 24 parcours, rien d'ouvert |
| « gives back the first 10 when the second page of 11 is emptied » | page 2 de 11, le onzième retiré : page 1, 10 lignes |
| « never cuts « À régler » in pages » | 11 parcours à régler : 11 lignes |
| « keeps « À régler » by name under the three sorts » | CALA NOVA (110), SANCTUARY COVE (140) : même ordre sous les trois tris |
| « focuses « Parcours » when a relaunch takes its row out of the search » | relance acceptée, lieu SGT vidé sous « farmingdale » : focus demandé sur le titre |
| « leaves the focus alone when a closed row stays on the page » | ligne ouverte puis refermée : aucun focus demandé |

Le focus réel reste couvert par « moves a confirmed proposal to « Confirmés »… », « keeps the refused BETHPAGE BLACK above « 21–25 sur 25 »… », « leaves « 70 » and the focus in « Rating »… » et « gives the focus to « Confirmés »… ». La page suivie reste couverte par « follows the open course corrected from 144 to 100… ».

Les tests de la section « writes » restent tous : chacun vérifie une saisie, un message ou un bouton.

Les parcours employés par les deux fichiers passent dans `resources/js/tests/courses.ts`, comme `reference-round.ts` : `make duplicates` refuse une copie.

### D6. Où vit quoi

- `list-state.ts` va dans `components/courses/`, à côté de ce qui s'en sert.
- `lib/courses.ts` reste à part : `isConfirmed`, `pageOf` et `PER_PAGE` servent aussi à `CourseRow` et `ListPager`, et ses fonctions ne connaissent ni ligne ni geste. `averageSlope` porte sur tous les parcours, pas sur l'état de la liste : la page continue de l'appeler.
- Pas d'ADR nouvelle. La décision tient dans un dossier de composants, et l'ADR 0018 reste vraie mot pour mot. `ARCHITECTURE.md` et `DESIGN.md` disent où vit l'état.
- Le design D4 de `redesign-courses-page` reste tel quel dans l'archive. Ce design remplace sa première phrase, « Tenu par `CoursesIndex` », et la façon dont elle est appliquée.

## Risks / Trade-offs

- [Un `settle` traité avant le `receive` de la même réponse ne demanderait pas le focus] → impossible avec le `flushSync` d'Inertia 3.9.1. Si une version future change cet ordre, les tests rendus ne le verront pas, car ils posent eux-mêmes les parcours d'abord. La passe navigateur vérifie le focus avec la vraie bibliothèque.
- [Un geste qui oublie la fonction de calage] → la page suivie, la dernière page vidée et les lignes disparues ont chacune un test.
- [Des tests rendus disparaissent] → la section 2 des tâches casse chaque règle et voit le test du module rouge avant tout retrait.

## Migration Plan

Aucune migration. Déploiement par l'image habituelle ; retour arrière en annulant les commits.
