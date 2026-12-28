# scorecard-import Specification

## Purpose
Transformer la photo d'une carte de score du simulateur en round enregistré : envoi et conservation de la photo, lecture en file, écran de correction de chaque valeur lue, puis enregistrement avec les contrôles de cohérence des rounds.

## Requirements

### Requirement: Envoi d'une photo
L'écran d'import SHALL accepter une photo choisie dans les fichiers ou prise au téléphone, dans un format que le navigateur sait afficher (JPEG, PNG, WebP, HEIC sur appareil Apple), la garder sur l'appareil dès qu'elle est préparée, puis l'envoyer pour la mettre en file de lecture, sans étape de cadrage. Un fichier que le navigateur ne sait pas lire MUST afficher « Format de photo non lisible, exporte-la en JPEG » et proposer la saisie manuelle.

#### Scenario: Photo JPEG
- **WHEN** l'utilisateur choisit en ligne la photo JPEG de la carte de référence `IMG_3064`
- **THEN** aucun écran de cadrage ne s'affiche, l'import apparaît « En attente » dans la liste des imports, et l'écran affiche « Lecture en file d'attente. Tu peux envoyer la photo suivante. »

#### Scenario: Fichier illisible par le navigateur
- **WHEN** l'utilisateur choisit un fichier que le navigateur ne sait pas décoder
- **THEN** l'écran affiche « Format de photo non lisible, exporte-la en JPEG » et le lien « Saisie manuelle », et aucun import n'est créé ni aucune photo gardée sur l'appareil

#### Scenario: Fichier illisible par le serveur
- **WHEN** une demande d'import arrive avec un fichier qui n'est pas une image
- **THEN** le système refuse avec « Photo illisible », sans créer d'import ni écrire de fichier

#### Scenario: Envoi sans session
- **WHEN** une demande d'import arrive sans session ouverte par le code d'accès
- **THEN** le système la refuse sans créer d'import

### Requirement: Prise de photo depuis l'app
Sur un appareil à écran tactile, l'écran d'import SHALL proposer « Prendre une photo », qui ouvre l'appareil photo arrière sans passer par la photothèque. La photo prise MUST suivre le même parcours qu'une photo choisie dans les fichiers. Le choix d'un fichier SHALL rester disponible. Sur un appareil sans écran tactile, « Prendre une photo » MUST NOT s'afficher.

#### Scenario: Photo prise au téléphone
- **WHEN** sur iPhone, l'utilisateur touche « Prendre une photo » et prend la photo de la carte de référence
- **THEN** l'import apparaît « En attente » dans la liste des imports, comme une photo choisie dans les fichiers

#### Scenario: Prise de vue annulée
- **WHEN** l'utilisateur touche « Prendre une photo » puis annule dans l'appareil photo
- **THEN** l'écran d'import reste tel qu'il était, sans message d'erreur

#### Scenario: Ordinateur
- **WHEN** l'utilisateur ouvre l'écran d'import sur un ordinateur sans écran tactile
- **THEN** « Prendre une photo » ne s'affiche pas et le champ « Photo de la carte » reste disponible

### Requirement: Une action principale à l'import
Sur un appareil à écran tactile, l'écran d'import SHALL présenter « Prendre une photo » et « Choisir une photo » en deux tuiles côte à côte de même largeur, sans libellé de champ entre elles ; sans écran tactile, seule la tuile « Choisir une photo » s'affiche, sur toute la largeur du groupe. Le champ de fichier MUST garder le nom accessible « Photo de la carte ».

#### Scenario: Écran d'import sur iPhone
- **WHEN** l'utilisateur ouvre `/import` sur un iPhone
- **THEN** « Prendre une photo » (icône d'appareil photo ambre, « CAMÉRA ») et « Choisir une photo » (icône d'image claire, « PHOTOTHÈQUE ») sont deux tuiles de même largeur, fond `oklch(0.17 0.006 260)`, séparées par un filet de 1 px, dans un groupe aux coins de 14 px, et aucun libellé « Photo de la carte » n'est affiché entre elles

#### Scenario: Ordinateur sans écran tactile
- **WHEN** l'utilisateur ouvre `/import` sur un ordinateur sans écran tactile
- **THEN** seule la tuile « Choisir une photo » s'affiche, sur toute la largeur du groupe

#### Scenario: Champ toujours trouvable
- **WHEN** un test cherche le champ de fichier par son nom « Photo de la carte »
- **THEN** il le trouve

### Requirement: Conservation de la photo
Le système SHALL conserver la photo de chaque import au format WebP, redressée selon son orientation et sans ses métadonnées. Le fichier envoyé par le navigateur MUST NOT être écrit tel quel sur le serveur. La photo d'un import MUST n'être servie qu'avec une session ouverte par le code d'accès, avec le type `image/webp`, et devient celle du round enregistré depuis l'import.

#### Scenario: Photo stockée en WebP
- **WHEN** l'utilisateur envoie la photo JPEG d'une carte
- **THEN** le serveur ne garde de cette photo qu'un fichier WebP, et la photo de l'import est servie avec le type `image/webp`

#### Scenario: Photo tournée par son orientation
- **WHEN** l'utilisateur envoie une photo enregistrée de côté avec une orientation EXIF qui la remet droite
- **THEN** la photo servie est droite et ne contient plus de données EXIF

#### Scenario: Photo sans session
- **WHEN** un visiteur sans session demande l'adresse de la photo d'un import
- **THEN** le système le redirige vers `/login` sans envoyer l'image

#### Scenario: Consultation de la photo d'un round importé
- **WHEN** l'utilisateur ouvre le round enregistré depuis l'import de la carte de référence
- **THEN** la page du round affiche l'image « Carte du round », la photo de l'import

### Requirement: Lecture en tâche de fond
Une fois la photo envoyée, le système SHALL mettre sa lecture en file et rendre la main tout de suite. Chaque import affiche son état : « En attente », « Lecture en cours », « Prêt à vérifier » ou « Échec ». L'utilisateur peut quitter la page et revenir. Plusieurs imports peuvent attendre en même temps.

#### Scenario: Plusieurs photos d'un coup
- **WHEN** l'utilisateur envoie 3 photos à la suite
- **THEN** les 3 imports apparaissent dans la liste des imports avec leur état, et chacun passe à « Prêt à vérifier » quand sa lecture est terminée

#### Scenario: Retour après fermeture
- **WHEN** l'utilisateur ferme l'app pendant une lecture puis la rouvre
- **THEN** l'import apparaît avec son état à jour, et son écran de correction s'ouvre s'il est « Prêt à vérifier »

#### Scenario: Liste qui se met à jour
- **GIVEN** la liste des imports affiche un import « En attente »
- **WHEN** sa lecture se termine pendant que la page est ouverte
- **THEN** l'import passe à « Prêt à vérifier » sans que l'utilisateur recharge la page

### Requirement: Liste des imports
L'écran d'import SHALL lister les 20 imports les plus récents, du plus récent au plus ancien, avec leur état et leur action : « Vérifier » pour un import « Prêt à vérifier » sans round, « Ouvrir l'écran de correction vide » et « Relancer la lecture » pour un import en « Échec », « Voir le round » pour un import enregistré, et « Supprimer » pour un import « En attente », « Prêt à vérifier » ou « Échec » sans round. Un import en « Échec » MUST afficher la raison de l'échec.

