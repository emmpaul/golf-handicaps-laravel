# Design : une écriture à la fois, une seule issue

## Context

Voir `proposal.md` pour le besoin. Les faits ci-dessous ont été lus dans Inertia 3.9.1 et dans le dépôt.

Ordre des rappels d'une visite, après `onStart` :

| Fin                                                        | Rappels                                             |
| ---------------------------------------------------------- | --------------------------------------------------- |
| Acceptée                                                   | `onFlash` s'il y a un flash, `onSuccess`, `onFinish` |
| Refusée sous un champ                                      | `onError`, `onFinish`                               |
| Refusée par une `DomainException`                          | `onFlash` (toast `error`), `onSuccess`, `onFinish`  |
| Coupée par le réseau                                       | `onNetworkError`, `onFinish`                        |
| Erreur HTTP sans page Inertia (500)                        | `onHttpException`, `onFinish`                       |
| Interrompue par une autre visite                           | `onCancel`, `onFinish`                              |

- Toute visite sans `async` interrompt la précédente (`syncRequestStream.interruptInFlight()`). Le poll et `router.reload` sont `async` : ils n'interrompent rien.
- La sauvegarde automatique d'une correction et la file des photos passent par `fetch`, hors de ce flux.
- `round-editor.tsx` (`createPlayer`) ne retient que `onError` : toute autre fin rend `null`, que `line-players.tsx` lit comme une réussite.
- `course-action.tsx` et `pages/courses/index.tsx` ont déjà la règle, avec un état `writing` tenu par la page.
- Le composant `<Form>` lit ses props à l'envoi et appelle `onFinish` même si le formulaire a été démonté entre-temps.
- Un bouton d'envoi désactivé empêche aussi l'envoi par Entrée : c'est le comportement du navigateur, sur lequel s'appuie déjà la page Parcours.

## Goals / Non-Goals

**Goals :**

- Aucun écran ne lit plus les rappels d'Inertia : il reçoit une issue.
- L'oubli d'une fin devient impossible : sans rappel reconnu, l'issue est « sans réponse ».

**Non-Goals :**

- Un verrou commun à toute l'application : chaque écran a sa liste de boutons.
- Bloquer la navigation, ou défaire une écriture interrompue.

## Decisions

### D1. Un module, quatre issues

`resources/js/lib/single-write.ts` :

```ts
export type WriteOutcome =
    | { kind: 'accepted'; page: Page<SharedPageProps>; flash: FlashData }
    | { kind: 'left' }
    | { kind: 'refused'; errors: Errors }
    | { kind: 'unanswered' };

export function writeCallbacks(reactions: {
    onStart?: () => void;
    onSettled?: (outcome: WriteOutcome) => void;
}): Pick<
    VisitCallbacks,
    'onStart' | 'onFlash' | 'onSuccess' | 'onError' | 'onFinish'
>;
```

- `onStart` remet l'issue à `unanswered` et retient `window.location.pathname`. `<Form>` reçoit ses rappels au rendu, pas à l'envoi : rien ne se calcule donc à la création.
- `onError` donne `refused` avec ses erreurs. `onSuccess` donne `left` si le chemin de `page.url` a changé, `refused` avec `errors: {}` si le flash porte un toast `error`, sinon `accepted`.
- `onFinish` rend l'issue, une seule fois. Un rappel arrivé après lui est ignoré.
- `left` couvre l'enregistrement et la suppression d'un round, ainsi que la session fermée, qui mène à `/login`. Sans elle, `createPlayer` chercherait `players` dans la page de connexion.
- `accepted` porte la page, où l'éditeur trouve le joueur créé, et le flash, où il lit `duplicate`.
- Interruption, réseau et erreur HTTP donnent la même issue : aucun écran ne réagit différemment. Le message « Hors ligne : rien n'a été envoyé. » reste à `lib/offline.ts`.

Écarté : `router.on('start' | 'finish')`, comme `lib/prefetch.ts` et `lib/offline.ts`. Il dirait qu'une écriture est en cours, pas laquelle ni comment elle finit.

### D2. Un hook tient l'attente

Dans le même fichier :

```ts
export function useSingleWrite<Write>(): {
    writing: Write | null;
    track: (
        write: Write,
        reactions?: Parameters<typeof writeCallbacks>[0],
    ) => ReturnType<typeof writeCallbacks>;
};
```

