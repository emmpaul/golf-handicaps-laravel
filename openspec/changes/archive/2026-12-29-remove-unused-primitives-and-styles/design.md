# Design

## Context

Le motif et le périmètre sont dans `proposal.md`. Le retrait complet a été essayé dans une copie jetable partie de ef72b66. Ce que l'essai a montré :

| Fait | Preuve |
| --- | --- |
| `<Calendar mode="single" />` seul ne déplace pas le focus | un test qui presse Flèche gauche depuis le 17 octobre 2026 lit encore « samedi 17 octobre 2026, sélectionné » ; avec `ref={ref}`, il lit « vendredi 16 octobre 2026 » |
| Le relais de `date-field.tsx` devient inutile | sans lui, tout `date-field.test.tsx` passe, « Choix au clavier » compris |
| Un nouveau rendu du champ calendrier ouvert recrée les boutons des jours | vrai avant comme après ; dans les deux cas, le focus revient sur le jour où il était |
| Aucune classe retirée ne sert encore | `vp check` et le build passent ; le CSS compilé perd des classes et n'en gagne aucune |
| La police du `body` vient du preflight | CSS compilé : `html` a `font-family: var(--default-font-family, …)`, et `--default-font-family` vaut `var(--font-sans)` |
| Le contour global suffit | `base.css` pose `outline: 2px solid var(--color-ink)` et `outline-offset: 2px` sur `:focus-visible` ; `--ring` vaut `var(--color-ink)` |

## Goals / Non-Goals

**Goals :**

- Chaque export, variante, option, classe et token qui reste a un lecteur dans l'application, dans la limite des constats de l'issue.
- Un retrait qui casserait un appelant se voit : `make lint` contrôle les types des primitives et de leurs appelants.

**Non-Goals :**

- Un test qui vérifie l'absence d'un fichier, d'une variante ou d'un token retiré : il ne prouverait aucun comportement.
- Réécrire les primitives au-delà des constats, ou les réaligner sur shadcn (ADR 0006).

## Decisions

### D1. Focus du calendrier : la primitive, pas son appelant

`CalendarDayButton` passe `ref={ref}` au `<Button>`. Dans `date-field.tsx` partent `DayButtonProps`, `RegistryDayButton`, `DayButton`, `components={{ DayButton }}` et les imports qu'ils demandaient. `Calendar` transmet déjà `locale` à ses jours. `CalendarDayButton` n'a alors plus d'importateur et n'est plus exporté.

`Calendar` garde `components`, `classNames` et `formatters` : ce sont des props de `DayPicker` qu'il compose avec les siennes. Sans la composition, un appelant qui les passerait effacerait celles du calendrier.

- *Supprimer l'effet de la primitive et garder le relais* : le prochain écran retomberait sur BUG-40.

### D2. Titre du calendrier : une seule chaîne

L33-4 garde la branche `label` sous une autre forme, X-code-mort-ts-6 la retire. Le retrait l'emporte : le seul appelant passe `captionLayout="dropdown"`. `caption_label` devient `"flex h-(--cell-size) items-center gap-1 rounded-(--cell-radius) text-label-14 select-none [&>svg]:size-3.5 [&>svg]:text-ink-2"`, avec son commentaire sur la zone de toucher. `captionLayout` n'est plus déstructuré : il passe par `{...props}`, et son défaut dans `DayPicker` est déjà `label`.

`data-selected-single` vaut `modifiers.selected`.

### D3. Pastilles : `default` seul nom neutre, `ok` retiré

`default` et `secondary` ont les mêmes classes. `default` reste, parce que `special-cases.tsx` rend `<Badge>` sans variante. `import-list.tsx` et `lookup-status.tsx` passent de `'secondary'` à `'default'`, type compris.

`ok` part. Aucun écran ne le demande : `course-ratings` dit qu'un parcours confirmé n'a pas de pastille, et `DESIGN.md` réserve ce vert à une bonne moyenne (`text-ok` de `scoring-stats.tsx`). `visual-theme` citait encore « confirmé », d'où le delta. Le token `--color-ok` reste.

`Badge` garde `data-slot="badge"`, écrit à la main, et perd `data-variant`, que rien ne lit.

- *Garder `ok` en réserve* : une ligne à réécrire le jour où un écran la demande.

