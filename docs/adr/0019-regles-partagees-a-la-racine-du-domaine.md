# 0019. Règles partagées à la racine du domaine

## Statut

Acceptée, 2026-12-24 (changement OpenSpec `single-course-match-and-round-order`).

## Contexte

« Même parcours » (nom et tees, sans casse ni espaces autour) était écrit 16 fois dans 14 fichiers, sous cinq formes : jointure d'un round vers sa rating, filtre sur `rounds`, filtre sur `course_ratings`, clé d'un `distinct on`, cible d'un `on conflict` (issue GitHub 71). L'ordre des rounds, du plus récent au plus ancien, était recopié de la même façon. Une copie avait divergé : la page Partie virtuelle comparait en PHP, qui ne met pas « İ » en minuscule comme PostgreSQL.

Trois domaines ont besoin de ces règles. `Rounds` dépend de `Courses` et de `Handicaps`, `Courses` dépend de `Handicaps`, et `Handicaps` d'aucun des deux ; l'ADR 0001 veut des dépendances dans un seul sens. Les requêtes partent de `Round`, `RoundPlayer`, `PlayerRoundStat`, `Score` ou `CourseRating`, tantôt en Eloquent, tantôt après `toBase()`.

## Alternatives

- **Dans `Courses`** : `Handicaps` dépendrait de `Courses`, qui dépend déjà de `Handicaps`.
- **Dans `Handicaps`** : les sens seraient respectés, mais personne n'y chercherait la définition d'un parcours.
- **Des scopes Eloquent sur `Round`**, comme `Player::withColorSlot` : plusieurs lectures partent d'un autre modèle, et un scope n'existe plus après `toBase()`.
- **Un domaine partagé neuf** : un dossier pour deux petites classes.
- **Une seule classe pour les deux règles** : plusieurs lectures trient sans comparer de parcours, et aucun nom juste ne couvre les deux.

## Décision

- **À la racine d'`App\Domain`.** Une règle dont plusieurs domaines se servent, et qui ne dépend d'aucun, y a sa classe, comme `LocalTime`. Une classe par règle.
- **Des morceaux de requête, pas des lectures.** La classe est `final`, sans état, à méthodes statiques. Un filtre se branche par `->tap(...)`, une jointure par `->leftJoin(...)` : les deux constructeurs de requêtes de Laravel les acceptent, et chaque Query garde sa requête.
- **`App\Domain\CourseMatch`** détient « même parcours » : `key()` donne l'expression, `on()` le filtre, `ratingOfRound()` la jointure d'un round vers sa rating. Son docblock dit pourquoi aucune lecture ne filtre sur `status = 'confirmed'`.
- **`App\Domain\RoundOrder`** détient l'ordre des rounds : date de jeu, date d'enregistrement, puis identifiant. `latestFirst()` va du plus récent au plus ancien, `oldestFirst()` dans l'autre sens.
- **Seulement `Illuminate`.** Une règle d'architecture refuse à ces classes tout autre code de l'application, modèles compris.

## Conséquences

- Une nouvelle lecture appelle la règle sans connaître son expression SQL. Son test prouve qu'elle l'emploie ; les cas de casse et d'espaces sont dans `tests/Feature/CourseMatchTest.php`, ceux des rounds du même jour dans `tests/Feature/RoundOrderTest.php`.
- Un test d'architecture lit le texte d'`app/` et refuse une copie du tri hors de `RoundOrder`. Un même tri écrit autrement lui échappe.
- L'index unique de `course_ratings` garde sa propre écriture, dans une migration qui ne dépend pas du code. S'il différait de `key()`, PostgreSQL refuserait l'`on conflict` et les tests de `SaveCourseRating` échoueraient.
- La racine d'`App\Domain` n'est pas un fourre-tout : une règle d'un seul domaine reste dans son dossier.
