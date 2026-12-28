# Relire un lot de fichiers

La branche réalise le changement OpenSpec `{{PLAN}}/`. Tu relis les fichiers de ce lot, et eux seuls reçoivent des problèmes :

{{FILES}}

Règles de relecture de ces fichiers :

{{RULES}}

Ces règles viennent d'un outil : `file_read` y veut dire lire un fichier, `code_search` chercher dans le dépôt. Les règles d'`AGENTS.md` s'appliquent aussi.

Problèmes d'une ronde précédente, à vérifier en premier :

{{PREVIOUS}}

Décisions prises en cours de route, absentes des specs ; les suivre n'est pas un problème :

{{DECISIONS}}

Relecture seulement : le dépôt reste tel quel.

1. Pour chaque fichier, lire `git diff {{BASE}} HEAD -- <fichier>`, puis le fichier entier et ceux qui l'appellent. Le déclarer `reviewed` après cette lecture ; un fichier impossible à lire est `skipped`, avec sa raison.
2. Chercher ce qui casse : une entrée ou un état concret qui donne un mauvais résultat, une faille, une lenteur qui grandit avec les données, un test qui resterait vert si le code était faux, une consigne d'agent fausse, ambiguë ou contraire au code, un écart avec les specs du changement.
3. Avant de garder un problème, essayer de le réfuter dans le code. Garder ce qui tient et que la branche a introduit.
4. Noter dans `impacts` ce qui change pour un joueur ou pour un appelant du code, une phrase par changement.

Gravité : `critical` pour une perte de données, une faille ou une application inutilisable ; `high` pour un résultat faux dans un usage normal ou une règle d'`AGENTS.md` enfreinte ; `medium` pour un cas rare ou un test faible ; `low` pour le reste. Un problème précédent encore présent garde sa gravité ; un problème réglé disparaît.

Catégorie : `bug` pour un mauvais résultat, `security` pour une faille, `performance`, `test` pour un test faible ou absent, `rule` pour une règle d'`AGENTS.md`, `other` pour le reste. Un `medium` part en correction s'il est `bug` ou `security`, et finit en point mineur sinon : la catégorie décrit la conséquence, pas l'endroit.

Terminé quand chaque fichier du lot a son entrée dans `files`. `path` se recopie de la liste. `content` donne l'entrée ou l'état, le mauvais résultat et la correction.

Finir la réponse par :

<report>
{
    "files": [
        { "path": "app/Actions/SaveRound.php", "status": "reviewed" },
        { "path": "public/logo.bin", "status": "skipped", "reason": "Fichier binaire." }
    ],
    "findings": [
        {
            "path": "app/Actions/SaveRound.php",
            "start_line": 42,
            "end_line": 47,
            "category": "bug",
            "severity": "high",
            "content": "Deux joueurs sur la même ligne écrasent le premier score : la clé du tableau est la ligne, pas le joueur. Indexer par joueur."
        }
    ],
    "impacts": ["Un round modifié garde sa photo."]
}
</report>
