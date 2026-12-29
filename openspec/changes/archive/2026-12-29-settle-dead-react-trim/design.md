# Design

## Context

Voir `proposal.md` pour le besoin. Faits vérifiés dans le dépôt le 2026-12-29 :

| Point de l'issue #119 | État |
| --- | --- |
| Tâche 4.6, quatre commentaires | Déjà réglé : les quatre textes que cite l'issue sont partis, et eux seuls. |
| Tâche 4.5, rappel DO47 | Déjà réglé : la phrase est partie du docblock de `RoundScorecard` ; les rappels de `SCORE_CELL` et du commentaire JSX sont là. |
| Tâches 3.1, 3.5 et 4.3, cinq textes faux | Déjà réglés : docblocks de `matchStrokes` et de `holeCount`, mutation de `strokes.test.ts`, en-tête de `virtual-match.test.ts`, titre du test de `PlayerColorSlotTest`. |
| `ImportStatus` | À faire : `import-list.tsx` est son seul lecteur. |
| `GridRow`, `TotalRow` | À faire : `score-grid.tsx` est leur seul lecteur. `round-editor.tsx` importe `GridRows`. |
| Tâche 5.2, distance de 1200 | À faire dans la carte, voir D2. |

Deux essais, annulés ensuite :

- sans les trois `export`, `make lint`, types compris, reste vert ;
- la préparation proposée par l'issue marche sur le jeu de démonstration. Après la correction (`PUT`, 204) et le rechargement, « Distance trou 3 » vaut 1200, le bloc est déplié, la case est ambre sur les 60 premières images, sans `transitionrun`, et la console n'a pas d'erreur.

## Goals / Non-Goals

**Goals :**

- Aucun des types que la pull request #118 a laissés sans lecteur extérieur ne reste exporté.
- Un agent qui ne lit que la carte sait obtenir l'état et le reconnaître.

**Non-Goals :**

- Un test de l'absence d'un `export` : il ne garderait aucun comportement.

## Decisions

### D1. Retirer le mot `export`, garder les types

Les trois types servent dans leur fichier. `GridRows` reste exporté et s'écrit avec `GridRow` et `TotalRow` : TypeScript l'accepte, car le projet n'émet pas de déclarations.

### D2. La préparation va dans la carte du skill

La tâche 5.2 est archivée : personne ne la suivra plus. `features/rounds.md` porte la même preuve pour les prochaines passes, avec le même manque. Dans le paragraphe « État qui prouve » du fondu, la dernière phrase (« Un import dont le brouillon a 1200 à `distance.holes[2]` s'ouvre […] sans `transitionrun`. ») part. Juste après ce paragraphe viennent les deux suivants :

> Case déjà en erreur à l'ouverture : aucun import de démonstration n'a de distance en erreur, et une lecture par l'IA demande une clé d'API. Partir de l'import à vérifier : dans `/import`, toucher « Vérifier », ouvrir le bloc « Distances », écrire 1200 à « Distance trou 3 », quitter la case, attendre « Enregistré », puis recharger l'écran. La correction enregistrée rouvre la carte avec cette distance.
>
> État qui prouve : dès sa première image, le bloc est déplié et la case, à 1200, est ambre, sans `transitionrun`. La barre du bas dit « Distance 1200 hors de 1 à 999 ».

- *Écrire 1200 dans le brouillon par `tinker`*, comme l'a fait la passe de la pull request #118 : le résultat est le même, mais il contourne le parcours de l'utilisateur, que `browser-verification` demande de suivre.
- *Un quatrième import de démonstration* : il changerait les nombres que la carte, l'accueil et des tests annoncent, pour une seule preuve.

### D3. Les tâches archivées restent telles quelles

L'issue propose de préciser les tâches 3.1, 3.4, 3.5, 4.3, 4.5, 4.6 et 5.2. Elle a été écrite avant leur archivage. Elles sont faites, et y ajouter des consignes après coup dirait suivi un texte qui n'existait pas. `settle-primitives-and-styles-trim` (D3) et `settle-dead-php-trim` (D3) ont tranché de même. Le tableau du « Context » garde les faits.

### D4. Pas d'ADR

Aucune décision d'architecture.

## Risks / Trade-offs

- [`make demo` efface la base locale pendant la passe] → `make data-save` avant, `make data-restore` après, comme le demande le skill ; les deux sont sautés quand la consigne de la session dit que les données sont déjà à l'abri, comme dans le pipeline. Celui-ci ne restaure qu'à la fin de l'exécution : `reports/data-backup/pending` existe donc encore après le nettoyage d'une telle session.
- [La carte cite des textes de l'écran, qui peuvent changer] → la tâche 2.2 les relit à l'écran avant le commit.
