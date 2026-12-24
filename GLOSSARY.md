# Golf Handicaps

Le vocabulaire d'un groupe d'amis qui joue au golf sur simulateur : ses rounds, l'index de chaque joueur et les coups à rendre avant une partie.

## Rounds et cartes

**Round** :
Les 18 trous joués par 1 à 4 joueurs sur un parcours à une date, avec le brut de chacun sur chaque trou. Il garde ses propres pars et index de trou.
_À éviter_ : partie, ronde, match

**Carte** :
Le contenu d'un round tel qu'il se saisit : parcours, tees, date, 18 trous et 1 à 4 lignes. Elle peut être incomplète tant que le round n'est pas enregistré.
_À éviter_ : feuille, photo (la photo est une image de la carte)

**Ligne** :
La place d'un joueur sur une carte, avec ses 18 scores. Elle peut ne pas encore être associée à un joueur.
_À éviter_ : colonne, rangée

**Joueur-round** :
Un joueur sur un round enregistré, avec son brut et son index juste avant ce round.
_À éviter_ : participation, ligne (pour un round enregistré)

**Contrôle de cohérence** :
Une règle qu'une carte doit respecter pour devenir un round. Un contrôle en défaut donne un **problème**, rattaché aux cases fautives.
_À éviter_ : validation, erreur

**Doublon** :
Un round de même parcours, même date, mêmes joueurs et mêmes bruts qu'un round déjà enregistré.

## Parcours et ratings

**Parcours** :
Un nom et des tees, sans tenir compte de la casse ni des espaces autour. Le même terrain joué d'autres tees est un autre parcours.
_À éviter_ : terrain, paire

**Tees** :
Les départs d'où un parcours est joué (« Red », « Blue »).
_À éviter_ : départs, boîtes

**Parcours connu** :
Un parcours qui a au moins un round. Ses pars, index de trou et distances de référence sont ceux de son round le plus récent.

**Rating** :
La course rating et le slope confirmés d'un parcours, toujours ensemble.
_À éviter_ : cote, évaluation

**Course rating** :
Le score attendu d'un joueur d'index zéro sur un parcours, à une décimale.
_À éviter_ : rating (pour ce seul nombre)

**Slope** :
La difficulté relative d'un parcours pour un joueur d'index élevé. 113 est la valeur neutre.

**Sans rating** :
L'état d'un parcours qui n'a pas de rating confirmée. Le par du round tient alors lieu de course rating, et le slope vaut 113.

## Recherche des ratings

**Recherche** :
La quête automatique de la rating d'un parcours sur Simulator Golf Tour.
_À éviter_ : lookup, synchronisation

**Parcours SGT** :
Un parcours de la liste de Simulator Golf Tour, avec sa carte et ses tees. Il ne devient jamais un parcours connu.

**Candidat** :
Un parcours SGT qui pourrait correspondre au parcours recherché, soumis au choix de l'utilisateur.

**Tee lu** :
Un tee de la carte d'un parcours SGT, avec sa course rating et son slope.

**Proposition** :
Une rating trouvée par la recherche et pas encore confirmée. Elle n'entre dans aucun calcul.
_À éviter_ : suggestion

## Index et handicap

**Index** :
Le niveau d'un joueur, à une décimale, calculé sur ses 20 derniers rounds au plus. Sans autre précision, « index » désigne toujours celui d'un joueur.
_À éviter_ : handicap (seul), HCP

**Index provisoire** :
L'index d'un joueur qui n'a que 1 ou 2 rounds.

**Index de trou** :
Le rang de difficulté d'un trou dans son parcours, de 1 (le plus difficile) à 18.
_À éviter_ : index (seul), handicap du trou

**Score ajusté** :
Le total d'un joueur sur un round, chaque trou compté au plus au par + 4.

**Différentiel** :
Ce que vaut un score ajusté une fois rapporté à la rating du parcours, à une décimale.

**Différentiel retenu** :
Un différentiel qui compte dans l'index actuel du joueur, parmi les meilleurs de ses 20 derniers rounds.

**Handicap de jeu** :
Le nombre entier de coups que l'index d'un joueur lui donne sur un parcours, rating et par compris. Il peut être négatif.
_À éviter_ : handicap de parcours, handicap (seul), HCP

**Écart au par** :
Le score d'un trou moins son par.
_À éviter_ : écart (seul, qui est aussi un mode de calcul des coups)

## Scores et classement

**Brut** :
Les coups réellement joués, sur un trou ou sur un round.
_À éviter_ : gross, score brut

**Net** :
Le brut d'un round moins le handicap de jeu tiré de l'index juste avant ce round.

**Classement net** :
Les joueurs rangés par net croissant. Des nets égaux partagent le même rang, et le rang suivant saute les places partagées.
_À éviter_ : leaderboard

**Partie virtuelle** :
Le classement net de joueurs-rounds joués sur le même parcours à des dates quelconques, un seul par joueur. Elle n'est jamais enregistrée.
_À éviter_ : match virtuel, comparaison

**Suggestion** :
Les joueurs-rounds joués sur le même parcours à quelques jours d'un round, proposés pour une partie virtuelle.
_À éviter_ : proposition

## Coups

**Partie** :
Un match à venir entre 2 à 4 joueurs, préparé sur un parcours connu. Elle n'est jamais enregistrée.
_À éviter_ : round (pour un match pas encore joué)

**Coups reçus** :
Les coups qu'un joueur peut retrancher de son brut dans une partie, répartis d'abord sur les trous les plus difficiles.

**Coups rendus** :
Les coups qu'un joueur au handicap de jeu négatif ajoute à son brut dans une partie, répartis d'abord sur les trous les plus faciles.

**Mode Écart** :
Le partage des coups où le plus petit handicap de jeu reçoit 0 coup, et chaque autre joueur sa différence avec lui.

**Mode Complet** :
Le partage des coups où chaque joueur reçoit son handicap de jeu entier.

## Joueurs et imports

**Joueur** :
Un membre du groupe qui a ou aura des rounds. Il n'a pas de compte.
_À éviter_ : utilisateur, compte, membre

**Alias** :
Un nom sous lequel la carte du simulateur désigne un joueur. Il n'appartient qu'à un joueur à la fois.
_À éviter_ : surnom, pseudo

**Import** :
Une photo de carte envoyée pour devenir un round, de sa mise en attente à son enregistrement.
_À éviter_ : envoi, scan

**Photo gardée** :
Une photo restée sur l'appareil en attendant de partir. Elle n'est pas encore un import.

**Lecture** :
Le déchiffrage par l'IA de la photo d'un import.
_À éviter_ : OCR, scan

**Brouillon** :
La carte telle que la lecture l'a rendue, avant toute retouche.

**Nom lu** :
Le nom que la lecture a déchiffré sur une ligne, tel quel, avant son association à un joueur.

**Correction d'import** :
La carte d'un import telle que l'utilisateur l'a retouchée, gardée jusqu'à l'enregistrement du round.
_À éviter_ : brouillon (pour une carte retouchée), correction (seule, qui est aussi la modification d'un round enregistré)

**Import SQLite** :
La reprise unique des données de l'ancienne application. Il n'a rien d'un import de carte.
_À éviter_ : import (seul), migration
