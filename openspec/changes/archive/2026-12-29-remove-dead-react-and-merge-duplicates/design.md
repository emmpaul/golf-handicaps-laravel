# Design

## Context

Le motif et le périmètre sont dans `proposal.md`. Le changement complet a été essayé dans une copie jetable partie de 14eb1ba. Ce que l'essai a montré :

| Fait | Preuve |
| --- | --- |
| Seules les cases « Distances » n'ont pas le fondu | le nouveau test, lancé avec le `distances-block.tsx` actuel, n'échoue que sur « Distance trou 3 » |
| Le mouvement réduit coupe déjà ce fondu | `base.css` impose `transition-duration: 0.01ms !important`, gardé par `reduced-motion.test.ts` |
| Rien ne garde l'unicité d'un toast d'erreur | sans `{ id: message }`, la suite actuelle reste verte |
| Rien ne garde le retour en haut sous mouvement réduit | avec `prefersReducedMotion` toujours faux, la suite actuelle reste verte |
| Le reste des regroupements est gardé | relecture à 4 s, casse de « STABLE », ALLER et RETOUR échangés, texte « sans rating » modifié : chaque mutation rend un test existant rouge |
| Parcours connus : pars, index et distances ont la même longueur | `KnownCourses` tire les trois des mêmes trous |

## Goals / Non-Goals

**Goals :**

- Chaque export, prop, champ et valeur par défaut cité a un lecteur en production, ou part.
- Une règle écrite deux fois n'a plus qu'une source, là où l'issue la cite.

**Non-Goals :**

- Un test qui vérifie l'absence d'un fichier ou d'un export.
- Un module « utilitaires » : chaque aide va dans le module de son sujet.

## Decisions

### D1. Fondu des cases : les classes de `score-grid.tsx`

Décision du mainteneur. `score-grid.tsx` exporte `CELL` et `CELL_ERROR`, et `DistancesBlock` les reprend, avec `w-full text-ink-2` et ses couleurs ordinaires. La transition nomme `background-color` et `border-color`, en `--dur-press` (150 ms), avec la courbe par défaut de Tailwind que les cases de score ont déjà.

- *Copier la seule transition dans `distances-block.tsx`* : laisse la copie qui a causé l'écart.
- *Retirer le fondu des cases de score* : contraire à la réponse du mainteneur.

L'exigence va dans `visual-theme`, qui tient déjà les durées, les fondus et le mouvement réduit.

### D2. Point « À trancher » (X-doublons-semantiques-37) : `withTotals` dans la carte

`RoundScorecard` appelle `withTotals` une fois sur les pars et une fois par ligne, puis lit `.out`, `.in` et `.total`. `sum` et `nine` partent. `SubtotalRow` prend `CellValue[]`. Le type y perd la garantie d'une carte sans case vide ; en échange, OUT, IN et TOT ne se calculent plus que d'une façon. Pour 18 entiers, les nombres sont les mêmes.

### D3. Rangées de la grille : un tuple

`TotalRow = GridRow & { totals: ReadTotals; readTotals?: boolean }` et `GridRows = [TotalRow, GridRow, ...TotalRow[]]` : par, index, puis un joueur par rangée. La rangée de l'index n'a pas de totaux, et le type le dit. La garde `value === undefined` de `totalCell` n'a plus d'objet.

### D4. Toasts : `showErrorToast` à côté de `showFlashToast`

`showErrorToast(message)` garde `{ id: message }` : la même erreur, répétée tant qu'elle est à l'écran, ne s'empile pas. `showFlashToast` reste sans identifiant, comme aujourd'hui. Les tests de D4 et de D5 s'écrivent avant le déplacement, puisque rien ne garde ces deux règles.

### D5. Mouvement réduit : `lib/motion.ts`

`hooks/use-media-query.ts` exporte `matchesMedia(query)`, faux sans `matchMedia`. `lib/motion.ts` en tire `prefersReducedMotion()` et `useReducedMotion()` ; `hooks/use-reduced-motion.ts` est supprimé. La garde `typeof window` part avec l'abonnement en double : l'application n'a pas de rendu serveur.

