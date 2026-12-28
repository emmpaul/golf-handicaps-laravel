# Réparer un contrôle en échec

Le changement est dans `{{PLAN}}/`. Le travail en cours :

{{SCOPE}}

Le contrôle « {{CHECK}} » a échoué. La fin de sa sortie :

{{OUTPUT}}

Tâches laissées ouvertes, avec leur raison :

{{OPEN_TASKS}}

Questions déjà tranchées en cours de route, avec la réponse à suivre :

{{DECISIONS}}

1. Reproduire l'échec. S'il y a des fichiers non commités, ils viennent d'une session précédente : partir d'eux.
2. Corriger la cause : le code quand le test dit vrai, le test quand il contredit la spec. Les règles, les seuils et les exclusions des outils restent tels quels.
3. Un message de commit fautif se réécrit sur les commits de la branche encore absents d'`origin`. Un fichier du plan modifié revient à son contenu approuvé.
4. Relancer le contrôle en échec, puis `make check` si du code a changé. Terminé quand ils passent, que tout est commité et que `git status` est vide.

`open` reprend les tâches encore ouvertes : `browser` si le navigateur manque sur le poste, `maintainer` si elles demandent un geste du mainteneur. Une tâche ouverte sans l'une de ces raisons se finit maintenant.

Rendre `blocked` avec la question quand la réparation demande une décision du mainteneur ou une commande refusée (citer la commande). `recommended` donne la réponse que tu appliquerais, prête à être suivie sans toi. Il vaut `null` quand il n'y en a pas à donner : commande refusée, geste du mainteneur, ou réponse qui changerait le plan approuvé.

Finir la réponse par l'une de ces sorties :

<report>{ "status": "done", "open": [] }</report>

<report>{ "status": "done", "open": [{ "task": "5.2", "reason": "browser" }] }</report>

<report>{ "status": "blocked", "question": "Le test et la spec se contredisent sur l'ex æquo : lequel suivre ?", "recommended": "La spec : le test date d'avant elle." }</report>
