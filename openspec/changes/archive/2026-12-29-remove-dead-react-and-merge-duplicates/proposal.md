# Proposition : retirer le code React mort et regrouper les doublons

## Why

`resources/js` garde des formateurs que seuls leurs tests appellent, des champs que le serveur envoie et que nulle page ne lit, deux hooks `useReducedMotion`, et des aides recopiées : `trend`, `ratingText`, toasts en pilule, relecture toutes les 2 s. Ce code égare : corriger une copie laisse l'autre fausse.

Une copie se voit déjà à l'écran. Dans l'éditeur de round, une case de score passe à l'ambre en fondu de 150 ms quand elle devient une erreur ; une case du bloc « Distances », dont les classes ont été retapées, change d'un coup. Le mainteneur a tranché : le même fondu pour toutes.

Les 70 constats de l'audit du 25 décembre 2026 (issue #94) ont été revérifiés sur le commit 14eb1ba. Le changement complet a été essayé dans une copie jetable : lint, types, Larastan, jscpd, Pest et Vitest étaient verts, pour environ 260 lignes nettes en moins.

## What Changes

- **Éditeur de round** :
  - les cases du bloc « Distances » prennent les classes des cases de score. **Seul effet visible du changement** : leur fond et leur bordure passent à l'ambre, et en reviennent, en fondu de 150 ms (X-doublons-semantiques-30, L31-7) ;
  - les types disent ce que la grille reçoit : `onTotal` et `onLeave` obligatoires, totaux obligatoires sur la rangée du par et des joueurs, sans garde (L31-5, L29-11, L31-3, X-code-mort-ts-20) ;
  - `MAX_LINES`, le second `TextField`, l'export de `HOLES`, la table `HOLE_ROWS`, deux `?? null`, le mappeur `totals`, la garde `&& course`, une annotation, la prop `children` et le `data-testid` de la barre, l'export d'`AutosaveStatus` et deux remises à zéro partent (L29-5, L29-4, L29-6, L29-7, L29-9, L31-2, L31-4, L31-6, L29-1, L29-3, L28-8, L28-6).
- **Toasts, file de photos et relecture** :
  - un seul `showErrorToast`, dans `lib/flash-toast.ts` ; le succès passe par `showFlashToast` (L19-2, X-code-mort-ts-13, X-doublons-semantiques-2) ;
  - `FlushOutcome` perd `sent` et `stopped`, et un commentaire cesse de raconter un ancien changement (L19-4, L19-3, L19-8) ;
  - un seul `useReducedMotion`, un seul abonnement à `matchMedia`, un seul hook de relecture toutes les 2 s (L17-1, L18-3, X-code-mort-ts-16) ;
  - `listLinkPrefetch` ne prend plus de chaîne, et le docblock de `NavLink` se dit une fois (L19-6, L27-5).
- **Champs jamais lus, retirés en PHP et en TypeScript** : `indexBeforeT` des classements, `status` et `label` de l'écran d'un import, `colorSlot` des joueurs suggérés et des lignes de la carte, `rounds` et `pars[].holes` du bloc STATS (X-code-mort-ts-18, L31-8, L32-4, L32-3, L26-6). Le classement de la partie virtuelle n'est plus retrié dans `winnerSummary` (X-miroir-php-ts-2).
- **Pages et composants** :
  - une seule écriture de `trend`, du texte de la rating, de `courseLabel`, de `SECTION` et de `plural` (L21-1, X-miroir-php-ts-6, X-miroir-php-ts-7, L22-3, X-doublons-semantiques-26, X-miroir-php-ts-8, L23-9, L21-6, L33-12) ; `formatIndex` et `formatSignedTenths` partent (L18-1, X-miroir-php-ts-1, X-code-mort-ts-11, L26-4) ;
  - la carte de score lit ses sommes dans `withTotals` (X-doublons-semantiques-37, le point « À trancher ») ;
  - `PlayerSwatch` dessine la légende « Compte » et perd `className` ; `mode`, `dated` et `links` deviennent obligatoires ; la feuille de suppression gère seule son ouverture (L25-2, L27-1, L20-3, X-code-mort-ts-20, L31-1) ;
  - des gardes sans effet, un `<span>`, sept `export`, deux types du gabarit et des commentaires redondants partent (L24-1, L25-4, L33-11, L26-3, L21-5, L26-7, L23-2, L20-5, L22-1, L25-5, L23-8, L27-4, L20-8, L32-9).

Constats sans travail ici :

- **déjà réglés** depuis l'audit : le relais de focus du calendrier (L28-1), le contour de focus recopié (L32-8), et, dans les constats groupés, la clé `source` de la page Parcours et les valeurs par défaut d'`AlertDialogCancel` ;
- **écartés**, raisons dans `design.md` : la table `settled` et ses cinq valeurs (L19-1), le champ `type` des messages de la file (moitié de L19-3), la valeur par défaut de `world.state()` dans les tests du pipeline (partie de X-code-mort-ts-20).

Non-objectifs :

- les retouches que l'issue ne cite pas, même voisines ;
- les primitives de `components/ui`, sauf l'import du hook dans `pending.tsx` ;
- tout autre changement de texte, de couleur ou de mise en page.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `visual-theme` : une exigence ajoutée, « Fondu des cases de l'éditeur ». Aucune exigence existante ne change, dans aucune spec.

## Impact

- **Code** : `resources/js`, avec ses tests ; pour les champs jamais lus, des Queries de `app/Domain/Handicaps` et `app/Domain/Rounds`, `NetRanking`, `RankedNet`, deux contrôleurs et leurs tests ; `ARCHITECTURE.md`, `DESIGN.md`, `CHANGELOG.md`, et une ligne du design de `virtual-match`.
- **Données** : aucun schéma ne change. Les pages reçoivent quelques clés de moins, aucune de plus.
- **Accès et confidentialité** : rien ne change. Chaque page garde le code d'accès partagé, et aucune donnée n'est envoyée ailleurs.
- **Dépendances** : aucun paquet ne change. L'issue #86, à faire passer avant, est fusionnée et archivée (`surface-silent-failures`), comme le pendant PHP (`remove-dead-php-and-merge-duplicates`). Les quatre autres changements ouverts ont toutes leurs tâches cochées ; aucun ne modifie `visual-theme`.
- **Retour arrière** : annuler la pull request, ou redéployer l'image précédente par `IMAGE_TAG`. La même base sert aux deux versions.
