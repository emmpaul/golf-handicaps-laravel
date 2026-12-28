# Réviser un changement OpenSpec

Le changement est dans `{{PLAN}}/`. Une relecture a rendu ces objections bloquantes :

{{PROBLEMS}}

Questions déjà tranchées en cours de route, avec la réponse à suivre :

{{DECISIONS}}

État du travail : {{PARTIAL}}

1. Lire tout le changement, puis le code ou la spec que cite chaque objection.
2. Régler chaque objection dans l'artefact où le problème naît, puis reporter la décision dans les autres : proposition, design, deltas et tâches racontent le même changement. Une objection contredite par le dépôt se règle en écrivant dans le plan le fait qui la réfute.
3. Relire le changement en entier. Terminé quand chaque objection a sa réponse dans le texte et qu'aucune phrase d'un autre artefact ne la contredit.
4. Lancer `make openspec ARGS="validate --all --strict"` et corriger jusqu'au vert.
5. Commiter sous `docs(openspec): …`, avec un sujet qui dit ce qui a été tranché. Terminé quand `git status` est vide.

Une objection qui demande de choisir une règle métier appartient au mainteneur, sauf si une question tranchée y répond : rendre `blocked` avec la question. `recommended` donne la réponse que tu appliquerais, prête à être suivie sans toi. Il vaut `null` quand il n'y en a pas à donner : commande refusée, geste du mainteneur.

Finir la réponse par l'une de ces sorties :

<report>{ "status": "done" }</report>

<report>{ "status": "blocked", "question": "Un ex æquo compte-t-il pour une victoire ?", "recommended": "Non, un ex æquo ne compte pour personne." }</report>
