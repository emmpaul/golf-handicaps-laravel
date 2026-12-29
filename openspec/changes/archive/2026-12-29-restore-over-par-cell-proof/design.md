# Design : rétablir la preuve de la case au-dessus du par

## Context

Voir `proposal.md` pour le besoin. Le test visé est « paints a score under par in `signal`, a score at par on `surface-1` », dans `resources/js/components/round-editor/round-editor.test.tsx`. Il rend `cardEditorState(REFERENCE_CARD)` et lit deux cases de Gab : le trou 7 (4 sur un par 5) et le trou 3 (3 sur un par 3).

Le correctif a été essayé dans le dépôt, puis retiré :

| Mutation de `scoreClass`, `score-grid.tsx` | Avant | Avec le correctif |
| ------------------------------------------ | ----- | ----------------- |
| `strokes !== holePar` | verte, suite entière du frontend | rouge, sur l'attente du trou 2 |
| `strokes <= holePar` | rouge | rouge, sur l'attente du trou 3 |

## Goals / Non-Goals

**Goals :**

- Chacune des deux mutations rougit le test, sur sa propre attente.

**Non-Goals :**

- Vérifier le fond de toutes les cases de la carte : une case par cas suffit.

## Decisions

### D1. Une attente de plus dans le même test

Le trou 2 de Gab (5 sur un par 4) rejoint les trous 7 et 3 dans le même rendu. Le trou 3 reste : lui seul attrape `strokes <= holePar`.

Le titre devient « paints a score under par in `signal`, a score at or over par on `surface-1` », pour annoncer ce que le test prouve.

Écarté : un test séparé, qui répéterait le même rendu pour une seule attente.

### D2. La proposition archivée corrigée sur place

Une archive raconte l'état de sa date, et on ne la réécrit pas d'ordinaire. Ici la phrase était déjà fausse à sa date, et l'issue du mainteneur donne le texte qui la remplace. Seule cette phrase change : `design.md`, `tasks.md` et `skip_specs: true` de l'archive restent justes.

Écarté : ajouter aux specs les trois règles sans scénario. L'issue conclut que les specs ne changent pas.

### D3. Pas d'ADR ni de passe navigateur

Aucune décision d'architecture. Aucune page, aucun style, aucun texte ne change : il n'y a rien à voir à l'écran.

## Risks / Trade-offs

- [La carte de référence change et le trou 2 n'est plus au-dessus du par] → le commentaire de l'attente donne le score et le par, comme ceux des trous 7 et 3.
