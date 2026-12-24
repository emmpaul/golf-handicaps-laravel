# Proposition : réunir l'état de l'éditeur de round

## Why

Dans une saisie manuelle, retirer une ligne de joueur décale les cases en erreur. L'utilisateur quitte vide le trou 3 de la ligne 1, puis retire cette ligne : l'ancienne ligne 2, jamais touchée, affiche son trou 3 en erreur. L'inverse arrive aussi : la case quittée vide de la ligne qui reste perd son erreur, et une ligne ajoutée ensuite hérite de celle de la ligne retirée. C'est contraire à la spec `rounds`, « Saisie manuelle neuve sans alerte » (issue GitHub 69).

La cause est la répartition de l'état. L'éditeur retient les cases quittées par la position de leur ligne, alors qu'il retire une ligne par sa clé stable. Et l'état vit à deux endroits, la carte d'un côté, les cases quittées et l'avertissement de doublon de l'autre, que l'écran doit garder d'accord.

Les changements dont celui-ci dépend, `players-and-rounds` et `scorecard-ai-import`, sont archivés.

## What Changes

- Une case quittée reste attachée à sa ligne de joueur : retirer ou ajouter une ligne ne marque et n'efface plus rien sur les autres.
- L'état de l'éditeur tient dans un seul module, testé sans DOM : la carte, les cases quittées et l'avertissement de doublon. L'écran lui envoie des gestes et reçoit les problèmes et les cases à marquer.
- Le correctif vient d'abord, dans son propre commit ; le regroupement s'appuie dessus.

Non-objectifs :

- changer les contrôles de cohérence, leurs messages, le format de leurs clés de case ou la table partagée `tests/fixtures/round-checks.json` (ADR 0009) ;
- changer l'aspect de l'éditeur, la carte envoyée au serveur ou la sauvegarde automatique d'un import ;
- déplacer dans ce module l'envoi du round, la création d'un joueur ou l'attente de l'enregistrement, qui dépendent des visites Inertia (issue 70) ;
- revoir « à la première tentative d'enregistrement » de « Saisie manuelle neuve sans alerte » : le bouton est désactivé tant qu'il reste un problème, et ce changement n'y touche pas.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `rounds` : une exigence nouvelle, « Cases quittées au retrait d'une ligne », dit à quoi s'attache une case quittée quand les lignes changent. Aucune exigence existante n'est modifiée.

## Impact

- Front seulement : `form-state.ts`, `round-editor.tsx`, `line-players.tsx` et un commentaire de `score-grid.tsx`, sous `resources/js/components/round-editor/`. La saisie manuelle, la modification d'un round et la vérification d'un import partagent cet éditeur.
- Tests : quatre cas dans `round-editor.test.tsx`, un nouveau `form-state.test.ts`. Aucun test existant n'est retiré.
- Aucune route, aucune migration, aucune dépendance.
- Accès et confidentialité : rien ne change. Les pages restent derrière la session du code d'accès, et les cases quittées ne sortent pas de l'onglet.
- Changements ouverts : `virtual-match` modifie d'autres exigences de `rounds`, sans conflit.
- Retour arrière : annuler les commits. Aucune donnée n'est écrite autrement.