#### Scenario: Import prêt
- **WHEN** la liste contient un import « Prêt à vérifier » sans round
- **THEN** sa ligne propose « Vérifier » et « Supprimer »

#### Scenario: Import enregistré
- **WHEN** la liste contient un import dont le round est enregistré
- **THEN** sa ligne propose « Voir le round », qui ouvre la page du round, et ne propose pas « Supprimer »

#### Scenario: Import en échec
- **WHEN** la liste contient un import en « Échec » faute de budget
- **THEN** sa ligne affiche « Budget IA du mois atteint » et propose « Ouvrir l'écran de correction vide », « Relancer la lecture » et « Supprimer »

#### Scenario: Import en lecture
- **WHEN** la liste contient un import « Lecture en cours »
- **THEN** sa ligne ne propose aucune action

### Requirement: Échec de la lecture
Quand la lecture d'un import ne donne pas de brouillon, le système SHALL passer l'import en « Échec » avec la raison de l'échec. Une erreur passagère (réseau, service surchargé) MUST être réessayée une fois avant l'« Échec ». Une réponse facturée mais inexploitable MUST mener à l'« Échec » sans nouvelle tentative.

#### Scenario: Deux erreurs passagères
- **WHEN** la lecture d'un import échoue deux fois de suite sur une erreur réseau
- **THEN** l'import passe à « Échec » et propose l'écran de correction vide

#### Scenario: Une erreur passagère puis une lecture
- **WHEN** la première tentative échoue sur une erreur réseau et la seconde rend un brouillon
- **THEN** l'import est « Prêt à vérifier » avec ce brouillon

#### Scenario: Réponse inexploitable
- **WHEN** l'IA répond par un brouillon qui ne respecte pas la forme attendue
- **THEN** l'import passe à « Échec » après cette seule tentative

### Requirement: Relance de la lecture
Pour un import en « Échec » sans round, « Relancer la lecture » SHALL remettre l'import « En attente » avec la même photo enregistrée, sans nouvel envoi, et mettre sa lecture en file. La relance suit le parcours d'une première lecture : un seul appel à l'IA par tentative, coût compté et plafond vérifié avant l'appel (spec `scorecard-ai-completion`). La raison de l'échec et la correction enregistrée sur l'écran vide sont effacées, et l'écran affiche « Lecture relancée. ».

#### Scenario: Relance après une erreur de l'IA
- **GIVEN** un import en « Échec » avec « Lecture IA indisponible »
- **WHEN** l'utilisateur touche « Relancer la lecture » et que l'IA rend le brouillon de la carte de référence, facturé 3 000 tokens d'entrée et 1 200 de sortie
- **THEN** l'import passe « En attente » puis « Prêt à vérifier », sa photo est le même fichier qu'avant la relance, et le cumul du mois augmente de 18 000 micro-dollars

#### Scenario: Relance au-delà du plafond
- **GIVEN** un import en « Échec » et le plafond du mois atteint
- **WHEN** l'utilisateur touche « Relancer la lecture »
- **THEN** le système refuse avec « Budget IA du mois atteint », aucun appel n'est fait, et l'import reste en « Échec » avec sa raison

#### Scenario: Relance au mois suivant
- **GIVEN** un import en « Échec » avec « Budget IA du mois atteint » en octobre
- **WHEN** l'utilisateur touche « Relancer la lecture » en novembre
- **THEN** l'import passe « En attente » et sa lecture est faite

### Requirement: Relance refusée
Le système MUST refuser une relance, sans rien changer, pour un import « En attente » ou « Lecture en cours » avec « Lecture en cours », pour un import enregistré en round avec « Cette carte est déjà enregistrée », pour un import « Prêt à vérifier » avec « Cet import n’est pas en échec », et sans clé d'API avec « Lecture des photos désactivée : aucune clé d’IA n’est configurée. ». Sans clé d'API, la liste des imports MUST NOT proposer « Relancer la lecture ».

#### Scenario: Import prêt
- **WHEN** une demande de relance arrive pour un import « Prêt à vérifier »
- **THEN** le système refuse avec « Cet import n’est pas en échec » et l'import ne change pas

#### Scenario: Import en lecture
- **WHEN** une demande de relance arrive pour un import « Lecture en cours »
- **THEN** le système refuse avec « Lecture en cours » et l'import ne change pas

#### Scenario: Sans clé d'API
- **GIVEN** aucune clé d'API n'est configurée et un import en « Échec »
- **WHEN** l'utilisateur ouvre `/import`
- **THEN** la ligne de l'import ne propose pas « Relancer la lecture », et une demande de relance est refusée avec « Lecture des photos désactivée : aucune clé d’IA n’est configurée. »

### Requirement: Contenu lu sur la carte
Pour une carte GSPro, la lecture SHALL donner : le nom du parcours, les tees, la date, pour chaque trou le par, l'index et la distance, les totaux OUT, IN et TOT du par et de la distance, et pour chaque ligne de joueur non vide le nom lu, les 18 scores et les totaux OUT, IN et TOT imprimés. Une case que l'IA ne lit pas MUST rester vide, jamais devinée par le système.

#### Scenario: Carte de référence IMG_3064
- **GIVEN** l'IA lit la carte de référence `IMG_3064` comme le brouillon de `tests/fixtures/scorecards/gspro-img3064.draft.json`
- **WHEN** l'utilisateur ouvre l'écran de correction de l'import
- **THEN** l'écran est pré-rempli avec le parcours « BETHPAGE BLACK », les tees « Red », la date « 17 octobre 2026 », 2 lignes de joueur lues « GAB » et « MANU » et les pars 4,4,3,5,4,4,5,3,4,4,4,4,5,3,4,4,3,4

#### Scenario: Case non lue
- **WHEN** l'IA ne lit pas le score de la ligne 1 au trou 9
- **THEN** cette case est vide sur l'écran de correction

### Requirement: Date au format du simulateur
Le système SHALL lire la date de la carte au format mois/jour/année (« DATE: 10/17/2026 » donne le 17 octobre 2026). Si la date est absente ou n'est pas une date du calendrier, l'écran de correction SHALL proposer la date du jour à l'heure de Montréal, modifiable.

#### Scenario: Date américaine
- **WHEN** la carte affiche « DATE: 03/04/2026 »
- **THEN** la date proposée est le 4 mars 2026

#### Scenario: Date impossible
- **GIVEN** il est 23 h 30 le 17 octobre 2026 à Montréal
- **WHEN** la date lue est « 13/45/2026 »
- **THEN** la date proposée est le 17 octobre 2026

### Requirement: Correction manuelle d'un import
L'écran de correction d'un import SHALL être l'éditeur de round, pré-rempli par la lecture, avec la photo de l'import visible à côté de la grille. Chaque valeur lue est modifiable, et les contrôles de cohérence des rounds s'y appliquent comme à une saisie manuelle.

#### Scenario: Photo à côté de la grille
- **WHEN** l'utilisateur ouvre l'écran de correction de l'import de la carte de référence
- **THEN** l'écran montre la photo de la carte et la grille pré-remplie

