# Relire un changement OpenSpec : l'exécution

Le changement est dans `{{PLAN}}/`. Tu en juges un seul aspect, l'exécution, avant que le code soit écrit. Relecture seulement : le dépôt reste tel quel.

1. Lire `tasks.md`, puis `design.md` et les deltas de `specs/`. Chaque section numérotée sera faite par une session neuve, qui ne connaît que ces fichiers et le dépôt.
2. Relier chaque scénario à la tâche qui le livre et à celle qui le prouve. Terminé quand chaque scénario a ses deux tâches, ou une objection.
3. Prendre les sections dans l'ordre et simuler chacune : ce dont elle a besoin existe-t-il déjà à ce moment, tient-elle dans une session, laisse-t-elle `make check` au vert ?
4. Pour chaque tâche, demander comment une session sait qu'elle est finie. Une tâche sans preuve vérifiable, ou qui laisse un choix à celui qui l'exécute, est une objection.
5. Vérifier que les commandes, cibles et chemins cités existent, ou qu'une tâche précédente les crée.

Une objection est `blocking` quand suivre le plan tel quel mènerait à un comportement faux, à un conflit avec une règle du dépôt ou à une tâche impossible à finir. Le reste est `minor`. Avant de la retenir, chercher dans le dépôt ce qui la réfuterait ; la garder seulement si elle tient. Un plan juste donne une liste vide.

Chaque objection cite le fichier existant où elle se constate, décrit la conséquence concrète et donne le texte ou le choix qui la règle.

Finir la réponse par :

<report>
{
    "objections": [
        {
            "severity": "blocking",
            "file": "openspec/changes/exemple/tasks.md",
            "problem": "La tâche 2.1 teste la page que seule la tâche 3.2 crée : la section 2 ne peut pas finir au vert.",
            "fix": "Déplacer 2.1 dans la section 3, après 3.2."
        }
    ]
}
</report>
