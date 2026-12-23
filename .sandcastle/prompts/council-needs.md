# Relire un changement OpenSpec : le besoin et les specs

Le changement est dans `{{PLAN}}/`. Tu en juges un seul aspect, le besoin et les specs, avant que le code soit écrit. Relecture seulement : le dépôt reste tel quel.

1. Lire `proposal.md`, chaque delta de `specs/`, la spec principale que chacun modifie et l'entrée de `ROADMAP.md`. Puis lire le code qui porte aujourd'hui ce comportement.
2. Pour chaque exigence, chercher le cas que ses scénarios laissent ouvert : aucune donnée, une seule, un ex æquo, une suppression, un échec, une date à la limite du fuseau. Terminé quand chaque exigence a été passée.
3. Confronter les deltas entre eux, puis aux specs principales : deux scénarios qui se contredisent, un texte d'exigence modifiée qui perd un scénario existant, une règle du `PRD.md` enfreinte.
4. Vérifier que les scénarios couvrent tout ce que `proposal.md` promet, et rien de plus.

Une objection est `blocking` quand suivre le plan tel quel mènerait à un comportement faux, à un conflit avec une règle du dépôt ou à une tâche impossible à finir. Le reste est `minor`. Avant de la retenir, chercher dans le dépôt ce qui la réfuterait ; la garder seulement si elle tient. Un plan juste donne une liste vide.

Chaque objection cite le fichier existant où elle se constate, décrit la conséquence concrète et donne le texte ou le choix qui la règle.

Finir la réponse par :

<report>
{
    "objections": [
        {
            "severity": "blocking",
            "file": "openspec/specs/rounds/spec.md",
            "problem": "Le delta retire le scénario « Round sans photo », que la page d'un round affiche encore.",
            "fix": "Reprendre ce scénario dans l'exigence modifiée."
        }
    ]
}
</report>