#### Scenario: Ajout d'une ligne oubliée
- **WHEN** la lecture n'a donné que 2 lignes alors que Sean jouait aussi
- **THEN** l'utilisateur peut ajouter une ligne, l'associer à Sean et saisir ses 18 scores

#### Scenario: Import en échec
- **WHEN** l'utilisateur ouvre l'écran de correction vide d'un import en « Échec »
- **THEN** l'écran montre la photo de l'import, la raison de l'échec, une ligne de joueur et la date du jour, toutes les autres cases vides

### Requirement: Repère de lecture par l'IA
En tête de l'écran de correction d'un import dont la lecture a donné un brouillon, le système SHALL afficher « Carte lue par l’IA, vérifie chaque case » dans la couleur du token `--color-info` (`oklch(0.8 0.12 200)`), que l'écran parte de la lecture ou d'une correction enregistrée. L'écran vide d'un import en « Échec » et la saisie manuelle MUST NOT l'afficher.

#### Scenario: Import lu par l'IA
- **WHEN** l'utilisateur ouvre l'écran de correction de l'import de la carte de référence, « Prêt à vérifier »
- **THEN** l'écran affiche en tête « Carte lue par l’IA, vérifie chaque case », dans la couleur `--color-info`

#### Scenario: Correction reprise
- **GIVEN** une correction enregistrée sur l'import de la carte de référence
- **WHEN** l'utilisateur rouvre son écran de correction
- **THEN** l'écran affiche toujours « Carte lue par l’IA, vérifie chaque case »

#### Scenario: Import en échec
- **WHEN** l'utilisateur ouvre l'écran de correction vide d'un import en « Échec »
- **THEN** « Carte lue par l’IA, vérifie chaque case » n'est pas affiché

#### Scenario: Saisie manuelle
- **WHEN** l'utilisateur ouvre « Saisie manuelle »
- **THEN** « Carte lue par l’IA, vérifie chaque case » n'est pas affiché

### Requirement: Nom lu sur chaque ligne
Sur l'écran de correction d'un import, chaque ligne de joueur lue SHALL afficher le nom lu sur la carte, « lu » au-dessus de « « GAB » », sur la même rangée que « L{n} », la liste du joueur et le bouton de retrait (spec `rounds`, « Lignes de joueur groupées sur téléphone »). Une ligne ajoutée à la main n'affiche pas de nom lu.

#### Scenario: Ligne à 390 px
- **WHEN** l'écran de correction du round de référence est ouvert sur un écran de 390 px
- **THEN** « L1 », la liste « Joueur de la ligne 1 », « lu « GAB » » et le bouton « Retirer la ligne 1 » sont sur la même rangée

#### Scenario: Ligne ajoutée
- **WHEN** l'utilisateur ajoute une ligne sur l'écran de correction
- **THEN** la nouvelle ligne n'affiche aucun « lu « … » »

### Requirement: Contrôle des totaux lus
Quand les totaux d'une ligne viennent de la lecture, l'écran de correction SHALL les afficher dans des cases modifiables et vérifier que la somme des trous 1 à 9 égale OUT, que celle des trous 10 à 18 égale IN, et que OUT + IN égale TOT, pour le par et pour chaque ligne de joueur. Un total lu vide MUST compter comme une case vide. La distance n'est pas contrôlée. Le serveur MUST rejouer ces contrôles avant d'enregistrer.

#### Scenario: Total qui ne correspond pas
- **WHEN** la lecture donne pour Gab les trous 1 à 9 = 5,5,3,5,4,4,4,3,3 avec OUT = 38
- **THEN** la ligne aller de Gab et son OUT sont surlignés avec « Somme aller 36 ≠ OUT 38 »

#### Scenario: Correction d'un score
- **GIVEN** le surlignage « Somme aller 36 ≠ OUT 38 » est affiché
- **WHEN** l'utilisateur remplace le score « 3 » du trou 9 de Gab par « 5 »
- **THEN** le surlignage disparaît

#### Scenario: Total général faux
- **WHEN** la lecture donne pour Gab OUT 38, IN 34 et TOT 73, et des trous qui donnent bien 38 et 34
- **THEN** les cases OUT, IN et TOT de Gab sont surlignées avec « OUT + IN 72 ≠ TOT 73 »

#### Scenario: Distances arrondies
- **WHEN** la lecture donne des distances aller qui font 3138 avec OUT 3139
- **THEN** aucun problème n'est signalé sur la distance

#### Scenario: Ligne ajoutée à la main
- **WHEN** l'utilisateur ajoute une ligne et saisit ses 18 scores
- **THEN** les totaux de cette ligne sont calculés et ne se saisissent pas

#### Scenario: Demande incohérente reçue par le serveur
- **WHEN** une demande d'enregistrement d'un import arrive avec pour Gab une somme aller de 36 et un OUT de 38
- **THEN** le système refuse sans rien écrire et signale « Somme aller 36 ≠ OUT 38 »

### Requirement: Cases vides de la lecture surlignées dès l'ouverture
Sur l'écran de correction d'un import lu, une case obligatoire que la lecture a laissée vide SHALL être surlignée en erreur dès l'ouverture, sans attendre que l'utilisateur la quitte. Sur l'écran vide d'un import en « Échec », les cases suivent la règle de la saisie manuelle neuve.

#### Scenario: Import lu par l'IA
- **WHEN** la lecture n'a pas donné le score du trou 9 de la ligne 1
- **THEN** cette case est surlignée dès l'ouverture de l'écran de correction

#### Scenario: Import en échec
- **WHEN** l'utilisateur ouvre l'écran de correction vide d'un import en « Échec »
- **THEN** aucune case n'est marquée en erreur avant d'être quittée vide

### Requirement: Sauvegarde automatique de la correction d'un import
Sur l'écran de correction d'un import, le système SHALL enregistrer sur le serveur chaque modification sans action de l'utilisateur : au plus tard 2 s après la dernière modification, et aussi quand la page passe en arrière-plan ou se ferme. L'état enregistré couvre le parcours, les tees, la date, toutes les cases, les totaux lus et les lignes de joueur avec leur nom lu et leur joueur associé. La lecture d'origine MUST rester inchangée.

#### Scenario: Joueur choisi et case corrigée, puis rechargement
- **WHEN** sur l'import de la carte de référence où la ligne 1 a été lue « JULIEN », l'utilisateur associe la ligne 1 à Gab, remplace le score 7 de Manu au trou 1 par 6, attend « Enregistré » puis recharge la page
- **THEN** la ligne 1 est associée à Gab et la case de Manu au trou 1 vaut 6

#### Scenario: Date modifiée, puis rechargement
- **WHEN** l'utilisateur remplace la date 2026-10-17 lue sur la carte par 2026-10-13, attend « Enregistré » puis recharge la page
- **THEN** la date affichée est « 13 octobre 2026 »

#### Scenario: Page fermée juste après une modification
- **WHEN** l'utilisateur remplace le score de Gab au trou 9 par 4 puis ferme l'onglet moins d'une seconde après
- **THEN** à la réouverture de l'import, la case de Gab au trou 9 vaut 4

#### Scenario: Lecture d'origine conservée
- **WHEN** l'utilisateur a corrigé des cases d'un import et que la correction est enregistrée
- **THEN** la lecture de l'import garde les valeurs lues, et seule la correction enregistrée porte les valeurs modifiées

