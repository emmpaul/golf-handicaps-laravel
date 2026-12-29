# Design

## Context

Voir `proposal.md` pour le besoin. Faits vérifiés dans le dépôt le 2026-12-29 :

| Point de l'issue #115 | État |
| --- | --- |
| Pastille d'un parcours confirmé | Le code suit `course-ratings` : `LookupStatus` ne rend rien pour le statut `confirmed` et montre la pastille d'un parcours relancé, même s'il garde sa rating. `courses.test.tsx` garde les deux cas. Seul le texte de `visual-theme` est faux. |
| Ligne des garde-fous de `DESIGN.md` | Déjà juste : « `reduced-motion.test.ts`, `reveal.test.ts`, `motion.test.tsx` gardent le mouvement réduit. » |
| Référence de la tâche 6.1 | Le relevé a comparé ef72b66 à la branche, comme le dit la pull request #114. La branche locale `main` en retard n'a rien faussé. |
| Preuve de la tâche 4.1 | Les déclarations retirées des règles d'élément et de `[hidden]` sont dans `node_modules/tailwindcss/preflight.css`. Aucun élément de `resources/js` ni de `resources/views` ne porte `num`, `figure`, `container`, `visually-hidden` ou `keep-motion`. |
| Commentaire du contour de focus | Faux, voir D2. |

Hors de `components/ui`, quatre composants écrivent leur contour :

| Composant | Classes | Effet |
| --- | --- | --- |
| `logout-button.tsx`, croix d'un alias dans `pages/players/index.tsx` | `focus-visible:` sur le bouton | répètent la règle de `base.css` |
| `segmented-control.tsx` | `has-focus-visible:` sur le libellé | le champ est transparent ; le contour est sur le libellé, à 2 px |
| `import/import-tile.tsx` | `focus-within:` sur le libellé | le champ est masqué ; le contour est sur la tuile, 2 px vers l'intérieur, car le cadre des tuiles (`overflow-hidden`) couperait ce qui dépasse |

## Goals / Non-Goals

**Goals :**

- Chaque phrase corrigée est vraie aujourd'hui et se vérifie par une commande.

**Non-Goals :**

- Un test des classes de contour de `segmented-control.tsx` et d'`import-tile.tsx` : l'issue demande seulement de ne plus laisser croire qu'il existe.

## Decisions

### D1. Le scénario prend le texte de l'issue

Le groupe « Confirmés » dit l'état de la recherche. Un parcours relancé garde sa rating mais passe dans « À régler » : le scénario ne le vise plus.

Écarté : ajouter à `visual-theme` le scénario du parcours relancé. `course-ratings` le porte déjà (« Rating gardée pendant une nouvelle proposition »).

### D2. Le commentaire et `DESIGN.md` disent la même chose

Dans `touch-styles.test.ts`, les deux premières lignes du commentaire deviennent les lignes ci-dessous. Celle de la mutation reste.

```ts
// Spec visual-theme « Focus visible au clavier » (design D4): this rule is the
// only source of the outline for the controls that write no outline class, such
// as the cells of the round editor, the score card and the virtual match
// controls. Not covered here: `logout-button.tsx`, `pages/players/index.tsx`,
// `segmented-control.tsx` and `import-tile.tsx`, which write their own, the last
// two on the label and not on the field.
```

Dans `DESIGN.md`, « Contraste », ligne « Focus », la dernière phrase (« La règle vient de `base.css` ; un contrôle hors des primitives ne la réécrit pas. ») devient :

> La règle vient de `base.css` ; un nouveau contrôle hors des primitives ne la réécrit pas. `LogoutButton` et la croix d'un alias la répètent encore. `SegmentedControl` et `ImportTile`, dont le champ ne se voit pas, tracent le contour sur leur libellé, celui de la tuile vers l'intérieur, car son cadre couperait ce qui dépasse.

L'issue ne cite que le commentaire. `DESIGN.md` est une source de vérité et porte la même erreur : la laisser contredirait le commentaire corrigé.

### D3. Les tâches archivées restent telles quelles

Les tâches 4.1 et 6.1 sont faites et cochées : personne ne les suivra plus, et y écrire une autre preuve dirait faite une vérification qui ne l'a pas été sous cette forme. `settle-root-and-build-trim` (D3) a tranché de même. Le tableau du « Context » garde les faits.

### D4. Ni ADR ni passe navigateur

Aucune décision d'architecture. Aucune page, aucun style, aucun texte affiché ne change : il n'y a rien à voir à l'écran.

## Risks / Trade-offs

- [Un des quatre composants perd ses classes plus tard, et le commentaire et `DESIGN.md` le nomment encore] → la tâche 1.2 donne la commande qui retrouve la liste.
