# Rédiger la pull request

La branche réalise le changement OpenSpec `{{PLAN}}/`. Son contenu est `git log {{BASE}}..HEAD` et `git diff {{BASE}} HEAD`. Tu rends un titre et un texte ; le dépôt reste tel quel.

Preuves par scénario :

{{PROOFS}}

Tâches ouvertes :

{{OPEN_TASKS}}

Problèmes bloquants :

{{BLOCKING}}

Points mineurs :

{{MINOR}}

1. Lire la proposition, les messages de commit et le diff. Terminé quand tu peux dire ce que la branche change pour un joueur, pour le code et pour le mainteneur.
2. Écrire le titre en Conventional Commits, en anglais, sujet sans majuscule ni point final.
3. Écrire le texte en français, pour quelqu'un qui découvre le changement :
    - **Pourquoi** : le problème, en deux ou trois phrases ;
    - **Ce qui change** : par comportement, pas par fichier ;
    - **Preuves** : regroupées par spec, avec les tests ou essais qui comptent et chaque scénario non vérifié ;
    - **À faire avant la fusion** : chaque tâche ouverte par son numéro et chaque problème bloquant par son fichier. Section absente s'il n'y en a aucun ;
    - **Points mineurs** : chacun en une ligne, avec le fichier qu'il cite. Section absente s'il n'y en a aucun.

Un nom de joueur, un score, une capture ou une autre donnée locale se décrit sans être recopié. Le texte finit sur sa dernière section, sans signature.

Finir la réponse par :

<report>
{
    "title": "feat(rounds): remember the player on each phone",
    "body": "## Pourquoi\n\nChaque visite demande de choisir son joueur.\n\n## Ce qui change\n\n…"
}
</report>