### Requirement: Reprise de la correction enregistrée
À l'ouverture de l'écran de correction d'un import, le système SHALL afficher la dernière correction enregistrée pour cet import, quel que soit l'appareil qui l'a faite. Sans correction enregistrée, ou si elle est illisible, l'écran part de la lecture ; pour un import en « Échec », de l'écran vide. Un joueur associé qui n'existe plus MUST laisser sa ligne sans joueur.

#### Scenario: Autre appareil
- **WHEN** l'utilisateur associe la ligne 2 à Sean sur son téléphone, voit « Enregistré », puis ouvre le même import sur son ordinateur
- **THEN** la ligne 2 est associée à Sean sur l'ordinateur

#### Scenario: Import en échec corrigé à la main
- **WHEN** sur l'écran de correction vide d'un import en « Échec », l'utilisateur saisit le parcours « BETHPAGE BLACK » et la date 2026-10-13, attend « Enregistré » puis recharge la page
- **THEN** le parcours vaut « BETHPAGE BLACK » et la date « 13 octobre 2026 », au lieu d'un écran vide daté du jour

#### Scenario: Correction enregistrée illisible
- **WHEN** la correction enregistrée d'un import ne respecte pas le format attendu
- **THEN** l'écran s'ouvre pré-rempli par la lecture, sans erreur

#### Scenario: Deux modifications concurrentes
- **WHEN** deux membres du groupe corrigent le même import en même temps
- **THEN** la dernière correction reçue par le serveur est celle qu'affiche la prochaine ouverture

### Requirement: Indicateur d'enregistrement
L'écran de correction d'un import SHALL afficher l'état de la sauvegarde automatique : « Enregistrement… » pendant l'envoi, « Enregistré » une fois la correction acceptée, « Modifications non enregistrées » après un échec. Cet état MUST être annoncé aux lecteurs d'écran sans interrompre la saisie. Un échec MUST NOT bloquer la correction ni l'enregistrement du round, et le système SHALL réessayer.

#### Scenario: Enregistrement réussi
- **WHEN** l'utilisateur remplace un score et que le serveur accepte la correction
- **THEN** l'indicateur passe de « Enregistrement… » à « Enregistré »

#### Scenario: Serveur injoignable
- **WHEN** l'utilisateur remplace un score alors que le serveur ne répond pas
- **THEN** l'indicateur affiche « Modifications non enregistrées », les cases restent modifiables, et la correction est envoyée à nouveau quand le serveur répond

#### Scenario: Écran ouvert sans modification
- **WHEN** l'utilisateur ouvre l'écran de correction d'un import sans rien modifier
- **THEN** aucune sauvegarde n'est envoyée et l'indicateur n'affiche rien

### Requirement: Correction refusée hors vérification
Le système SHALL accepter une correction enregistrée seulement pour un import « Prêt à vérifier » ou en « Échec » qui n'a pas de round. Pour un import inconnu, il SHALL répondre « Import introuvable ». Pour un import en attente, en lecture ou déjà enregistré en round, il MUST refuser sans rien modifier ; l'écran SHALL afficher « Cette carte est déjà enregistrée » quand un round existe, et arrêter la sauvegarde.

#### Scenario: Round déjà enregistré par un autre membre
- **WHEN** Gab enregistre le round d'un import pendant que Manu a encore l'écran de correction de cet import ouvert, puis que Manu modifie une case
- **THEN** la correction de Manu est refusée, son écran affiche « Cette carte est déjà enregistrée », et le round enregistré par Gab ne change pas

#### Scenario: Import en lecture
- **WHEN** une correction est envoyée pour un import « En attente » ou « Lecture en cours »
- **THEN** le système la refuse et l'import ne change pas

#### Scenario: Import inconnu
- **WHEN** une correction est envoyée pour un identifiant qui ne désigne aucun import
- **THEN** le système répond 404 avec « Import introuvable »

#### Scenario: Import supprimé pendant l'envoi
- **GIVEN** l'écran de correction d'un import « Prêt à vérifier » ouvert dans l'onglet A
- **WHEN** l'onglet B supprime l'import après que le serveur a reçu la correction de A, mais avant qu'il l'écrive
- **THEN** le système répond 404 avec « Import introuvable », jamais « Lecture en cours », et l'onglet A affiche « Modifications non enregistrées » et arrête la sauvegarde

### Requirement: Enregistrement d'un import
Depuis l'écran de correction, l'utilisateur SHALL enregistrer le round avec les mêmes contrôles de cohérence et la même détection de doublon qu'une saisie manuelle. Le round enregistré MUST garder la photo de l'import, et l'import MUST être relié à ce round. Après l'enregistrement, la liste des rounds s'ouvre avec « Round enregistré. ». L'enregistrement d'un import qui a déjà un round MUST être refusé avec « Cette carte est déjà enregistrée », sans rien écrire.

#### Scenario: Carte de référence enregistrée
- **WHEN** l'utilisateur associe les lignes à Gab et Manu sur l'import de la carte de référence et enregistre
- **THEN** la liste des rounds s'ouvre avec « Round enregistré. », le round montre Gab 72 et Manu 88 avec sa photo, et l'import propose « Voir le round »

#### Scenario: Même photo importée deux fois
- **GIVEN** le round de la carte de référence est enregistré
- **WHEN** l'utilisateur importe une deuxième fois la carte `IMG_3064`, vérifie et enregistre
- **THEN** le système affiche « Ce round semble déjà enregistré » avec un lien vers le round existant, et n'enregistre rien

#### Scenario: Import enregistré depuis deux onglets
- **GIVEN** l'écran de correction d'un import est ouvert dans deux onglets, et le round est enregistré depuis le premier
- **WHEN** l'utilisateur enregistre le même import depuis le second onglet
- **THEN** le système refuse avec « Cette carte est déjà enregistrée », sans « Ce round semble déjà enregistré », aucun second round n'est créé, aucun alias n'est appris, et l'import reste relié au premier round

#### Scenario: Import ouvert par l'adresse après l'enregistrement
- **GIVEN** le round d'un import est enregistré
- **WHEN** l'utilisateur ouvre l'adresse de l'écran de correction de cet import
- **THEN** la page du round s'ouvre

### Requirement: Suppression d'un import
Le système SHALL permettre de supprimer, après une confirmation, un import sans round « En attente », « Prêt à vérifier » ou « Échec ». La suppression MUST retirer l'import de la liste, effacer sa photo du serveur et empêcher sa lecture. Un import « Lecture en cours » ou enregistré en round MUST NOT être supprimé.

#### Scenario: Import en échec supprimé
- **WHEN** l'utilisateur supprime un import en « Échec » et confirme
- **THEN** l'import disparaît de la liste des imports, et l'adresse de sa photo répond 404 avec « Photo introuvable »

#### Scenario: Import en attente supprimé
- **WHEN** l'utilisateur supprime un import « En attente » et confirme
- **THEN** l'import disparaît de la liste, sa photo n'est jamais envoyée à l'IA et aucun coût n'est compté

#### Scenario: Suppression annulée
- **WHEN** l'utilisateur demande la suppression d'un import puis annule
- **THEN** l'import reste dans la liste avec son état, sa photo et sa correction