### D6. Relecture : `usePollWhile(active, only)`

Un hook dans `hooks/`, avec la période de 2 s. La liste des imports et la page Parcours lui passent leur condition et leurs props.

### D7. Champs jamais lus : des deux côtés

`indexBeforeT` part aussi de `RankedNet` : ce changement lui retire son dernier lecteur. `NetEntry` garde l'index avant le round, dont `NetRanking` tire le handicap de jeu.

Le design de `virtual-match`, encore ouvert, donne `colorSlot` aux joueurs suggérés. Sa ligne est corrigée dans le même lot, sinon l'archive décrirait une clé disparue.

`distance` part du type `SavedCard`, mais reste envoyée par `RoundDetail` : elle vient de la forme `Hole`, partagée avec la carte de l'éditeur. La retirer demanderait du code en plus.

### D8. Textes partagés

- `trend()` va dans `lib/format.ts` et rend « = stable ». L'accueil met le résultat en capitales, comme il l'affiche déjà ; `▼`, `▲` et les chiffres n'en changent pas.
- `CoursePicker` reçoit la rating, ou `null`, et écrit son texte. `rating` n'est affichée que si un parcours est choisi : les deux pages n'ont plus à passer une chaîne vide.
- `courseLabel` va dans `lib/courses.ts`. `SECTION` est exportée par `course-picker.tsx`, `plural` par `stroke-hole-grid.tsx`, leurs voisins directs.

### D9. Constats écartés ou appliqués autrement

- **L19-1** : le design D3 de `surface-silent-failures` garde `settled` et ses cinq valeurs, et nomme ce constat. Une photo prise par le serveur mais pas effacée est encore dans la file ; `photo-sync.test.tsx` le prouve.
- **L19-3** : `stopped` part. `Message.type` reste : la file reçoit deux messages, `ask` et `changed`.
- **X-code-mort-ts-20** : `world.state()` garde sa valeur par défaut, que huit appels de `pipeline.test.ts` utilisent.
- **L26-4** : `formatSignedTenths` part, `signedTenths` reste dans `scoring-stats.tsx`. Il écrit « +0,0 », que demande « Moyennes par par ».
- **L28-6** : les deux lignes de `dispose()` partent, celles de `pause()` restent : après un envoi échoué, `queued` y serait encore vrai.
- **L23-9** : `FieldLegend`, que le constat cite aussi, n'existe plus dans le dépôt. Restent les deux déclarations de `SECTION`.
- **L21-6** : « coup / coups » reste en ligne dans `home.tsx` et `virtual-match.ts`, chacun dans une phrase à lui.
- **X-miroir-php-ts-2** : seul le tri de `winnerSummary` part. Celui de `VirtualMatch` reste la source du classement, comme le veut le design de `virtual-match`. `ranked()`, dans `net-leaderboard.tsx`, reste aussi : la page d'un round et l'accueil reçoivent l'ordre de la carte.
- **X-doublons-semantiques-26** : `list-state.ts` garde sa clé de ligne, qui n'est pas un libellé.
- **X-miroir-php-ts-7** : `sgt-outcome.tsx` garde son texte « 71,4 / 144 », qui n'est pas celui du sélecteur.

## Risks / Trade-offs

- [Un champ retiré est lu quelque part] → `vp check` contrôle les types, et la tâche 5.1 compare les données de toutes les pages avant et après.
- [jsdom ne joue aucune transition] → Le test de l'éditeur vérifie les classes que le navigateur lit ; la passe navigateur mesure le fondu et le mouvement réduit.
- [`winnerSummary` dépend de l'ordre du serveur] → `VirtualMatchTest` compare le classement entier, dans l'ordre.
- [Une page ouverte pendant le déploiement reçoit les nouvelles données avec l'ancien code] → Aucun ancien code ne lit les clés retirées.
