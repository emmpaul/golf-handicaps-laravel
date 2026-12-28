# Faire une section de tâches

Le changement est dans `{{PLAN}}/`. Ta section :

{{SECTION}}

Questions déjà tranchées en cours de route, avec la réponse à suivre :

{{DECISIONS}}

- État du travail : {{PARTIAL}}
- Navigateur : {{BROWSER}}.
- La base et les photos du mainteneur sont déjà à l'abri : `make demo` est permis, `make data-save` et `make data-restore` sont à sauter.

1. Lire `proposal.md`, `design.md`, les deltas de `specs/` et `tasks.md`, puis le code que la section touche. Les sections précédentes sont dans l'historique de la branche.
2. Faire les tâches non cochées de ta section, dans l'ordre, et celles-là seulement. Cocher chacune dans `tasks.md` quand la preuve qu'elle demande a été vue ; le texte des tâches reste tel quel.
3. Garder `proposal.md`, `design.md` et `specs/` tels quels : le plan est approuvé.
4. Commiter, en autant de commits que d'étapes utiles à relire. Terminé quand `git status` est vide et que `make check` passe sur le dernier commit.

Une tâche peut rester ouverte pour deux raisons :

- `browser` : elle demande le navigateur, et il est indisponible ;
- `maintainer` : elle demande un geste que seul le mainteneur peut faire, comme fournir un secret ou agir sur la production.

La nommer alors dans `open` par son numéro.

Rendre `blocked` avec la question, en laissant les fichiers en place, dans les cas où `AGENTS.md` arrête l'apply, et quand une commande nécessaire est refusée (citer la commande). `recommended` donne la réponse que tu appliquerais, prête à être suivie sans toi. Il vaut `null` quand il n'y en a pas à donner : commande refusée, geste du mainteneur, ou réponse qui changerait le plan approuvé.

Finir la réponse par l'une de ces sorties :

<report>{ "status": "done", "open": [] }</report>

<report>{ "status": "done", "open": [{ "task": "5.2", "reason": "browser" }] }</report>

<report>{ "status": "blocked", "question": "Un ex æquo compte-t-il pour une victoire ?", "recommended": "Non, un ex æquo ne compte pour personne." }</report>

<report>{ "status": "blocked", "question": "Commande refusée : docker volume rm golf_pgsql. La lancer à la main ?", "recommended": null }</report>
