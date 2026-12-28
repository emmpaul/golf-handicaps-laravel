# Corriger les problèmes d'une relecture

Le changement est dans `{{PLAN}}/`. La relecture de la branche a relevé :

{{PROBLEMS}}

Questions déjà tranchées en cours de route, avec la réponse à suivre :

{{DECISIONS}}

État du travail : {{PARTIAL}} La base et les photos du mainteneur sont déjà à l'abri : `make data-save` et `make data-restore` sont à sauter.

1. Pour chaque problème, partir de sa description plutôt que de ses numéros de ligne, qui peuvent être décalés, et le confirmer dans le code.
2. Le reproduire par un test rouge quand il touche un comportement, puis corriger la cause. Une preuve absente se comble par le test ou la commande qui manque.
3. Un problème que le code réfute se laisse tel quel. S'il se réfute parce que la preuve existe mais se trouve mal, la rendre visible : un nom de test qui reprend le scénario.
4. Garder `proposal.md`, `design.md`, `specs/` et le texte de `tasks.md` tels quels : le plan est approuvé.
5. Commiter. Terminé quand chaque problème est corrigé ou réfuté, que `make check` passe et que `git status` est vide.

Rendre `blocked` avec la question dans les cas où `AGENTS.md` arrête l'apply, et quand une commande nécessaire est refusée (citer la commande). `recommended` donne la réponse que tu appliquerais, prête à être suivie sans toi. Il vaut `null` quand il n'y en a pas à donner : commande refusée, geste du mainteneur, ou réponse qui changerait le plan approuvé.

Finir la réponse par l'une de ces sorties :

<report>{ "status": "done" }</report>

<report>{ "status": "blocked", "question": "La spec et le design se contredisent sur l'ex æquo : lequel suivre ?", "recommended": null }</report>
