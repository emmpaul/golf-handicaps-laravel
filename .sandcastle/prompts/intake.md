# Cadrer une idée

L'idée du mainteneur :

{{IDEA}}

1. Lire `PRD.md`, `ROADMAP.md`, les specs d'`openspec/specs/` que l'idée touche et le code concerné. Terminé quand tu peux dire, pour chaque comportement que l'idée implique, si le dépôt le tranche déjà et où.
2. Relever les règles métier que ni l'idée ni le dépôt ne tranchent. Garder celles dont la réponse change ce que voit un joueur ou ce qui est enregistré, cinq au plus. Un choix technique, ou une règle que le dépôt tranche, se décide sans question.
3. Écrire chaque question pour qu'elle se comprenne seule, en une ou deux phrases, avec la réponse que tu recommandes. Une idée claire donne une liste vide.
4. Choisir le nom du changement en anglais, en kebab-case, absent d'`openspec/changes/` et de son archive, et son type parmi `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.

Finir la réponse par :

<report>
{
    "name": "remembered-player",
    "type": "feat",
    "summary": "Chaque téléphone retient le joueur choisi.",
    "questions": [
        {
            "question": "Que montre l'accueil quand le joueur retenu a été supprimé ?",
            "recommended": "La liste des joueurs, comme à la première visite."
        }
    ]
}
</report>
