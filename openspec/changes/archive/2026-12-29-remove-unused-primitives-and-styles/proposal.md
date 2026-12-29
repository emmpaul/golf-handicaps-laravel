# Proposition : retirer les primitives, variantes et styles sans appelant

## Why

`resources/js/components/ui` vient du gabarit shadcn et porte bien plus que ce que l'application rend : `table.tsx` entier, sept sous-composants de `field.tsx`, `separator.tsx`, des variantes de boutons et de pastilles, le mode plage du calendrier. `base.css` garde des classes qu'aucun élément ne porte et redit le preflight de Tailwind. On ne voit plus ce que le design emploie vraiment.

Trois de ces restes cachent un bogue, dont aucun n'atteint un écran aujourd'hui :

- **BUG-40** : `CalendarDayButton` ne relie pas sa ref au bouton. Seul un relais écrit dans `date-field.tsx` fait marcher les flèches ; un autre écran qui rendrait `<Calendar mode="single" />` ne déplacerait pas le focus.
- **BUG-30** : `BrandMark`, que rien n'importe, peint avec le token supprimé `--color-paper`.
- **BUG-56** : le test des chiffres alignés rougit si un commentaire précède la règle `.num`, que rien n'emploie.

Les 31 constats de l'audit du 25 décembre 2026 (issue #92) ont été revérifiés sur le commit ef72b66. Le retrait complet a été essayé dans une copie jetable : lint, types, 1387 tests Vitest et build étaient verts, pour environ 750 lignes nettes en moins.

## What Changes

- **Calendrier** : `CalendarDayButton` relie sa ref au bouton et le relais de `date-field.tsx` part (BUG-40, L33-1). Les plages, les numéros de semaine, les classes RTL, `buttonVariant` et la branche `label` du titre partent aussi (L33-2, X-code-mort-ts-6, L33-4).
- **Primitives supprimées** : `table` et son test, `separator`, `BrandMark` (L34-1, L34-2, L23-1, BUG-30).
- **Sous-composants supprimés** : sept de `field`, trois de `popover`, `AlertDialogMedia`, `AlertAction`, `NativeSelectOptGroup` ; `AlertDialogOverlay` et `AlertDialogPortal` ne sont plus exportés (L34-2, L34-3, L34-4, L33-5, L33-7).
- **Options supprimées** : orientations de `Field`, `size` de `NativeSelect`, `side` et `alignOffset` de `PopoverContent`, `variant` et `size` d'`AlertDialogCancel` (L34-5, L34-6, L34-7, L33-6, X-code-mort-ts-5).
- **Variantes supprimées** : `secondary` et `link` de `Button`, ses tailles `xs`, `icon-xs`, `icon-sm` et `icon-lg` ; `outline`, `ghost`, `link`, `ok` et `secondary` de `Badge`, qui rend un simple `span` (L33-8, L33-9, L33-10, X-code-mort-ts-5).
- **Lignes sans effet** dans les primitives : `"use client"`, `cn(className)` seul, `type` repassé par `Input`, commentaire en double de `ToastPill` (L33-3, L33-4, L34-8, L34-9, L34-12).
- **Styles** :
  - `base.css` perd `.container`, `.num`, `.visually-hidden`, `.keep-motion` et les règles que le preflight pose déjà (L16-1, L16-6, L16-8, BUG-56) ;
  - `app.css` perd le `@source` de la pagination et les alias shadcn sans lecteur (L16-4, L16-5) ;
  - `tokens.css` perd `--dur-enter` et quatre `--z-*` (L16-2, L16-3) ;
  - le fond, l'encre, la police et le lissage du `body` n'ont plus qu'une source chacun (L16-7).
- **Contour de focus** (X-doublons-semantiques-31, « À trancher ») : les sept endroits perdent `outline-none` et les quatre classes qui le défont. La règle `:focus-visible` de `base.css` donne le même contour, et un test la garde désormais (design D4).
- **Textes** : `DESIGN.md`, l'ADR 0006, le docblock de `GenerateAppIcons` et les commentaires de tests ne nomment plus ce qui est retiré.

Le rendu ne change sur aucun écran.

Non-objectifs :

- retirer les classes de contour répétées dans les primitives, `logout-button.tsx`, `import-tile.tsx`, `segmented-control.tsx` et `players/index.tsx` : l'issue ne les vise pas, et `controls.test.tsx` exige celles de `Button` et d'`Input` ;
- donner le contour de focus aux lignes de la liste « + Ajouter » de la partie virtuelle (`virtual-match-picks.tsx`), qui ne montrent au clavier qu'un changement de fond : ce défaut existe déjà et change le rendu, il demande son propre changement ;
- élaguer les classes de `FieldGroup` et de `FieldLabel` prévues pour des enfants que l'application ne rend pas : l'issue ne les cite pas ;
- le reste de l'issue #94. Ses constats L28-1 (relais de `date-field.tsx`) et L32-8 (contour de focus), ainsi que la partie d'un troisième qui fixe `variant` et `size` dans `AlertDialogCancel`, sont réglés ici et y seront sans objet.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `visual-theme` :
  - « Pastilles d'état » ne cite plus « confirmé », et « Palette du design » ne donne plus la couleur de confirmation à une rating confirmée : `course-ratings` dit déjà qu'un parcours confirmé n'a pas de pastille ;
  - « Focus visible au clavier » gagne les scénarios des contrôles dont les classes de contour partent.

Le clavier du calendrier reste celui de `rounds`, « Calendrier utilisable au clavier et au doigt », inchangé.

## Impact

- **Code** : `resources/js/components`, `resources/css`, `resources/views/app.blade.php`, des fichiers de test, `DESIGN.md`, l'ADR 0006, `CHANGELOG.md`. Le CSS compilé passe d'environ 81 à 71 Ko.
- **Application** : aucune page, route, table ni dépendance ne change. PHP ne change que par un commentaire et la classe du `body`.
- **Accès et confidentialité** : rien ne change. Aucune donnée n'est lue ni envoyée autrement.
- **Dépendances** : `trim-root-and-build-files`, archivé, qui a étendu `make lint` aux primitives : un appel à une variante retirée y devient une erreur de type. Les quatre changements ouverts ont toutes leurs tâches cochées, et aucun ne touche `visual-theme`.
- **Retour arrière** : annuler la pull request, ou redéployer l'image précédente par `IMAGE_TAG`. Aucune donnée ne change.
