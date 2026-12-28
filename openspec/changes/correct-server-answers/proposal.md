# Proposition : corriger les réponses fausses du serveur

## Why

L'audit du 25 décembre 2026 a trouvé neuf bogues de gravité faible côté serveur (issue GitHub 87). Certaines réponses contredisent la spec ou trompent le joueur :

- L'IA est en panne et Simulator Golf Tour (SGT) répond, mais la page Parcours affiche « SGT injoignable ».
- Le serveur refuse une carte incohérente en donnant un compte, « 1 problème à corriger », alors que la spec demande le message précis.
- Un import supprimé pendant une sauvegarde est refusé avec « Lecture en cours ».

Deux autres touchent les données : un seeder de démonstration lancé seul efface les photos des rounds existants, et une sauvegarde coupée par l'arrêt du conteneur laisse un fichier partiel pour toujours.

Les neuf bogues ont été reproduits ou relus sur le code actuel avant d'écrire cette proposition.

## What Changes

Réponses et messages :

- **Carte incohérente (BUG-19).** Le refus du serveur donne les problèmes précis, comme la barre de l'éditeur : « Par 6 hors de 3 à 5 », plusieurs messages joints par « · », les identiques regroupés (« Case vide (×18) »). Le bouton de l'éditeur garde le compte.
- **Panne de l'IA (BUG-18).** Une recherche de rating qui échoue à cause de l'IA finit en « Recherche échouée » avec la note « Lecture IA indisponible ». « Relancer la recherche » et la saisie à la main restent possibles. Une carte SGT qui n'est pas une image JPEG, comme une page de maintenance, reste une panne de SGT : elle ne part plus à l'IA.
- **Nom de joueur envoyé en tableau (BUG-17).** Erreur de validation au lieu d'une erreur 500, à l'ajout et au renommage.
- **Identifiant qui n'est pas un UUID (BUG-57).** Une écriture sur `/rounds/12` ou `/imports/12` répond 404, comme la lecture, au lieu de 405.
- **Import supprimé pendant une sauvegarde (BUG-13).** 404 « Import introuvable » au lieu de 409 « Lecture en cours ».

Recherche et tri :

- **Nom de parcours sans lettre latine ni chiffre (BUG-11).** « 東京 » finit en « Introuvable sur SGT » au lieu de proposer dix parcours sans rapport. « 東京 & 大阪 » aussi : « & » se compare comme « and », mais ne suffit pas à rendre un nom comparable.
- **Suggestion de partie virtuelle (BUG-16).** À date égale, les joueurs sont triés par nom sans tenir compte de la casse, comme sur la page Joueurs.

Données et sauvegardes :

- **Seeders de démonstration (BUG-23).** `DemoRoundsSeeder` lancé seul refuse une base qui a déjà un round. `DemoImportsSeeder` a le même défaut avec les photos des imports et reçoit la même garde.
- **Dump interrompu (BUG-24).** Chaque sauvegarde commence par retirer les fichiers partiels des précédentes.

Non-objectifs :

- les autres constats de l'audit, suivis dans leurs propres issues ;
- les adresses de joueur et d'alias (`PATCH /players/12`), qui répondent aussi 405 : ni l'issue ni une spec ne demandent 404 ;
- un texte propre aux autres pannes d'une recherche de rating, comme une erreur de la base ou un worker tué : elles gardent « SGT injoignable » ;
- réparer les données déjà touchées : une note « SGT injoignable » déjà écrite reste jusqu'à la relance, et une photo déjà effacée ne revient pas.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `rounds` : deux exigences nouvelles, « Refus du serveur détaillé » et « Ordre des joueurs suggérés ». La seconde est ici et non dans `virtual-match`, dont la spec principale n'existe pas avant son archivage. « Round introuvable » gagne les scénarios des écritures.
- `scorecard-import` : « Import introuvable » couvre aussi la relance et montre les écritures ; « Correction refusée hors vérification » dit ce que reçoit une correction quand l'import vient d'être supprimé.
- `course-ratings` : deux exigences nouvelles, « IA en panne pendant une recherche » et « Nom de parcours impossible à comparer ». « Simulator Golf Tour injoignable » dit que la note se décide à la seconde tentative et gagne le scénario d'une image illisible.
- `players` : une exigence nouvelle, « Nom de joueur d'une autre forme ».
- `development-seed-data` : « Démonstration sur une base vide seulement » compte aussi les imports ; une exigence nouvelle, « Photos gardées par un seeder lancé seul ».
- `deployment` : une exigence nouvelle, « Fichier partiel retiré ».

## Impact

- Serveur : `RoundCardChecks`, `IncoherentRoundCard`, `LookUpCourseRating`, `SgtClient`, `SgtCourseMatcher`, `PlayerNameRequest`, `routes/web.php`, `SaveImportCorrection`, `ImportCorrectionController`, `VirtualMatchSuggestion`.
- Développement et déploiement : `DemoDatabaseSeeder`, `DemoRoundsSeeder`, `DemoImportsSeeder`, `docker-compose.yml`.
- Front : un commentaire. Les écrans affichent déjà le texte que le serveur envoie.
- Documentation : `ARCHITECTURE.md`, `docs/deployment.md`, `CHANGELOG.md` et la carte du skill `verify-golf-handicaps`.
- Aucune adresse nouvelle, aucune migration, aucune dépendance.
- Accès : rien ne change. Une écriture sans session sur un identifiant qui n'est pas un UUID reçoit maintenant 401 ou la redirection vers `/login`, comme toute autre écriture.
- Confidentialité : le refus détaillé ne contient que des nombres et des libellés de la carte envoyée, sans nom de joueur.
- Dépendances : `players-and-rounds`, `scorecard-ai-import`, `course-rating-sgt` et `production-deployment` sont archivés. `virtual-match` est livré en 0.5.0 et attend son archivage. Ni lui, ni `isolate-demo-round-draws`, ni `lost-writes-and-hidden-menu` ne touchent les exigences modifiées ici.
- Retour arrière : annuler les commits. Aucun format de donnée ne change.