### D4. Contour de focus : la règle de `base.css`, sans constante

Aux sept endroits, `outline-none` annule la règle globale, puis quatre classes la réécrivent à l'identique. Les cinq partent ensemble : laisser `outline-none` seul supprimerait le contour. Dans `score-grid.tsx`, `FOCUS` disparaît et `CELL` devient une simple chaîne.

La règle de `base.css` devient la seule source de ces contours, et aucun test ne la lisait. `touch-styles.test.ts`, qui a déjà les fonctions de lecture de `base.css`, gagne un test sur ses deux déclarations en littéraux.

- *Exporter `FOCUS_RING` ou un utilitaire `focus-ring`* (proposition de l'audit) : garderait l'annulation et la réécriture, sous un nom.
- *Interdire `outline-none` hors des primitives par un test* : `virtual-match-picks.tsx` l'emploie encore sur les lignes de la liste « + Ajouter », défaut hors périmètre. La preuve est un `git grep` dans la tâche.

### D5. Une source par propriété du `body`

| Propriété | Source gardée | Copies retirées |
| --- | --- | --- |
| fond du `body` | `body` de `base.css` | `body` d'`app.css` |
| fond de `html` | `html` d'`app.css` (teinte de Safari iOS) | aucune |
| encre | `body` de `base.css` | `body` d'`app.css` |
| police | `html` du preflight | `body` de `base.css`, `font-sans` de `html` et de `<body>` |
| lissage | `antialiased` de `<body>` | `body` de `base.css` |

Le `font-family` de `h1`, `h2`, `h3` reste : aucun constat ne le vise.

Dans la règle du mouvement réduit, `*` remplace `*:not(.keep-motion)`. La spécificité baisse sans effet : les quatre déclarations sont `!important`, et une déclaration importante de la couche `base` l'emporte sur les utilitaires.

### D6. Alias shadcn : aussi ceux que ce changement prive de lecteur

L16-4 cite `primary-foreground`, `muted-foreground`, `input` et `destructive-foreground`. Une fois `table`, `FieldDescription` et le `body` d'`app.css` partis, `foreground`, `primary` et `muted` n'ont plus de lecteur non plus : les laisser recréerait le défaut. Les sept partent, de `@theme inline` et de `:root`.

Restent `background` (`html`), `border` (règle `*`), `ring` (règle `*` et contours des primitives) et `destructive` (`aria-invalid:border-destructive` de `Button`).

`theme-contrast.test.ts` mesure alors les tokens que les composants emploient : `color-rule` au lieu d'`input`, `color-on-signal` sur `color-signal` au lieu de `destructive-foreground` sur `destructive`. Les trois exceptions gardent leurs ratios : 1,34, 2,18 et 2,88.

### D7. Ce qui reste malgré un constat

- `initialFocus` d'`AlertDialogContent` et son `??` : sans eux, un appelant qui passerait `undefined` rendrait le focus à « Supprimer », contre la spec de la feuille.
- `size = "lg"` d'`AlertDialogAction` : c'est la hauteur de 52 px de la spec.
- `sideOffset = 4` de `PopoverContent`, qui n'est pas le défaut de base-ui. `align` perd le sien, égal à celui de base-ui.

### D8. `--dur-enter` : supprimé

`lib/motion.ts` écrit l'entrée de page en style en ligne, « 320 ms » et « 420 ms » côte à côte. Lui faire lire un token pour une seule des deux durées couperait la phrase en deux. `DESIGN.md` garde les 420 ms dans « Entrée de page ».

### D9. Pas de nouvelle ADR

Aucune décision d'architecture n'est prise. Dans l'ADR 0006, une conséquence change : le dessin SVG de la marque n'existe plus que dans `favicon.svg`.

## Risks / Trade-offs

- [Une classe retirée servait à un élément que l'essai n'a pas vu] → La tâche 6.1 compare les styles calculés de chaque élément des pages touchées, avant et après.
- [Le contour de focus disparaît à un endroit] → Le test de D4 garde la règle, la tâche 5.3 mesure les sept endroits au clavier.
- [Un futur écran veut une primitive retirée] → L'historique git la rend. ADR 0006 : les primitives appartiennent au projet et ne suivent pas l'amont.
- [L'issue #94 reprend deux constats réglés ici] → La proposition les nomme ; sa propre proposition revérifie le code.
