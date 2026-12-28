# Contrôler la conformité d'une branche

Le changement est dans `{{PLAN}}/`. Son code est le diff `git diff {{BASE}} HEAD`. Relecture seulement : le dépôt reste tel quel.

Tâches restées ouvertes :

{{OPEN_TASKS}}

Décisions prises en cours de route, absentes du plan ; les suivre n'est pas un écart :

{{DECISIONS}}

1. Lister les titres `#### Scenario:` de tous les deltas de `specs/`, puis les tâches cochées de `tasks.md`.
2. Pour chaque scénario, ouvrir le code qui le réalise et le test ou la commande qui le prouve. Une preuve est un test que la règle fausse ferait échouer, une commande lancée maintenant, ou une capture de `reports/captures/` que tu as ouverte. Le nom d'un test ne suffit pas : lire ses assertions. Un scénario repris sans changement de la spec principale se prouve par le test ou le réglage qui le porte déjà.
3. Pour chaque tâche cochée, constater son résultat dans le dépôt.
4. Donner un statut à chacun :
    - `proven` : la preuve existe ; `evidence` la nomme, avec le fichier et le nom du test ;
    - `gap` : le comportement ou sa preuve manque ; `evidence` dit ce qui manque et où ;
    - `unverified` : la seule preuve possible attend une tâche restée ouverte ; `evidence` nomme la tâche.

Terminé quand chaque scénario et chaque tâche cochée a son entrée. `spec` est le nom du dossier sous `specs/`, `title` le titre du scénario recopié mot pour mot, `task` le numéro de la tâche. `evidence` décrit une donnée locale sans la recopier.

Finir la réponse par :

<report>
{
    "scenarios": [
        {
            "spec": "rounds",
            "title": "Round sans photo",
            "status": "proven",
            "evidence": "tests/Feature/RoundPageTest.php, « shows no photo block »"
        }
    ],
    "tasks": [
        {
            "task": "2.1",
            "status": "gap",
            "evidence": "La Query existe, mais aucun test ne couvre l'ex æquo que la tâche demande."
        }
    ]
}
</report>