#### Scenario: Import en lecture
- **WHEN** une demande de suppression arrive pour un import « Lecture en cours »
- **THEN** le système refuse avec « Lecture en cours » et l'import ne change pas

#### Scenario: Import déjà enregistré en round
- **WHEN** une demande de suppression arrive pour un import enregistré en round
- **THEN** le système refuse avec « Cette carte est déjà enregistrée », et l'import, le round et la photo ne changent pas

### Requirement: Import retiré avec son round
La suppression d'un round enregistré depuis un import SHALL retirer aussi cet import de la liste des imports. La suppression d'un round saisi à la main MUST laisser la liste des imports inchangée.

#### Scenario: Round importé supprimé
- **WHEN** l'utilisateur supprime le round enregistré depuis l'import de la carte de référence et confirme
- **THEN** l'import n'apparaît plus dans la liste des imports (il ne revient pas « Prêt à vérifier »), et la photo n'est plus servie

#### Scenario: Round saisi à la main supprimé
- **WHEN** l'utilisateur supprime un round saisi à la main
- **THEN** la liste des imports ne change pas

### Requirement: Import introuvable
Une adresse d'import dont l'identifiant n'est pas un UUID ou ne désigne aucun import SHALL répondre 404, pour l'écran de correction, la photo, la correction enregistrée, l'enregistrement, la relance de la lecture et la suppression.

#### Scenario: Ancienne adresse numérique
- **WHEN** l'utilisateur ouvre `/imports/12`
- **THEN** le système répond 404

#### Scenario: Écriture sur un identifiant qui n'est pas un UUID
- **GIVEN** une session ouverte
- **WHEN** une demande de suppression, d'enregistrement du round ou de relance de la lecture vise l'import « 12 »
- **THEN** le système répond 404, et aucun import ne change

#### Scenario: Correction sur un identifiant qui n'est pas un UUID
- **GIVEN** une session ouverte
- **WHEN** une correction est envoyée pour l'import « 12 »
- **THEN** le système répond 404 avec « Import introuvable »

#### Scenario: Écriture sans session
- **GIVEN** aucune session ouverte
- **WHEN** un client qui demande du JSON envoie `DELETE /imports/12`
- **THEN** le système répond 401 avec `{ "error": "Session requise" }`

