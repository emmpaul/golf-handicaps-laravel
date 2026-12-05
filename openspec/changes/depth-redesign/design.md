# Design

## Context

- Le thème vit dans `resources/css/tokens.css` (palette fermée sous `@theme static`, qui vide `--color-*`, `--text-*`, `--radius-*`, `--shadow-*`) et `resources/css/app.css` (variables shadcn des primitives pointées sur les tokens, zones sûres). `DESIGN.md` en est la description de référence, l'ADR 0013 la décision.
- Aujourd'hui : trois surfaces (`surface-1` `0.17`, `surface-2` `0.2`, `surface-3` `0.22`), deux filets (`rule` `0.27`, `rule-soft` `0.21`), une ombre (`shadow-float`), des listes posées à même le fond sous un libellé de section qui porte un filet. Les surfaces sont employées dans 25 fichiers de `resources/js`, les filets entre lignes dans 17.
- Garde-fous : `theme-tokens.test.ts` (chaque token contre un littéral), `theme-contrast.test.ts` (hex de chaque token, paires de texte et de marque, liste littérale des trois exceptions avec leur ratio, classement de chaque token de couleur), `theme-sources.test.ts` (aucune couleur en dur dans `.ts` et `.tsx`), `lib/utils.test.ts` (`cn` connaît chaque style de `tokens.css`), `tabular-figures`, `reduced-motion`, `motion`.
- Source de la direction : la fiche `linear.app` de getdesign.md (gratuite), lue par le serveur MCP getdesign. Elle décrit le site marketing de Linear : fond presque noir, quatre surfaces, trois forces de filet, cartes de 12 px à bordure de 1 px, liseré blanc sur le bord haut des panneaux levés, anneau de focus de 2 px, aucune ombre portée. On en reprend la structure, ni le nom, ni la couleur lavande, ni les polices (propriétaires).
- Les ratios de ce document sont calculés par la formule de `resources/js/tests/palette.ts` (OKLCH → sRGB linéaire de CSS Color 4, luminance WCAG sans arrondi) ; elle redonne les ratios actuels de la spec (6,98, 5,10, 2,18, 2,88).

## Goals / Non-Goals

**Goals :**

- Trois niveaux lisibles sur un téléphone : le fond, la carte, ce qui est posé dans la carte. Chaque niveau se distingue par sa surface, son filet et, pour la carte, son ombre et son liseré.
- Un seul vocabulaire de carte pour toutes les pages, porté par une primitive.
- Aucune valeur hors des tokens ; les garde-fous existants restent les juges, avec leurs littéraux mis à jour.

**Non-Goals :**

- Changer `bg`, l'échelle typographique, les couleurs porteuses de sens, les couleurs de joueur, le cadre, le mouvement ou le focus.
- Relever une exception de contraste (proposition, non-objectifs).
- Changer un contenu, un libellé, un ordre de blocs ou un comportement.

## Decisions

### D1. Tokens

`tokens.css` garde son bloc `@theme static`. Valeurs changées ou ajoutées (hex sRGB calculés) :

| Token | Avant | Après | Hex | Rôle |
| --- | --- | --- | --- | --- |
| `--color-bg` | `0.13 0.005 260` | inchangé | `#060709` | fond de page |
| `--color-surface-1` | `0.17 0.006 260` | `0.185 0.007 260` | `#111316` | carte, feuille, tuiles, sélecteur posé sur le fond |
| `--color-surface-2` | `0.2 0.006 260` | `0.215 0.007 260` | `#181A1D` | carte en avant, barre d'onglets, champ, sous-total et case de STATS dans une carte, pastille d'alias, fond de photo |
| `--color-surface-3` | `0.22 0.006 260` | `0.245 0.008 260` | `#1E2124` | case de coups, pastille neutre, bouton bloqué |
| `--color-surface-4` | — | `0.275 0.008 260` | `#25282C` | appui sur une ligne de carte, position choisie d'un contrôle posé sur `surface-3` |
| `--color-rule-soft` | `0.21 0.006 260` | `0.24 0.007 260` | `#1D1F23` | filet entre deux lignes d'une carte |
| `--color-rule` | `0.27 0.008 260` | `0.29 0.008 260` | `#292B2F` | bordure de carte, bouton à contour, onglet de joueur non choisi, pointillés |
| `--color-rule-strong` | — | `0.35 0.01 260` | `#373B40` | contour de champ (exception, D6), bordure d'une carte en avant |
| `--color-bar` | `0.3 0.008 260` | `0.33 0.008 260` | `#33353A` | barre d'un différentiel qui ne compte pas, posée sur une carte |

Les surfaces montent de 0,015 à 0,025 en luminosité : sur `#060709`, les écarts actuels (0,04 entre le fond et `surface-1`) se perdent sous un écran à pleine luminosité. Une quatrième surface donne un cran au-dessus de `surface-3` sans recourir à l'opacité. `rule-strong` remplace `rule` comme contour de champ : un champ posé dans une carte (D4) a besoin d'un contour plus net que la bordure de la carte qui le porte.

