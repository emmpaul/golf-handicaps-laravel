# Écrire la proposition OpenSpec `{{CHANGE}}`

L'idée du mainteneur :

{{IDEA}}

Ses réponses, qui tranchent :

{{ANSWERS}}

État du travail : {{PARTIAL}}

1. Lire les specs d'`openspec/specs/` et le code que l'idée touche. Terminé quand chaque fait que la proposition va citer a été vérifié dans le dépôt.
2. Créer le changement avec `make openspec ARGS="new change {{CHANGE}}"`, s'il n'existe pas.
3. Écrire chaque artefact dans l'ordre que donne `make openspec ARGS="status --change {{CHANGE}} --json"`, en suivant les règles et le gabarit de `make openspec ARGS="instructions <artefact> --change {{CHANGE}} --json"`. Terminé quand chaque réponse du mainteneur se retrouve dans un scénario.
4. Découper `tasks.md` en sections numérotées `## N. Titre`. Chaque section tient dans une session neuve qui ne lit que le changement et le dépôt, laisse `make check` au vert et finit par un commit. Chaque tâche nomme sa preuve.
5. Lancer `make openspec ARGS="validate --all --strict"` et corriger jusqu'au vert.
6. Commiter sous `docs(openspec): propose {{CHANGE}}`. Terminé quand `git status` est vide.

Une règle métier que ni l'idée, ni les réponses, ni le dépôt ne tranchent appartient au mainteneur : rendre `blocked` avec la question. `recommended` donne la réponse que tu appliquerais, prête à être suivie sans toi. Il vaut `null` quand il n'y en a pas à donner : commande refusée, geste du mainteneur.

Finir la réponse par l'une de ces sorties :

<report>{ "status": "done" }</report>

<report>{ "status": "blocked", "question": "Un round de 9 trous compte-t-il dans l'historique ?", "recommended": "Oui, sans compter dans l'index." }</report>
