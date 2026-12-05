# Proposition : refonte en profondeur

## Why

L'interface de `visual-redesign` (ADR 0013) est plate : un fond presque noir, des surfaces à peine plus claires (`oklch(0.17)` contre `oklch(0.13)`), des listes séparées par des filets et une seule ombre. Sur un téléphone en plein jour, les niveaux se confondent et l'application paraît inachevée plutôt que sobre. Le mainteneur veut une interface plus soignée, avec de la profondeur et un aspect plus professionnel.

La direction retenue part du système de Linear, repris de getdesign.md (fiche `linear.app`, gratuite), adapté à l'application : une échelle de quatre surfaces, des filets à trois forces, des cartes de 12 px bordées d'un filet et un liseré clair sur le bord haut de ce qui est levé. S'y ajoute une couche de profondeur propre à l'application : des groupes en cartes au lieu de listes à plat, trois niveaux d'ombre, des surfaces un peu plus claires pour que les niveaux se lisent sur un écran de téléphone.

Aucune entrée de `ROADMAP.md` ne couvre ce besoin. Ce changement ajoute l'entrée 26 `depth-redesign`, sans dépendance : il ne touche que la présentation des pages déjà archivées.

## What Changes

- **Tokens.** Le fond `bg` (`#060709`) ne change pas, ce qui laisse intacts les icônes, le favicon, le manifest, `theme-color` et `offline.html`. Les surfaces s'éclaircissent et passent de trois à quatre niveaux : `surface-1` `oklch(0.185 0.007 260)`, `surface-2` `oklch(0.215 0.007 260)`, `surface-3` `oklch(0.245 0.008 260)`, nouvelle `surface-4` `oklch(0.275 0.008 260)`. Les filets passent à trois forces : `rule-soft` `oklch(0.24 0.007 260)`, `rule` `oklch(0.29 0.008 260)`, nouveau `rule-strong` `oklch(0.35 0.01 260)`. `bar` passe à `oklch(0.33 0.008 260)`.
- **Ombres.** L'ombre unique `shadow-float` devient une échelle de trois : `shadow-card` (carte posée sur le fond), `shadow-float` (barre d'onglets, bouton Importer, toast) et `shadow-overlay` (feuille, popover, calendrier). Chacune porte le liseré clair du bord haut (`inset 0 1px 0` blanc à 6 %).
- **Cartes.** Nouvelle primitive `Card` (`ui/card.tsx`) : fond `surface-1`, filet `rule`, rayon 12 px, `shadow-card`. Chaque groupe introduit par un libellé de section devient une carte : les lignes y sont séparées par `rule-soft`, et le libellé ne porte plus de filet. Une carte « en avant » (index de l'accueil, index de la page Handicaps, net du dernier round) prend `surface-2` et le filet `rule-strong`.
- **Pages.** Toutes les pages passent aux cartes, écran par écran : accueil, Rounds, page d'un round, éditeur et vérification d'un import, Importer, Handicaps, calcul de l'index, Coups, Joueurs, Parcours, connexion. Chaque écran est capturé avant et après, à 390 px et 320 px.
- **Contraste.** Les trois exceptions de la décision Q4 restent les mêmes paires, mesurées sur le nouveau fond des cartes : contour de champ `rule-strong` sur `surface-1` à 1,65:1, case décochée `ink-4` sur `surface-1` à 2,02:1, texte blanc sur le bouton rouge à 2,88:1 (inchangé). Les textes gagnent des paires sur `surface-1` à `surface-4`, toutes au-dessus de 4,5:1.
- **Documentation.** `DESIGN.md` réécrit pour la nouvelle direction ; ADR 0017 qui remplace en partie l'ADR 0013 (palette des surfaces, ombre unique, listes à plat) ; entrée 26 de `ROADMAP.md`.

Ce qui ne change pas : thème sombre seul, Geist et Geist Mono, échelle typographique, chiffres en très grand, couleurs porteuses de sens (`accent`, `signal`, `info`, `ok`), couleurs de joueur, colonne de 390 px, cadre (rangée du haut, barre d'onglets flottante, bouton Importer), primitives base-ui, toast par le flash d'Inertia, animations, contour de focus.

Non-objectifs :

- un thème clair ou un écran large ;
- reprendre le nom, le logo, la couleur lavande ou les polices de Linear : seule la structure de profondeur est reprise ;
- relever les trois exceptions de contraste au-dessus des seuils : elles changent de fond, pas de décision ;
- toucher au contenu, aux libellés, à l'ordre des blocs ou au comportement d'une page ;
- changer le fond `bg` et donc les icônes, le manifest et l'écran hors ligne ;
- un nouveau composant de graphique ou une bibliothèque d'interface.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `visual-theme` : palette des surfaces et des filets (« Palette du design »), échelle d'ombres et cartes (« Rayons, ombre et filets »), fond de la pastille neutre (« Pastilles d'état »), paires et exceptions mesurées sur les cartes (« Contraste sur le thème sombre », « Couleurs hors des paires de contraste ») ; nouvelle exigence « Groupes en cartes ».
- `app-shell` : le libellé de section sans filet au-dessus d'une carte (« Libellé de section »), la feuille sur la nouvelle surface et l'ombre `shadow-overlay` (« Feuille de confirmation »).

## Impact

- **Code.** `resources/css/tokens.css`, `resources/css/app.css` ; nouvelle primitive `resources/js/components/ui/card.tsx` ; `SectionLabel` ; restyle de `button`, `input`, `native-select`, `checkbox`, `badge`, `alert-dialog`, `popover`, `calendar`, `toaster`, `app-nav` ; composants et pages des onze écrans. `lib/utils.ts` : `cn` apprend `shadow-card` et `shadow-overlay`.
- **Tests.** `theme-tokens.test.ts`, `theme-contrast.test.ts`, `lib/utils.test.ts`, tests Vitest des primitives et des pages dont les classes changent. Aucun test Pest touché : le fond ne change pas, donc `AppIconsTest`, `WebManifestTest`, `DocumentHeadTest` et `OfflinePageTest` restent verts sans modification.
- **Dépendances.** Aucune.
- **Domaines.** Présentation seulement : aucune Action, Query, route ni migration.
- **Confidentialité.** Aucun effet : aucune donnée nouvelle n'est affichée ni envoyée. Les captures avant et après sont faites sur `make demo`, jamais sur la base de production.
- **Accès.** Inchangé : toutes les pages restent derrière la session du code d'accès.
- **Coordination.** Le changement `virtual-match` est en cours et ajoute la page `/rounds/compare`. S'il est fusionné avant, sa page entre dans la passe des écrans (tâche 7.4) ; sinon, il reprend les cartes de ce changement.
- **Retour arrière.** Revenir le commit de code : aucune donnée, aucune migration, aucun cache côté serveur. Le service worker sert l'ancien CSS jusqu'au prochain chargement en ligne, comme pour toute version.