**Alternatives écartées.** Changer aussi `bg`, vers le `#010102` de Linear ou plus clair : tout changement de fond se reporte dans les PNG d'icônes, `favicon.svg`, le manifest, `theme-color`, `app.blade.php` et `offline.html`, avec cinq tests Pest, sans gain visible sur la profondeur. Reprendre les valeurs de Linear telles quelles (`#0f1011`, `#141516`…) : elles sont plus sombres que les nôtres et aggraveraient le défaut corrigé ici.

### D2. Ombres et liseré

`--shadow-float` cesse d'être unique. Trois tokens :

| Token | Valeur | Porté par |
| --- | --- | --- |
| `--shadow-card` | `inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 1px 2px rgba(0, 0, 0, 0.4), 0 8px 24px rgba(0, 0, 0, 0.35)` | cartes, cartes en avant, groupe de tuiles de l'import |
| `--shadow-float` | `inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 10px 30px rgba(0, 0, 0, 0.5)` | barre d'onglets, bouton Importer, toast |
| `--shadow-overlay` | `inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 0 48px rgba(0, 0, 0, 0.6)` | feuille, popover, calendrier |

Sur un fond presque noir, une ombre noire ne se voit qu'au bord : la profondeur se lit d'abord par la surface plus claire et par le liseré du haut, que Linear décrit comme « subtle white edge highlight ». Le liseré est la composante `inset` de chaque ombre, pas une bordure : la bordure de 1 px reste celle de la carte, et le liseré tombe dans le premier pixel sous elle. L'ombre superposée est symétrique (`0 0 48px`) parce qu'elle sert à la feuille, qui monte du bas, comme au popover, qui descend.

Les `rgba()` vivent dans `tokens.css`, que `theme-sources.test.ts` ne lit pas : la règle « aucune couleur en dur » vise `.ts` et `.tsx`.

`lib/utils.ts` déclare `shadow: ['card', 'float', 'overlay']` dans `extendTailwindMerge`, et `lib/utils.test.ts` le vérifie : sans cela, `cn('shadow-card', 'shadow-overlay')` garderait les deux classes.

**Alternative écartée.** Deux niveaux (carte, flottant) : la feuille et le popover passent au-dessus de cartes qui ont déjà leur ombre ; la même ombre que la barre d'onglets ne les détache pas.

### D3. Primitive `Card`

`resources/js/components/ui/card.tsx`, possédée par le projet comme les autres primitives (ADR 0006) :

```tsx
<Card variant="default" | "featured" className=…>…</Card>
```

- `default` : `rounded-12 border border-rule bg-surface-1 shadow-card`.
- `featured` : `rounded-12 border border-rule-strong bg-surface-2 shadow-card`.
- `data-slot="card"`, élément `div` ; les listes gardent leur `ul` ou `ol` et leur nom accessible, posés dans la carte. `overflow-hidden` pour que l'appui d'une ligne suive les coins.
- Les lignes d'une liste : `divide-y divide-rule-soft`, chacune avec `px-4` ; leur hauteur ne change pas. La largeur utile perd 32 px (16 px de chaque côté) ; les grilles larges (carte de score, éditeur, grille des coups) prennent `px-3` et passent la vérification à 320 px (risque R1).

`SectionLabel` perd son filet et `pb-2.5` ; il prend `mb-2` au-dessus de la carte. Il reste un `h2` qui nomme la liste.

**Alternatives écartées.** Une classe CSS `.card` dans `app.css` : elle échapperait à `cn` et aux tests de primitives. Le `Card` de shadcn tel quel (`CardHeader`, `CardContent`, `CardFooter`) : nos cartes n'ont ni en-tête ni pied, le libellé de section reste dehors.

### D4. Règle d'empilement

Un élément posé dans une carte prend la surface du cran au-dessus de celle de la carte. Conséquences :

