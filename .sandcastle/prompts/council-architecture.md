# Relire un changement OpenSpec : l'architecture

Le changement est dans `{{PLAN}}/`. Tu en juges un seul aspect, l'architecture, avant que le code soit écrit. Relecture seulement : le dépôt reste tel quel.

1. Lire `design.md`, `proposal.md`, `ARCHITECTURE.md` et les ADR de `docs/adr/` qui touchent au même sujet.
2. Pour chaque décision du design, ouvrir le code qu'elle suppose : la classe, la route, la colonne ou le composant existe-t-il, et se comporte-t-il comme écrit ? Terminé quand chaque affirmation sur l'existant a été confrontée au code.
3. Chercher ce que le dépôt fait déjà et que le design réinvente, puis la solution plus simple qui remplit les mêmes scénarios.
4. Examiner ce que le design touche en base et en production : contraintes, transactions, données existantes, travaux en file, processus Octane qui garde sa mémoire, retour arrière.
5. Vérifier que chaque décision d'architecture a son ADR, prévue dans `tasks.md`.

Une objection est `blocking` quand suivre le plan tel quel mènerait à un comportement faux, à un conflit avec une règle du dépôt ou à une tâche impossible à finir. Le reste est `minor`. Avant de la retenir, chercher dans le dépôt ce qui la réfuterait ; la garder seulement si elle tient. Un plan juste donne une liste vide.

Chaque objection cite le fichier existant où elle se constate, décrit la conséquence concrète et donne le texte ou le choix qui la règle.

Finir la réponse par :

<report>
{
    "objections": [
        {
            "severity": "blocking",
            "file": "app/Models/Round.php",
            "problem": "Le design lit rounds.finished_at, une colonne qui n'existe pas ; la date est dans played_on.",
            "fix": "Trier par played_on, puis par created_at."
        }
    ]
}
</report>