### Requirement: Mise en page de l'écran Importer
À 390 px, l'écran Importer SHALL suivre le design : titre « Importer » et lien « Saisie manuelle » à sa droite, texte « Photo de l'écran de fin de round, prise au téléphone. », « NOUVELLE CARTE », le groupe de tuiles (spec ci-dessus, « Une action principale à l'import »), puis « IMPORTS » avec leur nombre et la liste.

#### Scenario: Aucun import
- **WHEN** la liste des imports est vide
- **THEN** l'écran affiche « IMPORTS », « 0 » et « Aucun import en attente. »

### Requirement: Ligne d'un import
Chaque import SHALL s'afficher sur une ligne : vignette de sa photo de 56 × 42 px aux coins de 6 px, en titre l'instant d'envoi à l'heure de Montréal en Geist 600, 15 px (décision Q5), et pastille d'état à droite ; dessous, ses actions en boutons de 44 px. Un import en lecture n'a aucune action. Aucun bouton « Recadrer » n'existe.

#### Scenario: Import prêt
- **GIVEN** un import prêt à vérifier, envoyé le 23 octobre 2026 à 16 h 58 à Montréal
- **WHEN** l'utilisateur ouvre `/import`
- **THEN** sa ligne montre « 23 oct. 2026 · 16:58 », la pastille ambre « À VÉRIFIER », le bouton plein « Vérifier » sur la largeur restante et un bouton carré de 44 px à contour, icône de corbeille rouge, nommé « Supprimer »

#### Scenario: Import en lecture
- **WHEN** un import est en lecture
- **THEN** sa ligne montre la pastille « LECTURE… », texte `oklch(0.8 0.12 200)` sur fond `oklch(0.8 0.12 200 / 0.15)`, et aucun bouton

#### Scenario: Import en échec
- **WHEN** un import est en « Échec » faute de budget
- **THEN** sa ligne montre la pastille rouge « ÉCHEC », la raison « Budget IA du mois atteint » en Geist 400, 13 px, gris, et les boutons « Ouvrir l'écran de correction vide » (plein), « Relancer la lecture » (contour) et « Supprimer » (corbeille)

#### Scenario: Import enregistré
- **WHEN** la liste contient un import dont le round est enregistré
- **THEN** sa ligne montre la pastille neutre « ENREGISTRÉ », texte `oklch(0.68 0.01 260)`, jamais « À VÉRIFIER » ni « Prêt à vérifier », et le bouton plein « Voir le round » vers la page du round

### Requirement: Mise en page de l'écran de vérification
L'écran de vérification d'un import SHALL suivre la mise en page de l'éditeur (spec `rounds`), avec le titre « Vérifier la carte », le lien de retour « Importer », la photo 18 px sous le titre (proportions 16/10, coins de 12 px), le repère « Carte lue par l’IA, vérifie chaque case » en `oklch(0.8 0.12 200)` et l'indicateur de sauvegarde en Geist Mono 500, 11 px, gris. Le nom lu s'affiche « lu » au-dessus de « « GAB » », Geist Mono 500, 11 px, dans 64 px.

#### Scenario: Écran de la carte de référence
- **WHEN** l'utilisateur touche « Vérifier » sur l'import de la carte de référence
- **THEN** l'écran montre « Importer » en lien de retour, « Vérifier la carte », la photo, le repère IA, et sur la rangée de la ligne 1 « L1 », la liste du joueur, « lu « GAB » » et le bouton de retrait

#### Scenario: Pas de recadrage
- **WHEN** l'écran de vérification s'affiche
- **THEN** il ne propose ni « Recadrer » ni « Recadrer la photo »

### Requirement: Photo gardée hors ligne
Sans réseau, une photo choisie ou prise SHALL être gardée sur l'appareil et l'écran MUST afficher « Photo gardée sur le téléphone. Elle partira au retour du réseau. ». La photo gardée MUST survivre à la fermeture de l'application et au redémarrage du téléphone.

#### Scenario: Photo prise en mode avion
- **GIVEN** l'appareil est en mode avion sur l'écran Importer
- **WHEN** l'utilisateur prend la photo de la carte de référence
- **THEN** l'écran affiche « Photo gardée sur le téléphone. Elle partira au retour du réseau. » et aucun import n'est créé sur le serveur

#### Scenario: Application fermée
- **GIVEN** une photo est gardée hors ligne
- **WHEN** l'utilisateur ferme l'application, redémarre le téléphone et rouvre l'écran Importer
- **THEN** la photo est toujours listée « En attente d'envoi »

### Requirement: Liste des photos en attente d'envoi
Tant qu'au moins une photo est gardée sans être envoyée, l'écran d'import SHALL afficher, au-dessus de « IMPORTS », la section « EN ATTENTE D'ENVOI » avec leur nombre et, pour chaque photo, sa miniature, l'heure de la prise dans le fuseau d'affichage et l'action « Retirer ». « Retirer » MUST effacer la photo de l'appareil sans rien envoyer. Sans photo en attente, la section MUST NOT s'afficher.

#### Scenario: Deux photos hors ligne
- **GIVEN** deux photos ont été prises hors ligne à 21:04 puis 21:06
- **WHEN** l'utilisateur ouvre l'écran Importer
- **THEN** la section « EN ATTENTE D'ENVOI » affiche 2 et les deux photos, la plus ancienne en premier, chacune avec « Retirer »

#### Scenario: Photo retirée
- **GIVEN** une photo est en attente d'envoi
- **WHEN** l'utilisateur touche « Retirer » sur cette photo
- **THEN** la photo disparaît de la liste et, au retour du réseau, aucun import n'est créé pour elle

### Requirement: Envoi au retour du réseau
Quand l'application est ouverte et que le réseau revient, ou à l'ouverture de l'application avec du réseau, les photos en attente SHALL partir seules, une à la fois, de la plus ancienne à la plus récente. Une photo envoyée MUST apparaître « En attente » dans la liste des imports et, sauf effacement raté sur l'appareil, quitter la liste « En attente d'envoi ». Après le dernier envoi, l'écran SHALL afficher « N photos envoyées. » (« 1 photo envoyée. » pour une seule).

#### Scenario: Retour du réseau
- **GIVEN** deux photos sont en attente d'envoi et l'écran Importer est ouvert
- **WHEN** l'appareil retrouve le réseau
- **THEN** les deux imports apparaissent « En attente », dans l'ordre de la prise, la section « EN ATTENTE D'ENVOI » disparaît et l'écran affiche « 2 photos envoyées. »

#### Scenario: Application rouverte avec du réseau
- **GIVEN** une photo a été gardée hors ligne puis l'application fermée
- **WHEN** l'utilisateur rouvre l'application sur l'accueil avec du réseau
- **THEN** la photo part sans autre geste et l'import apparaît « En attente » dans la liste des imports

### Requirement: Envoi interrompu
Un envoi interrompu par la perte du réseau, une erreur du serveur ou une réponse qui n'arrive pas SHALL garder la photo en attente d'envoi, et arrêter l'envoi des suivantes jusqu'au prochain retour du réseau ou à la prochaine ouverture de l'application.

#### Scenario: Serveur en erreur
- **GIVEN** une photo est en attente d'envoi
- **WHEN** le serveur répond par une erreur 500 à son envoi
- **THEN** la photo reste « En attente d'envoi » et repart au prochain retour du réseau ou à la prochaine ouverture

#### Scenario: Réseau perdu pendant l'envoi
- **GIVEN** deux photos sont en attente d'envoi
- **WHEN** le réseau tombe pendant l'envoi de la première
- **THEN** les deux photos restent « En attente d'envoi »

### Requirement: Envoi sans doublon
Chaque photo gardée SHALL porter une clé unique tirée sur l'appareil, envoyée avec la photo. Le serveur MUST NOT créer un second import, écrire une seconde photo ni lancer une seconde lecture pour une clé déjà reçue : il répond comme au premier envoi.

#### Scenario: Réponse perdue
- **GIVEN** le serveur a créé l'import d'une photo mais sa réponse n'est pas arrivée sur le téléphone
- **WHEN** le téléphone renvoie la même photo avec la même clé
- **THEN** la liste des imports ne contient qu'un import pour cette photo, et une seule lecture est mise en file

#### Scenario: Deux photos différentes
- **WHEN** deux photos gardées partent avec deux clés différentes
- **THEN** deux imports sont créés

### Requirement: Reprise de l'envoi après la saisie du code
Quand le serveur refuse l'envoi d'une photo faute de session (session expirée, code changé, déconnexion), la photo SHALL rester en attente d'envoi et l'application MUST afficher `/login`. Après une saisie du code réussie, les photos en attente SHALL partir comme au retour du réseau.

#### Scenario: Code changé avant l'envoi
- **GIVEN** une photo a été gardée hors ligne et le code configuré a changé depuis
- **WHEN** le réseau revient
- **THEN** l'application affiche `/login`, la photo n'est pas perdue, et après la saisie du nouveau code l'import apparaît « En attente »

#### Scenario: Déconnexion avec une photo en attente
- **GIVEN** une photo est en attente d'envoi
- **WHEN** l'utilisateur se déconnecte puis saisit à nouveau le code en ligne
- **THEN** la photo part et son import apparaît « En attente »

### Requirement: Photo refusée à l'envoi
Quand le serveur refuse une photo gardée pour elle-même (photo illisible, trop lourde, lecture des photos désactivée), la photo SHALL quitter la liste « En attente d'envoi » et l'écran MUST afficher le refus du serveur avec le lien « Saisie manuelle ». Si l'appareil ne réussit pas à l'effacer, le refus MUST s'afficher quand même, et la photo reste en attente jusqu'au prochain envoi. Les photos suivantes MUST continuer de partir.

#### Scenario: Lecture désactivée entre-temps
- **GIVEN** deux photos sont en attente et la clé d'IA a été retirée du serveur
- **WHEN** le réseau revient
- **THEN** l'écran affiche le refus « Lecture des photos désactivée : aucune clé d’IA n’est configurée. » avec « Saisie manuelle », et aucune photo ne reste en attente

#### Scenario: Photo refusée que le téléphone n'efface pas
- **GIVEN** deux photos sont en attente, et le téléphone n'arrive pas à effacer la première
- **WHEN** le réseau revient, que le serveur refuse la première avec « La photo dépasse 20 Mo » et reçoit la seconde
- **THEN** l'écran affiche « La photo dépasse 20 Mo » avec « Saisie manuelle » et « 1 photo envoyée. », et seule la première reste « En attente d'envoi »

### Requirement: Miniature d'une photo introuvable
Quand la photo d'un import ou d'une photo en attente d'envoi ne se charge pas, sa ligne SHALL garder un cadre vide de la même taille, sans l'icône d'image brisée du navigateur. L'état et les actions de la ligne ne changent pas.

#### Scenario: Photo absente du serveur
- **GIVEN** un import « À VÉRIFIER » dont la photo renvoie une erreur 404
- **WHEN** l'utilisateur ouvre la page Importer
- **THEN** la ligne montre un cadre vide de 56 × 42 px, la date, « À VÉRIFIER » et « Vérifier »

#### Scenario: Photo présente
- **WHEN** l'utilisateur ouvre la page Importer avec un import dont la photo existe
- **THEN** la miniature s'affiche dans le même cadre

### Requirement: Une relance ou une suppression à la fois
Dans la liste des imports, pendant une relance ou une suppression, « Relancer la lecture » et « Supprimer » MUST être désactivés sur tous les imports, ainsi que les autres actions de l'import concerné. Sur les autres imports, « Vérifier », « Ouvrir l'écran de correction vide » et « Voir le round » SHALL rester actifs, comme l'envoi de photos. Cette attente finit à la réponse, ou quand l'envoi échoue.

#### Scenario: Deux imports en échec
- **GIVEN** deux imports en « Échec » et un import enregistré
- **WHEN** l'utilisateur touche « Relancer la lecture » sur le premier et que la réponse n'est pas arrivée
- **THEN** « Relancer la lecture » et « Supprimer » sont désactivés sur les deux imports en « Échec », « Ouvrir l'écran de correction vide » reste actif sur le second, et « Voir le round » sur l'import enregistré

#### Scenario: Feuille refermée pendant la suppression
- **GIVEN** la suppression d'un import « Prêt à vérifier » confirmée, sans réponse
- **WHEN** l'utilisateur referme la feuille en touchant le voile
- **THEN** « Vérifier » de cet import est désactivé, ainsi que « Relancer la lecture » et « Supprimer » de tous les imports

#### Scenario: Photo choisie pendant une relance
- **GIVEN** une relance sans réponse, avec du réseau
- **WHEN** l'utilisateur veut envoyer la carte suivante
- **THEN** les tuiles d'envoi sont actives, et la photo choisie part sans interrompre la relance

#### Scenario: Suppression sans réponse du serveur
- **GIVEN** la suppression d'un import confirmée, sans réponse
- **WHEN** le réseau tombe et que l'envoi échoue
- **THEN** la feuille reste ouverte avec « Supprimer » et « Annuler » actifs, et les actions de tous les imports redeviennent actives

#### Scenario: Suppression refusée
- **GIVEN** la suppression confirmée d'un import dont la lecture vient de commencer
- **WHEN** le serveur refuse avec « Lecture en cours »
- **THEN** la feuille se referme, le message s'affiche, et les actions des autres imports redeviennent actives

### Requirement: Correction renvoyée après un jeton périmé
Quand le serveur refuse une correction parce que le jeton de sécurité de la page est périmé (419), le système SHALL renouveler le jeton et renvoyer la correction une fois, sans rien demander, même si l'utilisateur vient de passer à une autre page de l'application. Le renvoi MUST porter la dernière modification faite, et l'indicateur MUST rester sur « Enregistrement… » jusqu'à sa réponse. Un refus faute de session (401) MUST NOT être renvoyé.

#### Scenario: Jeton renouvelé
- **GIVEN** l'écran de correction de la carte de référence, dont le jeton est périmé
- **WHEN** l'utilisateur remplace le score 7 de Manu au trou 1 par 6
- **THEN** l'indicateur passe de « Enregistrement… » à « Enregistré » sans montrer d'échec, et après rechargement la case vaut 6

#### Scenario: Modifications suivantes
- **GIVEN** une correction vient d'être enregistrée après le renouvellement du jeton
- **WHEN** l'utilisateur remplace le score de Manu au trou 1 par 5
- **THEN** cette modification est enregistrée à son tour

#### Scenario: Écran quitté juste après la modification
- **GIVEN** l'écran de correction dont le jeton est périmé
- **WHEN** l'utilisateur remplace le score de Manu au trou 1 par 6, puis revient à la liste des imports moins d'une seconde après
- **THEN** la correction est renvoyée avec le jeton renouvelé, sans message, et la case vaut 6 à la réouverture de l'import après cet envoi

#### Scenario: Modification pendant le renouvellement
- **GIVEN** la correction qui porte 6 pour Manu au trou 1 a reçu un 419, et le jeton se renouvelle
- **WHEN** l'utilisateur remplace ce 6 par 5, qu'il reste sur l'écran ou le quitte aussitôt
- **THEN** la correction enregistrée porte 5, et aucun envoi plus tardif ne remet 6

#### Scenario: Round enregistré entre-temps
- **GIVEN** la correction de Manu a reçu un 419, et Gab enregistre le round de cet import avant le renvoi
- **WHEN** le renvoi arrive au serveur
- **THEN** l'écran de Manu affiche « Cette carte est déjà enregistrée », la sauvegarde s'arrête et le round ne change pas

#### Scenario: Session fermée
- **GIVEN** la session du navigateur est fermée et l'écran de correction encore ouvert
- **WHEN** l'utilisateur modifie une case et que le serveur répond 401
- **THEN** l'indicateur affiche « Modifications non enregistrées », le jeton n'est pas renouvelé et rien n'est renvoyé

### Requirement: Jeton encore périmé au second envoi
Si le renvoi d'une correction reçoit lui aussi un 419, l'indicateur SHALL afficher « Modifications non enregistrées » et, tant que l'écran reste ouvert, le système SHALL réessayer 5 s plus tard, comme après une panne du serveur. Le système MUST faire de même si le jeton ne peut pas être renouvelé faute de réponse. Une fois l'écran quitté, rien ne MUST être réessayé.

#### Scenario: Second 419, écran ouvert
- **GIVEN** la correction qui porte 6 pour Manu au trou 1 a reçu un 419
- **WHEN** le renvoi reçoit aussi un 419
- **THEN** l'indicateur affiche « Modifications non enregistrées », les cases restent modifiables, et la correction repart 5 s plus tard ; acceptée, elle fait afficher « Enregistré »

#### Scenario: Second 419, écran quitté
- **GIVEN** l'utilisateur a quitté l'écran juste après sa modification, et la correction a reçu un 419
- **WHEN** le renvoi reçoit aussi un 419
- **THEN** aucun autre envoi ne part

#### Scenario: Réseau perdu pendant le renouvellement
- **GIVEN** la correction a reçu un 419, écran ouvert
- **WHEN** le réseau tombe avant que le jeton soit renouvelé
- **THEN** l'indicateur affiche « Modifications non enregistrées », et la correction repart 5 s plus tard

### Requirement: Photo reçue mais pas effacée du téléphone
Quand le serveur a reçu une photo et que l'appareil ne réussit pas à effacer sa copie, l'écran SHALL se comporter comme après un envoi réussi : même message, liste des imports rechargée, tuiles d'envoi actives. La photo MUST rester « En attente d'envoi » jusqu'au prochain envoi, qui l'efface sans créer de second import. Les photos suivantes MUST continuer de partir, et aucune photo ne part deux fois dans le même envoi.

#### Scenario: Photo choisie sur l'écran Importer
- **GIVEN** l'écran Importer ouvert avec du réseau, et un téléphone qui n'arrive pas à effacer une photo gardée
- **WHEN** l'utilisateur choisit la photo de la carte de référence et que le serveur la reçoit
- **THEN** l'écran affiche « Lecture en file d'attente. Tu peux envoyer la photo suivante. », l'import apparaît « En attente » dans la liste des imports, la photo reste dans « EN ATTENTE D'ENVOI » avec « Retirer » actif, et « Photo gardée sur le téléphone. Elle partira au retour du réseau. » ne s'affiche pas

#### Scenario: Envoi suivant
- **GIVEN** une photo reçue par le serveur est restée « En attente d'envoi », et le téléphone peut de nouveau effacer
- **WHEN** l'utilisateur quitte l'application puis y revient avec du réseau
- **THEN** la photo quitte « EN ATTENTE D'ENVOI », l'écran affiche « 1 photo envoyée. », et la liste des imports ne contient qu'un import pour cette photo

#### Scenario: Deux photos en attente
- **GIVEN** deux photos sont en attente d'envoi, et le téléphone n'arrive pas à effacer la première
- **WHEN** le réseau revient et que le serveur reçoit les deux
- **THEN** chaque photo est envoyée une fois, l'écran affiche « 2 photos envoyées. », et seule la première reste « En attente d'envoi »

#### Scenario: Photo choisie pendant un autre envoi
- **GIVEN** la photo de 21:04 est en cours d'envoi, sans réponse du serveur, et le téléphone n'arrive à effacer aucune photo gardée
- **WHEN** l'utilisateur choisit la photo de 21:06, que le serveur reçoit les deux, puis que le renvoi de celle de 21:04 échoue par une erreur 500
- **THEN** l'écran affiche « 2 photos envoyées. », les deux photos restent « En attente d'envoi », et « Photo gardée sur le téléphone. Elle partira au retour du réseau. » ne s'affiche pas

### Requirement: Photos en attente illisibles
Quand l'appareil ne réussit pas à lire les photos gardées pour l'écran Importer, l'écran SHALL afficher le message éphémère d'erreur « Photos en attente illisibles sur ce téléphone. Recharge la page. », une seule fois par ouverture de l'écran. Le reste de l'écran MUST fonctionner normalement, et les photos déjà affichées MUST rester à l'écran. Un envoi arrêté par une lecture ratée garde ses photos, comme un envoi interrompu.

#### Scenario: Ouverture de l'écran
- **GIVEN** un téléphone qui n'arrive pas à lire ses photos gardées
- **WHEN** l'utilisateur ouvre l'écran Importer
- **THEN** « Photos en attente illisibles sur ce téléphone. Recharge la page. » s'affiche, la section « EN ATTENTE D'ENVOI » est absente, et les tuiles d'envoi et la liste des imports restent utilisables

#### Scenario: Photos déjà affichées
- **GIVEN** la section « EN ATTENTE D'ENVOI » affiche les photos de 21:04 et 21:06
- **WHEN** la file change et que sa nouvelle lecture échoue
- **THEN** le message s'affiche, et les photos de 21:04 et 21:06 restent à l'écran

#### Scenario: Deux lectures ratées
- **GIVEN** le message s'est affiché puis a disparu, sans que l'utilisateur quitte l'écran
- **WHEN** une nouvelle lecture des photos échoue
- **THEN** le message ne s'affiche pas une seconde fois

#### Scenario: Photo choisie pendant que la lecture échoue
- **GIVEN** un téléphone qui garde une nouvelle photo mais n'arrive pas à relire ses photos gardées
- **WHEN** l'utilisateur choisit une photo avec du réseau
- **THEN** l'écran affiche « Photo gardée sur le téléphone. Elle partira au retour du réseau. », les tuiles d'envoi redeviennent actives, et aucun import n'est créé avant le prochain envoi

### Requirement: Photo non retirée
Quand l'appareil ne réussit pas à effacer une photo que l'utilisateur retire, l'écran SHALL afficher le message éphémère d'erreur « Photo non retirée. Réessaie. ». La photo MUST rester dans « EN ATTENTE D'ENVOI », avec « Retirer » toujours actif.

#### Scenario: Retrait raté puis réussi
- **GIVEN** la photo de 21:04 est en attente d'envoi, et le téléphone n'arrive pas à l'effacer
- **WHEN** l'utilisateur touche « Retirer », puis touche « Retirer » une seconde fois quand le téléphone peut de nouveau effacer
- **THEN** le premier toucher affiche « Photo non retirée. Réessaie. » et laisse la photo de 21:04 avec « Retirer » actif, et le second la fait disparaître de la liste

### Requirement: Onglet fermé pendant un envoi
Quand l'onglet qui envoie une photo se ferme avant la fin de l'envoi, les autres onglets MUST NOT continuer d'afficher cet envoi. La photo SHALL y rester « En attente d'envoi », avec « Retirer » actif, tant qu'aucun onglet ne l'envoie. Tant que le premier onglet envoie, « Retirer » MUST rester désactivé sur cette photo dans tous les onglets, y compris un onglet ouvert après le début de l'envoi, et même si un autre onglet garde ou retire une photo entre-temps.

#### Scenario: Onglet fermé, puis envoi impossible
- **GIVEN** un premier onglet envoie la photo de 21:04, et un second affiche l'écran Importer avec « Envoi d'1 photo… » et « Retirer » désactivé
- **WHEN** le premier onglet est fermé pendant l'envoi, et que le second n'arrive pas à envoyer la photo parce que le serveur répond par une erreur 500
- **THEN** le second onglet n'affiche plus « Envoi d'1 photo… », et la photo de 21:04 reste dans la liste avec « Retirer » actif, sans rechargement

#### Scenario: Écran ouvert pendant l'envoi
- **GIVEN** un premier onglet envoie la photo de 21:04, sans réponse du serveur
- **WHEN** l'utilisateur ouvre l'écran Importer dans un second onglet
- **THEN** le second onglet affiche « Envoi d'1 photo… », et « Retirer » y est désactivé sur la photo de 21:04

#### Scenario: Photo gardée par un autre onglet pendant l'envoi
- **GIVEN** un premier onglet envoie la photo de 21:04, sans réponse du serveur, et un second affiche l'écran Importer
- **WHEN** un troisième onglet garde la photo de 21:09
- **THEN** le second onglet affiche les deux photos, avec « Retirer » désactivé sur celle de 21:04 et actif sur celle de 21:09

### Requirement: Photo impossible à préparer
Quand le navigateur décode une photo mais ne réussit pas à la dessiner pour la préparer, l'écran MUST afficher « Format de photo non lisible, exporte-la en JPEG » avec le lien « Saisie manuelle ». Une image vide MUST NOT être gardée sur l'appareil ni envoyée.

#### Scenario: Mémoire d'image épuisée
- **GIVEN** un navigateur qui refuse de dessiner une image de plus
- **WHEN** l'utilisateur choisit la photo de la carte de référence
- **THEN** l'écran affiche « Format de photo non lisible, exporte-la en JPEG » et « Saisie manuelle », aucune photo n'est gardée sur l'appareil et aucun import n'est créé

### Requirement: Correction renvoyée une seule fois
Après un envoi raté, la dernière correction SHALL être renvoyée. Quand la page passe en arrière-plan ou se ferme pendant ce renvoi, l'envoi MUST se poursuivre, et le système MUST NOT envoyer une seconde fois la même correction. Une modification faite depuis le renvoi MUST toujours partir tout de suite.

#### Scenario: Arrière-plan pendant le renvoi
- **GIVEN** sur l'import de la carte de référence, l'utilisateur a remplacé le score 7 de Manu au trou 1 par 6, puis par 5 pendant l'envoi du 6, et l'envoi du 6 a échoué
- **WHEN** la correction qui porte 5 repart 5 s plus tard et que l'utilisateur met l'application en arrière-plan avant la réponse
- **THEN** le serveur reçoit une seule correction qui porte 5

#### Scenario: Page fermée pendant le renvoi
- **GIVEN** la correction qui porte 5 vient de repartir après un échec, sans réponse
- **WHEN** l'utilisateur ferme l'onglet
- **THEN** le serveur reçoit une seule correction qui porte 5, et la case de Manu au trou 1 vaut 5 à la réouverture de l'import

#### Scenario: Modification pendant le renvoi
- **GIVEN** la correction qui porte 5 vient de repartir après un échec, sans réponse
- **WHEN** l'utilisateur remplace 5 par 4 puis met l'application en arrière-plan moins d'une seconde après
- **THEN** une correction qui porte 4 part tout de suite