- champs (`input`, `native-select`, case de l'éditeur) : `bg-surface-2`, contour `rule-strong`. Chaque champ est posé dans une carte : l'écran du code, l'ajout d'un joueur, le haut de l'éditeur (parcours, tees, date) et la grille de l'éditeur deviennent des cartes ;
- sous-totaux de la carte de score et cases par par de STATS : `surface-2` ;
- pastille neutre, case de coups, bouton bloqué : `surface-3`, inchangé dans son rôle ;
- appui sur une ligne de carte : fond `surface-4` en plus de l'opacité 0,6 de l'appui actuel, mêmes durées.

Les éléments posés sur le fond (groupe de tuiles de l'import, sélecteur « Écart » / « Complet », onglets de joueur) gardent `surface-1` ou leur fond transparent ; le groupe de tuiles prend `shadow-card`.

### D5. Cartes en avant

Trois exactement, pour que la mise en avant garde son sens : « DERNIER ROUND » de l'accueil, l'index de la page Handicaps (et « — » sans index), l'étape finale de la page « Calcul de l'index ». Le reste est en carte `default`. Le classement net d'un round reste `default` : chaque ligne y porte déjà un nombre en 44 px, et le « 1ER » ambre désigne le vainqueur.

### D6. Contraste

Nouvelles paires de texte, toutes au-dessus de 4,5:1 : `ink` et `ink-2` sur `surface-4` (13,60 et 5,15) ; `accent`, `signal`, `info`, `ok` sur `surface-1` (8,91, 6,47, 10,44, 10,48) ; `ink-2` sur `surface-3` passe de 6,01 à 5,63. `over` sur `surface-1` vaut 4,72 (marque, seuil 3).

Les trois exceptions de la décision Q4 gardent leurs paires et changent de fond de mesure, puisque leurs éléments vivent désormais dans une carte :

| Exception | Paire | Avant | Après |
| --- | --- | --- | --- |
| contour de champ | `input` (`rule-strong`) sur `surface-1` | `rule` sur `bg`, 1,34 | 1,65 |
| case décochée | `ink-4` sur `surface-1` | sur `bg`, 2,18 | 2,02 |
| bouton rouge | `on-signal` sur `signal` | 2,88 | 2,88 |

Le contour de champ gagne en visibilité ; la case décochée en perd un peu (2,18 → 2,02), parce que sa carte est plus claire que le fond. Le mainteneur a gardé ces valeurs pour suivre le design ; le prix reste une moins bonne visibilité pour les personnes malvoyantes, que l'ADR 0017 reconduit.

`theme-contrast.test.ts` : la liste des tokens hors des paires passe de quatre à cinq (`ink-3`, `ink-4`, `bar`, `rule-soft`, `rule`) ; `rule-strong` est classé par l'exception, l'alias `input` pointant sur lui ; `surface-4` entre dans les paires de texte.

### D7. Variables shadcn

`app.css` : `--input` passe de `var(--color-rule)` à `var(--color-rule-strong)` ; `--border` reste `rule` ; `--muted` passe de `surface-1` à `surface-2`, pour que les primitives qui l'emploient (calendrier, popover) se détachent de la carte qui les ouvre.

### D8. ADR 0017 et documents

ADR 0017 « Refonte en profondeur » : remplace en partie l'ADR 0013 pour la palette des surfaces et des filets, l'ombre unique et les listes à plat ; garde le reste (thème sombre seul, Geist, couleurs porteuses de sens, cadre, mouvement, exceptions Q4). L'ADR 0013 passe à « Remplacée en partie par 0017 », la table de `docs/adr/README.md` suit. `DESIGN.md` réécrit sa direction, son tableau de tokens, ses rayons et ombres, son contraste et ses composants (`Card`). `ROADMAP.md` gagne l'entrée 26. `CHANGELOG.md` gagne ses lignes sous `[Unreleased]` (règles dans `AGENTS.md`).

### D9. Passe écran par écran et captures

Un écran par tâche, dans l'ordre des tâches 6 et 7. Pour chacun : test Vitest rouge sur les classes de carte, recomposition, vert, puis capture avant et après à 390 px et 320 px, pleine page, sur `make demo`. Les captures « avant » sont faites une fois, avant la tâche 2, sur `main` ; les « après » à la fin de chaque écran. Chaque paire est montée côte à côte avec ImageMagick (`magick … +append`), colonnes titrées « AVANT · 390px » et « APRÈS · 390px », dans `reports/captures/depth-redesign/`.

## Risks / Trade-offs

- **R1. Largeur à 320 px.** Une carte prend 32 px de marge intérieure ; la carte de score à quatre joueurs passe déjà ses colonnes de 52 à 44 px à 320 px. Mitigation : `px-3` pour les grilles, vérification à 320 px de chaque écran ; si un écran défile de côté, la carte de cette grille perd sa marge intérieure plutôt que la grille ses colonnes.
- **R2. Ombres peu visibles sur OLED.** Sur un écran OLED, le noir du fond et l'ombre se confondent : la profondeur repose sur la surface et le liseré, pas sur l'ombre. Vérifié sur un vrai iPhone à la passe du mainteneur (tâche 9.4).
- **R3. Case décochée moins visible** (2,02 au lieu de 2,18). Accepté avec la décision Q4 ; à relever par une nouvelle décision du mainteneur si la passe sur téléphone la trouve trop faible.
- **R4. Volume du diff.** Onze écrans et une dizaine de primitives. Mitigation : un commit par écran, des tests par écran, la primitive `Card` d'abord, pour que chaque écran ne soit qu'une composition.
- **R5. Changement en cours `virtual-match`.** Sa page `/rounds/compare` est écrite sur l'ancien vocabulaire. Le premier fusionné impose le rebase de l'autre ; la tâche 7.4 couvre le cas où elle est déjà là.
- **R6. Service worker.** Une page gardée hors ligne garde l'ancien CSS jusqu'à la prochaine visite en ligne ; sans effet sur les données.
