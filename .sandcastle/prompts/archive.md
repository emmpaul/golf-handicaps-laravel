# Archiver le changement `{{CHANGE}}`

Le changement est dans `{{PLAN}}/`, toutes ses tâches sont cochées. État du travail : {{PARTIAL}}

1. Lancer `make openspec ARGS="archive {{CHANGE}} --yes"`, sauf si le changement est déjà sous `openspec/changes/archive/`.
2. Comparer chaque spec d'`openspec/specs/` touchée avec les deltas archivés : exigences ajoutées, modifiées et retirées s'y retrouvent, et la section « Purpose » d'une spec nouvelle dit à quoi elle sert.
3. Mettre à jour l'entrée du changement dans `ROADMAP.md` à la manière des entrées terminées, et les entrées qui en dépendent.
4. Lancer `make openspec ARGS="validate --all --strict"` et corriger jusqu'au vert.
5. Commiter sous `docs(openspec): archive {{CHANGE}}`. Terminé quand `git status` est vide.

Rendre `blocked` avec la question quand l'archivage demande une décision du mainteneur.

Finir la réponse par l'une de ces sorties :

<report>{ "status": "done" }</report>

<report>{ "status": "blocked", "question": "Deux changements modifient la même exigence : lequel garder ?" }</report>
