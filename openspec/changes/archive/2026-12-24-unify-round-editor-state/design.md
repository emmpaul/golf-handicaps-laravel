# Design : réunir l'état de l'éditeur de round

## Context

Voir `proposal.md` pour le besoin. Tout est sous `resources/js/components/round-editor/`.

- `form-state.ts` : `EditorState` est la carte avec une `key` stable par ligne (`crypto.randomUUID()`), `editorReducer` ne change que cette carte.
- `round-editor.tsx` tient à côté `duplicateOf` et `touched`, et calcule `card`, `problems` et `invalid`. `change()` existe pour effacer le doublon à chaque modification.
- `checkRoundCard` (`lib/round-checks.ts`) désigne une case de joueur par la position de sa ligne : `player0:3`, `player0:out`, `player0:player`. Ce format est aussi celui du serveur et de la table partagée (ADR 0009).
- `gridRows` et `line-players.tsx` refont ces clés par position, et `touched` les retient. `removeLine` retire par `key` : c'est le bogue.
- `saving` et la pause de la sauvegarde automatique suivent les rappels d'une visite Inertia.

## Goals / Non-Goals

**Goals :**

- Rendre le décalage impossible par construction, au lieu de recalculer les marques à chaque retrait.
- Un seul endroit connaît la position d'une ligne dans une clé de case.

**Non-Goals :**

- Une abstraction de formulaire réutilisable : un seul éditeur s'en sert.
- Un nouveau contrat pour `ScoreGrid`, `DistancesBlock`, `EditorSaveBar` ou `useCorrectionAutosave`.

## Decisions

### D1. À l'écran, une case se nomme par la `key` de sa ligne

L'écran désigne une case de joueur par `<key>:3`, `<key>:out` ou `<key>:player`. Les autres clés (`courseName`, `par:3`, `distance:3`…) ne changent pas.

- `gridRows` donne `line.key` comme `key` de rangée. `ScoreGrid` compose déjà ses clés avec `row.key` et n'a que le commentaire de `GridRow` à corriger. Ses cases gardent aussi leur identité React quand une ligne précédente part.
- `LinePlayers` prend `playerCell(line.key)`, une fonction de `form-state.ts` qui rend `<key>:player`, aux deux endroits qui composaient la clé.
- `setCell` et `setTotal` cherchent la ligne par sa `key` au lieu de lire un numéro dans `player<n>`.
- `shownInvalidCells` reçoit les lignes et traduit chaque `player<n>:` d'un problème en `<key>:`, lu par une expression régulière, avant de la comparer aux cases quittées. C'est la seule traduction.

Les cases quittées d'une ligne retirée restent dans l'ensemble, sans effet : une `key` ne sert jamais deux fois. Aucun nettoyage à écrire.

Écarté :

- renuméroter `touched` dans `removeLine` : la règle « position » resterait partagée entre trois fichiers, et le prochain geste sur les lignes pourrait l'oublier ;
- mettre la `key` dans les problèmes de `checkRoundCard` : le format est partagé avec PHP (ADR 0009).

### D2. Un état, des gestes, une vue

`form-state.ts` reste le module de l'état et gagne ce qui vivait dans `RoundEditor` :

```ts
export type FormState = {
    card: EditorState;
    leftCells: ReadonlySet<string>;
    duplicateOf: string | null;
};

export type FormGesture =
    | EditorAction
    | { type: 'leave'; cell: string }
    | { type: 'duplicateFound'; roundId: string }
    | { type: 'duplicateDismissed' };

export function openForm(card: EditorState): FormState;
export function formReducer(state: FormState, gesture: FormGesture): FormState;
export function formView(
    state: FormState,
    options: { flagUntouchedEmpty: boolean },
): { roundCard: RoundCard; problems: Problem[]; invalid: ReadonlySet<string> };
```

- Chaque `EditorAction` change la carte et remet `duplicateOf` à `null`. `leave` n'y touche pas : quitter une case ne modifie pas la carte. Une case déjà quittée rend le même état, donc aucun rendu.
- `RoundEditor` fait `useReducer(formReducer, initial, openForm)` et un seul `useMemo` sur `formView`. `change()`, `leave()`, `touched` et `duplicateOf` en disparaissent. `submit` envoie `roundCard`, et `gridRows` lit `state.card`.
- `editorReducer` et `shownInvalidCells` ne sont plus exportés : seul ce fichier s'en sert.
- `EditorState` garde son nom et sa forme. Les trois pages, `autosave.ts` et leurs tests ne changent pas ; `useCorrectionAutosave` reçoit `state.card`, dont la référence ne bouge pas quand on quitte une case.

`flagUntouchedEmpty` reste une option de la vue, pas une part de l'état. Sur l'écran d'un import, la prop `editor.fromReading` passe à `false` quand la page est relue après l'enregistrement d'une correction ; la figer à l'ouverture changerait le comportement actuel.

`gridRows` reste dans `round-editor.tsx` : noms et couleurs sont de l'affichage. `saving` y reste aussi, avec la visite qu'il suit.

Écarté :

- un second fichier `editor-state.ts` par-dessus `form-state.ts` : deux modules pour un état, et chaque fichier qui importe `form-state` à trier entre les deux ;
- un hook `useRoundEditor` : il faudrait un rendu pour tester des règles qui n'en ont pas besoin.

### D3. Le correctif d'abord, dans le même changement

D1 est livré seul, avec ses tests, puis D2 range l'état. D1 n'est pas provisoire : D2 garde ses clés telles quelles. Le correctif peut donc se relire, ou se reprendre, sans le regroupement.

### D4. Deux niveaux de tests

- `round-editor.test.tsx` porte les quatre scénarios de la spec : le bogue venait de l'accord entre la grille, la liste des joueurs et les cases quittées, que seul un rendu exerce.
- `form-state.test.ts` porte les règles du module : marques, doublon, limites du nombre de lignes, totaux lus, parcours connu, carte envoyée. Les tests existants restent, comme garde du regroupement.

### D5. Pas de nouvelle ADR

La décision tient dans un dossier de composants, et l'ADR 0009 reste vraie mot pour mot. `ARCHITECTURE.md` et `DESIGN.md` disent où vit l'état.

## Risks / Trade-offs

- [Un problème désigne une position qui n'existe pas] → impossible : `formView` calcule les problèmes et la traduction à partir de la même carte.
- [`leave` relance les contrôles, que `useMemo` évitait] → accepté : `checkRoundCard` parcourt une centaine de valeurs, déjà à chaque frappe, et seulement la première fois qu'une case est quittée.
- [Deux formes de clés de case coexistent] → les types restent `string` ; le commentaire de `FormState` et celui de `GridRow` disent laquelle est à l'écran.

## Migration Plan

Aucune migration. Déploiement par l'image habituelle ; retour arrière en annulant les commits.
