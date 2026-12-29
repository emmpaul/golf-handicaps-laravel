# Design

## Context

Voir `proposal.md` pour le besoin. État des points de l'issue #125, vérifié dans le dépôt le 2026-12-29 :

| Point | État |
| --- | --- |
| Hex comparés, `DESIGN.md` ligne 182 | À faire, voir D1. |
| Commentaire de `declarations()` et D5 archivée | À faire, voir D2 et D3. |
| L36-1 et X-tests-ts-2 partis sans voisin, dans D1 et la proposition archivées | À faire, voir D3. |
| Mutation de L36-5 absente du tableau archivé | À faire dans le design archivé, voir D3. |
| Preuves entre sessions, consignes et tâches 3.5, 3.6, 4.2 et 4.3 | Sans suite : les tâches sont faites et archivées, voir D4. |

Mutations jouées une à une sur toute la suite Vitest (1360 tests), puis annulées :

| Mutation | Tests rouges |
| --- | --- |
| `--color-paper: #ffffff;` ajouté à `@theme static` de `tokens.css` | « classifies every colour token of tokens.css… » (`theme-contrast.test.ts`), et lui seul |
| `color-ink-3` sur `color-bg` ajouté à `EXCEPTIONS` avec son vrai ratio, 3,35, et `color-ok` à `OUT_OF_PAIRS`, ensemble | aucun ; le test de la quatrième exception s'ajoute et passe |

La première prouve que L36-5 avait bien un voisin. La seconde confirme l'issue : ces deux ajouts ne changent que le fichier de test, et rien ne les attrape.

Les 17 hex du tableau de `DESIGN.md` qui viennent d'une valeur OKLCH ont été recalculés : ils sont justes. Le dix-huitième, `on-signal`, est écrit en hex dans `tokens.css`.

## Goals / Non-Goals

**Goals :**

- `DESIGN.md`, le commentaire de l'aide et l'archive disent ce que les tests font.

**Non-Goals :**

- Garder de nouveau par un test les quinze autres hex de `DESIGN.md`.

## Decisions

### D1. `DESIGN.md` nomme ce que le test compare

Dans « Garde-fous », le début de la ligne de `theme-contrast.test.ts` devient :

> - `theme-contrast.test.ts` convertit les OKLCH en sRGB, compare aux hex du tableau ci-dessus `rule-soft`, `bar`, `ink-3` et les alias `background`, `destructive` et `ring` (les autres jetons sont tenus par leur valeur dans `theme-tokens.test.ts`), vérifie chaque paire et la liste littérale des trois exceptions avec leurs ratios ;

La fin de la ligne, à partir de « un token de couleur hors des paires », ne change pas.

Un écart avec le texte de l'issue : « par leur valeur » au lieu de « par leur OKLCH », car `on-signal` et le voile n'ont pas de valeur OKLCH.

### D2. Le commentaire de l'aide se corrige, pas son code

Dans `resources/js/tests/css.ts`, le commentaire de `declarations()` devient :

```ts
/**
 * The declarations of `block`, its comments left out. `block` must hold no
 * nested rule: its declarations would be read as those of the block.
 */
```

Avec `position: relative; &::after { width: 44px; } &:hover { opacity: 0.6; }`, la fonction rend aujourd'hui les trois déclarations. Aucun appelant ne lui passe un tel bloc : `touch-styles.test.ts` coupe déjà les règles imbriquées de `touch-target` et de `press-dim` avant l'appel.

- *Retirer les règles imbriquées avant la lecture*, l'autre correction de l'issue : écarté. Aucun test n'en a besoin, et le retrait serait incomplet. `utility()` coupe son bloc à la première accolade fermante, donc une règle ajoutée dans `truncate-x` arriverait ouverte et jamais fermée. Aujourd'hui sa déclaration s'ajoute au résultat et rougit le test de `truncate-x`, ce qui est utile.

### D3. L'archive se corrige là où elle était inexacte

Le projet corrige une archive quand une de ses phrases était inexacte à sa date (`settle-dead-php-trim`, D3 ; `settle-duplicate-php-tests-trim`, D2). C'est le cas de trois phrases. Dans `openspec/changes/archive/2026-12-29-remove-duplicate-component-tests/` :

1. `proposal.md`, « Tests et cas retirés » : « L36-1 avec X-tests-ts-2, » quitte la liste. Un paragraphe suit la liste :

   > **Tests retirés sans voisin** : L36-1 avec X-tests-ts-2. Ces deux tests comparaient une constante du fichier de test à sa copie ; aucune mutation du code ne les rougissait.

2. `design.md`, D1, à la fin du premier paragraphe :

   > L36-1 et X-tests-ts-2 font exception : ces deux tests comparent une constante du fichier de test à sa copie, aucune mutation du code ne les rougit, ils partent donc sans voisin.

3. `design.md`, D5, `tests/css.ts` : « qui ignore commentaires et règles imbriquées » devient « qui ignore les commentaires ; le bloc ne doit pas contenir de règle imbriquée ».

Le tableau des mutations gagne aussi la ligne de L36-5, entre L36-2 et L36-7. Elle dit que la mutation a été jouée après coup, par ce changement :

> | L36-5 | `--color-paper: #ffffff;` ajouté à `tokens.css` (jouée après coup, `settle-duplicate-component-tests-trim`) | « classifies every colour token of tokens.css… », `theme-contrast.test.ts` |

### D4. Les tâches archivées restent telles quelles

L'issue propose de préciser les consignes de tête de `tasks.md` et les tâches 3.5, 3.6, 4.2 et 4.3. Elle a été écrite avant leur archivage. Y ajouter des consignes après coup dirait suivi un texte qui n'existait pas ; `settle-duplicate-page-tests-trim` (D3) a tranché de même. Le bilan des mutations est dans la description de la pull request #124, et le tableau de D3 porte désormais L36-5.

### D5. Ni ADR, ni passe navigateur

Aucune décision d'architecture : l'ADR 0013 reste vraie, une paire mesurée sous le seuil rougit toujours. Aucune page, aucun style, aucun texte affiché ne change.

## Risks / Trade-offs

- [Un hex de `DESIGN.md` autre que les trois comparés devient faux sans bruit] → accepté par l'issue 97 ; la valeur du jeton, elle, reste tenue par `theme-tokens.test.ts`, et la ligne corrigée le dit.
- [Une exception de contraste ajoutée à la liste du test passe sans bruit] → accepté par l'issue 97 ; c'est un geste voulu, visible dans le diff.