- Le composant qui possède tous les boutons concernés appelle le hook une fois. `writing !== null` désactive ; la valeur de `writing` dit où afficher l'attente.
- `writing` revient à `null` à la fin de la visite, avant `onSettled`, dans le même rendu. Après `left`, il reste : le bouton ne se réactive pas avant la page suivante (spec `loading-feedback`, « Attentes de l'éditeur de round »).
- Le hook n'ajoute pas `preserveScroll` : la suppression d'un round ouvre une autre page, en haut. Chaque appel garde ses options.

Écarté :

- des visites `async`, qui ne s'interrompent pas : deux réponses peuvent arriver dans le désordre, et la plus ancienne remplacerait la page de l'autre. Le mainteneur a aussi tranché pour une écriture à la fois ;
- un verrou unique dans un module global : il désactiverait des boutons que les réponses du mainteneur laissent actifs, et survivrait à la page.

### D3. Ce que tient chaque écran

| Écran              | Hook dans     | `Write`                                                    |
| ------------------ | ------------- | ---------------------------------------------------------- |
| Éditeur            | `RoundEditor` | `{ kind: 'save' }` ou `{ kind: 'create'; key: string }`    |
| Joueurs            | `PlayersIndex` | une chaîne par formulaire : son `errorBag`, ou `alias.id` pour une croix |
| Importer           | `ImportList`  | `{ importId: string; kind: 'retry' \| 'delete' }`          |
| Parcours           | `CoursesIndex` | `RowId & { kind: CourseWriteKind }`                       |
| Suppression d'un round | `DeleteRound` | `'delete'`                                             |

- **Éditeur.** `createPlayer` rend une `Promise<WriteOutcome>`. `LinePlayer` ne ferme le formulaire que sur `accepted` ; `NewPlayerForm` affiche `errors.name` sur `refused` et rien sur les autres issues. `LinePlayers` reçoit `busy` et la `key` de la ligne en création. `EditorSaveBar` reçoit `busy`, faux par défaut, en plus de `saving` : l'un désactive, l'autre affiche l'attente. `autosave.pause()` et `resume()` ne suivent que l'enregistrement, et `resume()` ne part pas après `left`.
- **Joueurs.** Les rappels passent en props de `<Form>` (`{...track(errorBag)}`), car son `options` ne les accepte pas. L'attente se lit dans `writing`, plus dans `processing` : elle réapparaît donc si le joueur est refermé puis rouvert avant la réponse.
- **Importer.** L'état monte d'`ImportLine` et de `DeleteImport` à `ImportList`. Les liens d'une ligne se désactivent si `writing` porte son `importId`. La feuille ne reste ouverte que sur `unanswered` ; un refus par toast la ferme, comme aujourd'hui. Toucher le voile la ferme pendant l'attente, comme aujourd'hui : c'est là que la liste redevient accessible.
- **Parcours.** `CourseWrites` se réduit à `sending`, `busy` et `visitOptions(kind)`. La page garde sa réaction : `held` au départ, `release` sur `accepted`, `answered` à toute fin.

### D4. Un adaptateur de test joue les fins

`resources/js/tests/writes.ts` prend les options reçues par un verbe du routeur et joue une fin entière, dans l'ordre du tableau ci-dessus, sous `act` : `start`, `accept({ url, props, flash })`, `refuse(errors)`, `refuseByToast(message, { props })`, `lose()` et `interrupt()`. `url` vaut par défaut l'adresse courante, `props` un objet vide. Les assertions à l'écran des tests existants ne changent pas, sauf celle que `proposal.md` nomme.

jsdom n'exécute pas de vraie visite : l'adaptateur recopie l'ordre d'Inertia 3.9.1. La passe navigateur, réseau coupé, le confronte à la vraie bibliothèque.

### D5. ADR 0018

Le module devient la règle de toute écriture par visite Inertia, présente et future : c'est une décision d'architecture. `docs/adr/0018-une-ecriture-inertia-a-la-fois.md` la porte, avec les deux alternatives de D2. Elle arrive avec le hook.

## Risks / Trade-offs

- [Une issue `left` sans changement de composant laisserait les boutons désactivés] → aucun cas aujourd'hui : l'éditeur et la feuille d'un round disparaissent avec leur page. La docblock du hook le dit.
- [« Fermer » pendant l'attente d'un renommage démonte le formulaire : le refus qui arrive ensuite ne s'affiche pas] → comportement actuel, gardé : le mainteneur laisse « Fermer » actif.
- [Toucher « Vérifier » d'un autre import, un onglet ou un lien interrompt encore l'envoi] → choix du mainteneur pour les imports ; la page quittée ne montre plus de bouton à réactiver.
- [À la fermeture de la feuille pendant une suppression, « Supprimer » est désactivé et ne peut reprendre le focus] → accepté : il redevient actif à la réponse, et l'import disparaît si elle est favorable.
- [Une mise à jour d'Inertia change l'ordre des rappels] → un seul fichier à corriger, et son adaptateur.
- [Deux appareils créent le même joueur au même instant : le refus arrive par un toast, et `resetOnSuccess` vide le champ de la page Joueurs] → course rare, déjà présente, laissée hors du changement. L'éditeur, lui, garde le nom.

## Migration Plan

Aucune migration. Déploiement par l'image habituelle ; retour arrière en annulant les commits.
