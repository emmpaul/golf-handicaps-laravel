# rounds Specification

## Purpose
Garder l'historique des rounds joués, permettre de les saisir à la main, de les consulter, de les corriger et de les supprimer, avec les mêmes contrôles de cohérence partout.

## Requirements

### Requirement: Contenu d'un round
Un round enregistré SHALL contenir : le parcours, les tees, la date, et pour chacun des 18 trous le par, l'index et la distance (facultative). Il contient aussi, pour 1 à 4 joueurs distincts dans l'ordre de la carte, les 18 scores bruts. Le round garde ses propres pars et index, même si un autre round sur le même parcours a des valeurs différentes.

#### Scenario: Round de référence
- **GIVEN** la carte `IMG_3064` saisie avec Gab et Manu
- **WHEN** l'utilisateur ouvre le round
- **THEN** le round affiche BETHPAGE BLACK, tees Red, 17 octobre 2026, par 71, Gab 72 brut et Manu 88 brut

#### Scenario: Valeurs propres au round
- **GIVEN** deux rounds sur « Bethpage Black / Red », le second avec un par 5 au trou 1
- **WHEN** l'utilisateur ouvre le premier round
- **THEN** le trou 1 du premier round garde son par 4

### Requirement: Parcours connus
Le système SHALL identifier un parcours par son nom et ses tees, sans tenir compte de la casse ni des espaces autour. Les pars, index et distances de référence d'un parcours sont ceux du round le plus récent, par date de jeu puis par date d'enregistrement, joué sur ce parcours et ces tees.

#### Scenario: Même parcours, autres tees
- **GIVEN** des rounds sur « Bethpage Black / Red » et « Bethpage Black / Blue »
- **WHEN** l'utilisateur ouvre la saisie manuelle
- **THEN** la liste des parcours connus contient ces deux entrées séparées

#### Scenario: Casse différente
- **GIVEN** des rounds sur « BETHPAGE BLACK / Red » et « Bethpage Black / red »
- **WHEN** l'utilisateur ouvre la saisie manuelle
- **THEN** la liste des parcours connus contient une seule entrée pour ce parcours et ces tees

### Requirement: Liste des rounds
La page Rounds SHALL lister les rounds du plus récent au plus ancien par date de jeu, puis par date d'enregistrement. Chaque ligne montre le jour et le mois abrégé, le parcours et ses tees joints par « · », les joueurs avec leur brut dans l'ordre de la carte, et sous « 1ER NET » le ou les gagnants nets ; elle mène à la page du round. Des gagnants ex æquo sont tous nommés ; un round où personne n'a d'index montre « — ».

#### Scenario: Ordre de la liste
- **GIVEN** des rounds joués le 2026-10-10 et le 2026-10-17
- **WHEN** l'utilisateur ouvre `/rounds`
- **THEN** le round du 2026-10-17 apparaît en premier

#### Scenario: Ligne de la liste
- **GIVEN** le round de référence
- **WHEN** l'utilisateur ouvre `/rounds`
- **THEN** la ligne montre « 17 » au-dessus de « OCT », « BETHPAGE BLACK · Red », « Gab 72 » et « Manu 88 », et sa date complète « 17 octobre 2026 » est lue par les lecteurs d'écran

#### Scenario: Mois abrégés
- **WHEN** des rounds sont joués chaque mois de 2026
- **THEN** leurs lignes montrent dans l'ordre « JANV », « FÉVR », « MARS », « AVR », « MAI », « JUIN », « JUIL », « AOÛT », « SEPT », « OCT », « NOV », « DÉC »

#### Scenario: Gagnants nets ex æquo
- **GIVEN** Gab avec un index de 1,0 et Manu de 17,0 avant la carte `IMG_3064`, sans rating
- **WHEN** l'utilisateur ouvre `/rounds`
- **THEN** la ligne de la carte `IMG_3064` montre « Gab, Manu » sous « 1ER NET »

#### Scenario: Personne n'a d'index
- **GIVEN** la carte `IMG_3064`, premier round de Gab et de Manu
- **WHEN** l'utilisateur ouvre `/rounds`
- **THEN** la ligne montre « — » sous « 1ER NET »

#### Scenario: Compteur
- **GIVEN** huit rounds
- **WHEN** l'utilisateur ouvre `/rounds`
- **THEN** la rangée du haut montre « 8 ROUNDS » à droite

### Requirement: Liens et état vide de la page Rounds
La page Rounds SHALL donner les liens « Parcours » et « Saisie manuelle ». Sans round, elle affiche « Aucun round. Importez une carte pour commencer. ».

#### Scenario: Lien vers les parcours
- **WHEN** l'utilisateur touche « Parcours » sur `/rounds`
- **THEN** la page Parcours s'ouvre

#### Scenario: Aucun round
- **GIVEN** une base sans round
- **WHEN** l'utilisateur ouvre `/rounds`
- **THEN** la page affiche « Aucun round. Importez une carte pour commencer. » et le lien « Saisie manuelle »

### Requirement: En-tête d'un round
La page d'un round SHALL afficher sous le nom du parcours une ligne de méta en capitales qui joint par « · » les tees, la date au format `JJ.MM.AAAA`, le par et la rating, et dont la rating mène à la page Parcours.

#### Scenario: En-tête du round de référence
- **WHEN** l'utilisateur ouvre le round BETHPAGE BLACK / Red du 17 octobre 2026, sans rating
- **THEN** l'en-tête montre « BETHPAGE BLACK » puis « RED · 17.10.2026 · PAR 71 · SANS RATING », et « SANS RATING » est un lien souligné vers la page Parcours

#### Scenario: Round avec rating
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144
- **WHEN** l'utilisateur ouvre le round
- **THEN** la méta finit par « 71,4 / 144 », lien vers la page Parcours

### Requirement: Carte de score d'un round
La page d'un round SHALL afficher la carte de score en une rangée par trou : numéro, « P{par} · {index} », puis le score de chaque joueur dans l'ordre de la carte, sous un en-tête qui donne les cinq premières lettres de chaque nom en capitales (« Noms distincts sur la carte »). Une rangée « ALLER · PAR {n} » suit le trou 9, « RETOUR · PAR {n} » et « TOTAL · PAR {n} » suivent le trou 18, avec les sommes de chaque joueur. Les scores portent les marques de score, expliquées par une légende.

#### Scenario: Carte du round de référence
- **WHEN** l'utilisateur ouvre le round BETHPAGE BLACK / Red du 17 octobre 2026
- **THEN** la rangée du trou 1 montre « 1 », « P4 · 8 » et « 5 » pour Gab ; « ALLER · PAR 36 » montre 38 pour Gab, « RETOUR · PAR 35 » 34, « TOTAL · PAR 71 » 72, et Manu a 88 en total

#### Scenario: Marques sur la carte
- **WHEN** la carte du round de référence s'affiche
- **THEN** le « 4 » de Gab au trou 7 (par 5) porte la marque birdie et son « 5 » au trou 1 (par 4) la marque bogey

#### Scenario: Carte sur téléphone
- **WHEN** l'utilisateur ouvre à 320 puis 390 px un round de 4 joueurs
- **THEN** chaque rangée montre le trou, le par, l'index et les quatre scores, l'en-tête montre les quatre noms, la page ne défile pas horizontalement, et la carte ne défile dans son cadre qu'à 320 px

#### Scenario: Légende
- **WHEN** la carte s'affiche
- **THEN** une légende sous la carte montre « EAGLE », « BIRDIE », « BOGEY » et « DOUBLE + », chacun avec sa marque

### Requirement: Photo d'un round
Quand un round a une photo de carte, sa page SHALL l'afficher avec le texte de remplacement « Carte du round », avec un lien qui l'ouvre seule. La photo MUST n'être servie qu'avec une session ouverte par le code d'accès, avec le type `image/webp`. Un round sans photo n'affiche aucune zone de photo.

#### Scenario: Round avec photo
- **GIVEN** le round de référence de la base de démonstration, qui a une photo
- **WHEN** l'utilisateur ouvre le round
- **THEN** la page affiche l'image « Carte du round », servie avec le type `image/webp`

#### Scenario: Round sans photo
- **GIVEN** un round saisi à la main
- **WHEN** l'utilisateur ouvre le round
- **THEN** la page n'affiche aucune image « Carte du round »

#### Scenario: Photo sans session
- **WHEN** un visiteur sans session demande l'adresse de la photo d'un round
- **THEN** le système le redirige vers `/login` sans envoyer l'image

#### Scenario: Fichier manquant
- **GIVEN** un round dont le fichier de photo a disparu du disque
- **WHEN** l'utilisateur demande l'adresse de sa photo
- **THEN** le système répond 404 avec « Photo introuvable »

### Requirement: Round introuvable
Une adresse de round dont l'identifiant n'est pas un UUID ou ne désigne aucun round SHALL répondre 404, pour la page, la correction, la photo et toute écriture.

#### Scenario: Ancienne adresse numérique
- **WHEN** l'utilisateur ouvre `/rounds/12`
- **THEN** le système répond 404

#### Scenario: Round supprimé
- **GIVEN** un round supprimé
- **WHEN** l'utilisateur ouvre son ancienne adresse
- **THEN** le système répond 404

#### Scenario: Écriture sur un identifiant qui n'est pas un UUID
- **GIVEN** une session ouverte
- **WHEN** une demande de correction ou de suppression vise `/rounds/12`
- **THEN** le système répond 404, et aucun round ne change

#### Scenario: Écriture sans session
- **GIVEN** aucune session ouverte
- **WHEN** un client qui demande du JSON envoie `DELETE /rounds/12`
- **THEN** le système répond 401 avec `{ "error": "Session requise" }`

### Requirement: Saisie entièrement manuelle
Le système SHALL permettre de créer un round sans photo depuis l'éditeur de round vide : une ligne de joueur, la date du jour à l'heure de Montréal, toutes les autres cases vides. Après l'enregistrement, le système SHALL ouvrir la liste des rounds et confirmer « Round enregistré. ».

#### Scenario: Ouverture
- **GIVEN** il est 23 h 30 le 17 octobre 2026 à Montréal
- **WHEN** l'utilisateur ouvre « Saisie manuelle »
- **THEN** l'éditeur montre une ligne de joueur, la date « 17 octobre 2026 » et des cases vides

#### Scenario: Round saisi
- **WHEN** l'utilisateur saisit la carte `IMG_3064` pour Gab et Manu et enregistre
- **THEN** la liste des rounds s'ouvre, affiche « Round enregistré. » et montre le round en premier

### Requirement: Pré-remplissage depuis un parcours connu
Dans l'éditeur, l'utilisateur SHALL pouvoir choisir un parcours connu. Le choix remplit le nom du parcours, les tees, les pars, les index et les distances avec ceux du parcours, sans toucher à la date ni aux lignes de joueur.

#### Scenario: Parcours déjà connu
- **GIVEN** un round sur « Bethpage Black / Red »
- **WHEN** l'utilisateur crée un round sans photo et choisit « Bethpage Black / Red »
- **THEN** les pars, index et distances sont ceux de ce round, et le par du trou 1 vaut 4

### Requirement: Totaux calculés
Dans l'éditeur, les totaux OUT, IN et TOT du par, de la distance et de chaque ligne de joueur SHALL être calculés à partir des trous et mis à jour à chaque frappe. Un total dont un trou est vide s'affiche vide. Les totaux ne se saisissent pas.

#### Scenario: Aller complet
- **WHEN** l'utilisateur saisit pour la ligne 1 les scores 5, 5, 3, 5, 4, 4, 4, 3, 5 aux trous 1 à 9
- **THEN** le OUT de la ligne 1 affiche 38

#### Scenario: Trou manquant
- **WHEN** le score du trou 9 de la ligne 1 est vide
- **THEN** le OUT et le TOT de la ligne 1 sont vides

### Requirement: Contrôles de cohérence
Le système SHALL vérifier : parcours, tees et date remplis ; chaque par entre 3 et 5 ; les index forment une permutation de 1 à 18 ; chaque score entre 1 et 15 ; chaque distance remplie est un entier de 1 à 999 ; 1 à 4 lignes, chacune associée à un joueur, sans joueur en double. Chaque case en défaut MUST être surlignée, et les contrôles se recalculent à chaque modification.

#### Scenario: Index en double
- **WHEN** les index saisis contiennent deux fois la valeur 1 et pas de 11
- **THEN** les deux cases d'index valant 1 sont surlignées avec « Index 1 en double »

#### Scenario: Par hors bornes
- **WHEN** l'utilisateur saisit 6 comme par du trou 3
- **THEN** la case est surlignée avec « Par 6 hors de 3 à 5 »

#### Scenario: Score hors bornes
- **WHEN** l'utilisateur saisit 16 comme score du trou 2 de la ligne 1
- **THEN** la case est surlignée avec « Score 16 hors de 1 à 15 »

#### Scenario: Joueur en double
- **WHEN** les lignes 1 et 2 sont associées à Gab
- **THEN** les deux choix de joueur sont surlignés avec « Joueur en double »

#### Scenario: Distance vide
- **WHEN** toutes les distances sont vides et tout le reste est correct
- **THEN** aucun problème n'est signalé

#### Scenario: Correction d'un score
- **GIVEN** la case du trou 2 de la ligne 1 contient 16
- **WHEN** l'utilisateur la remplace par 5
- **THEN** le surlignage « Score 16 hors de 1 à 15 » disparaît

### Requirement: Enregistrement bloqué tant que la carte est incohérente
Le système MUST refuser d'enregistrer un round tant qu'un contrôle de cohérence est en défaut, y compris quand la demande arrive au serveur sans passer par l'éditeur. Le bouton d'enregistrement SHALL indiquer le nombre de problèmes restants, et ne rien enregistrer tant qu'il en reste.

#### Scenario: Carte complète et cohérente
- **WHEN** toutes les cases obligatoires sont remplies et tous les contrôles passent
- **THEN** l'utilisateur peut enregistrer et le round apparaît dans la liste des rounds

#### Scenario: Problème restant
- **WHEN** une ligne de joueur n'est associée à personne et tout le reste est correct
- **THEN** le bouton affiche « 1 problème à corriger » et l'enregistrement est impossible

#### Scenario: Plusieurs problèmes
- **WHEN** il reste trois problèmes
- **THEN** le bouton affiche « 3 problèmes à corriger »

#### Scenario: Demande incohérente reçue par le serveur
- **WHEN** une demande d'enregistrement arrive avec un par de 6 au trou 3
- **THEN** le système refuse sans rien écrire en base et signale « Par 6 hors de 3 à 5 »

### Requirement: Saisie manuelle neuve sans alerte
Dans une saisie entièrement manuelle, une case obligatoire encore vide que l'utilisateur n'a pas quittée SHALL s'afficher comme « à remplir », sans la couleur ni l'état d'erreur. Elle passe en erreur dès que l'utilisateur la quitte vide, ou à la première tentative d'enregistrement. Le bouton d'enregistrement MUST compter tous les problèmes, cases vides non touchées comprises.

#### Scenario: Ouverture d'une saisie manuelle
- **WHEN** l'utilisateur ouvre « Saisie manuelle » sans choisir de parcours
- **THEN** aucune case n'est marquée en erreur, et le bouton affiche le nombre de problèmes restants

#### Scenario: Case quittée vide
- **WHEN** l'utilisateur entre dans la case du par du trou 1 puis la quitte sans rien saisir
- **THEN** cette case est marquée en erreur et les autres cases vides non touchées ne le sont pas

### Requirement: Lignes de joueur
L'éditeur SHALL permettre d'ajouter une ligne de joueur, jusqu'à 4, et de retirer une ligne tant qu'il en reste plus d'une. Chaque ligne choisit son joueur dans la liste des joueurs, ou crée un nouveau joueur par « Nouveau joueur… », avec les mêmes règles de nom que la page Joueurs ; le joueur créé est aussitôt associé à la ligne.

#### Scenario: Ajout d'une ligne oubliée
- **GIVEN** un éditeur à 2 lignes
- **WHEN** l'utilisateur clique sur « Ajouter une ligne », l'associe à Sean et saisit ses 18 scores
- **THEN** l'éditeur a 3 lignes et la ligne 3 est associée à Sean

#### Scenario: Quatre lignes au plus
- **GIVEN** un éditeur à 4 lignes
- **THEN** « Ajouter une ligne » n'est pas proposé

#### Scenario: Joueur créé depuis une ligne
- **WHEN** l'utilisateur choisit « Nouveau joueur… » sur la ligne 1, saisit « Julien » et clique sur « Créer »
- **THEN** Julien existe dans la liste des joueurs et la ligne 1 lui est associée, sans perdre les cases déjà saisies

#### Scenario: Joueur existant créé depuis une ligne
- **GIVEN** le joueur Gab existe
- **WHEN** l'utilisateur crée « gab » depuis la ligne 1
- **THEN** l'éditeur affiche « Ce joueur existe déjà » à côté de la ligne 1 et aucune case saisie n'est perdue

### Requirement: Lignes de joueur groupées sur téléphone
Dans l'éditeur, chaque ligne de joueur SHALL tenir sur une seule rangée : « L{n} », la liste du joueur, le nom lu sur la carte s'il y en a un, puis le bouton de retrait de 44 px. Le bouton de retrait MUST NOT se retrouver seul sur une rangée, quelle que soit la largeur à partir de 320 px.

#### Scenario: Ligne à 320 px
- **WHEN** l'éditeur à deux lignes est ouvert sur un écran de 320 px
- **THEN** « L1 », la liste « Joueur de la ligne 1 » et le bouton « Retirer la ligne 1 » sont sur la même rangée

#### Scenario: Ligne sans joueur
- **WHEN** une ligne n'est associée à aucun joueur
- **THEN** sa liste a une bordure ambre `oklch(0.78 0.16 60)` et affiche « Choisir un joueur »

### Requirement: Grille de saisie sur téléphone
La grille de l'éditeur SHALL présenter une ligne par trou : numéro, par, index, puis le score de chaque ligne de joueur, avec « ALL. » après le trou 9, « RET. » et « TOT. » après le trou 18. Les noms des lignes MUST rester visibles en tête pendant le défilement vertical, et la grille MUST NOT défiler horizontalement à 320 px avec 4 lignes. Chaque case garde son nom accessible.

#### Scenario: Quatre joueurs à 320 px
- **WHEN** l'éditeur à 4 lignes de joueur est ouvert sur un écran de 320 px
- **THEN** le par, l'index et les 4 scores du trou 1 sont visibles sur une même ligne, et la grille ne défile pas horizontalement

#### Scenario: Noms en tête pendant le défilement
- **WHEN** l'utilisateur fait défiler la grille jusqu'au trou 18 sur un écran de 390 px
- **THEN** les noms des lignes de joueur restent visibles en haut de la grille, chacun dans la couleur de son joueur, ou en ambre pour une ligne sans joueur

#### Scenario: Même case, autre disposition
- **WHEN** l'utilisateur saisit « 5 » dans la case nommée « Ligne 1 trou 9 » à 390 px
- **THEN** la même case existe à 1440 px, avec la même valeur et le même contrôle

#### Scenario: Grille large sur ordinateur
- **WHEN** l'éditeur est ouvert à 1440 px
- **THEN** la grille garde une rangée par trou, dans la colonne centrée de 390 px

### Requirement: Bloc Distances de l'éditeur
Les distances SHALL se saisir dans le bloc « Distances » replié sous la grille de l'éditeur (décision Q6) ; le bloc MUST s'ouvrir de lui-même quand une distance devient un problème.

#### Scenario: Bloc Distances
- **WHEN** l'utilisateur ouvre l'éditeur du round de référence à 390 px
- **THEN** sous la grille, le bloc « Distances » est replié ; ouvert, il montre une case par trou nommée « Distance trou 1 » à « Distance trou 18 », de 44 px de haut, la case du trou 1 valant 420, et ni le bloc ni la page ne défilent horizontalement à 320 px

#### Scenario: Distance en erreur dans un bloc replié
- **WHEN** l'utilisateur saisit 1200 comme distance du trou 3 puis replie le bloc « Distances »
- **THEN** le problème reste compté par le bouton d'enregistrement et listé dans la barre d'enregistrement

#### Scenario: Distance en erreur à l'ouverture
- **GIVEN** un import lu avec 1200 comme distance du trou 3
- **WHEN** l'utilisateur ouvre l'écran de vérification de cet import
- **THEN** le bloc « Distances » est ouvert et la case « Distance trou 3 » est en ambre

### Requirement: Choix de la date au calendrier
Dans l'éditeur, la date SHALL s'afficher en toutes lettres en français et se choisir dans un calendrier qui s'ouvre au toucher ou au clic, en français, semaine commençant le lundi, ouvert sur le mois de la date affichée avec ce jour sélectionné, mois et année choisis sans parcourir les mois un par un. La date enregistrée MUST être le jour choisi, quel que soit le fuseau de l'appareil.

#### Scenario: Ouverture sur la date du round
- **GIVEN** l'éditeur du round de référence, daté du 17 octobre 2026
- **WHEN** l'utilisateur ouvre le calendrier
- **THEN** le calendrier affiche octobre 2026, le 17 est sélectionné et la première colonne est le lundi

#### Scenario: Choix d'un autre jour
- **WHEN** l'utilisateur choisit le 13 dans le calendrier ouvert sur octobre 2026 et enregistre
- **THEN** la date affichée devient « 13 octobre 2026 » et le round enregistré a la date 2026-10-13

#### Scenario: Changement de mois et d'année
- **WHEN** l'utilisateur, sur un calendrier ouvert sur octobre 2026, choisit mars puis 2025 puis le 4
- **THEN** la date affichée devient « 4 mars 2025 »

#### Scenario: Fuseau horaire à l'ouest de Greenwich
- **WHEN** sur un appareil réglé à l'heure de Montréal, l'utilisateur ouvre un round enregistré le 2026-10-17
- **THEN** la date affichée est « 17 octobre 2026 », pas le 16

### Requirement: Calendrier utilisable au clavier et au doigt
Le calendrier SHALL se piloter au clavier : flèches pour changer de jour, Entrée pour choisir, Échap pour fermer sans rien changer, le focus revenant ensuite sur le champ « Date ». Sur téléphone, chaque jour MUST offrir une zone de toucher d'au moins 44 px et le calendrier MUST tenir dans l'écran sans défilement horizontal.

#### Scenario: Choix au clavier
- **WHEN** l'utilisateur ouvre le calendrier au clavier sur le 17 octobre 2026, appuie deux fois sur Flèche gauche puis sur Entrée
- **THEN** la date affichée devient « 15 octobre 2026 » et le focus est sur le champ « Date »

#### Scenario: Fermeture sans choix
- **WHEN** l'utilisateur ouvre le calendrier puis appuie sur Échap
- **THEN** le calendrier se ferme et la date affichée ne change pas

#### Scenario: Calendrier sur iPhone
- **WHEN** l'utilisateur ouvre le calendrier sur un écran de 390 px
- **THEN** chaque jour mesure au moins 44 px de côté et la page n'a pas de défilement horizontal

### Requirement: Marques sur le champ de date
Le champ « Date » SHALL porter les mêmes marques qu'une autre case de l'éditeur : surlignage et annonce aux lecteurs d'écran quand la date manque.

#### Scenario: Date vidée
- **WHEN** l'utilisateur efface la date puis quitte le champ
- **THEN** le champ « Date » est surligné, annoncé en erreur, et compté dans les problèmes du bouton

### Requirement: Détection de doublon
Avant d'enregistrer, le système SHALL avertir l'utilisateur si un autre round existe déjà avec le même parcours et les mêmes tees (sans tenir compte de la casse), la même date et les mêmes bruts pour les mêmes joueurs. L'avertissement « Ce round semble déjà enregistré » mène au round existant ; l'utilisateur peut annuler ou enregistrer quand même.

#### Scenario: Même carte saisie deux fois
- **GIVEN** le round de référence est enregistré
- **WHEN** l'utilisateur saisit de nouveau la carte `IMG_3064` et enregistre
- **THEN** le système affiche « Ce round semble déjà enregistré » avec un lien vers le round existant, et n'enregistre rien

#### Scenario: Enregistrer quand même
- **GIVEN** l'avertissement de doublon est affiché
- **WHEN** l'utilisateur clique sur « Enregistrer quand même »
- **THEN** le second round est enregistré et la liste en montre deux le 17 octobre 2026

#### Scenario: Bruts différents
- **GIVEN** le round de référence est enregistré
- **WHEN** l'utilisateur saisit la même carte avec Manu à 87 et enregistre
- **THEN** le round est enregistré sans avertissement

#### Scenario: Correction du round lui-même
- **WHEN** l'utilisateur ouvre la correction du round de référence et enregistre sans rien changer
- **THEN** le système n'affiche pas d'avertissement de doublon

### Requirement: Correction d'un round enregistré
Le système SHALL permettre de modifier un round enregistré (parcours, tees, date, pars, index, distances, joueurs, scores), dans le même éditeur et avec les mêmes contrôles que la saisie manuelle, pré-rempli avec le round. Après l'enregistrement, la page du round s'ouvre avec « Round enregistré. ». La photo du round ne change pas.

#### Scenario: Score corrigé après coup
- **WHEN** l'utilisateur corrige le score de Manu au trou 1 de 7 à 6 sur le round de référence et enregistre
- **THEN** la page du round s'ouvre et Manu a 87 brut

#### Scenario: Joueur remplacé
- **WHEN** l'utilisateur associe la ligne 2 du round de référence à Sean au lieu de Manu et enregistre
- **THEN** le round montre Gab et Sean, et plus Manu

### Requirement: Suppression d'un round
Le système SHALL permettre de supprimer un round depuis sa page, après une confirmation dans la feuille « Supprimer ce round ? », qui rappelle le parcours et la date et prévient que les index seront recalculés. La suppression MUST retirer le round, ses trous, ses joueurs et ses scores, et effacer sa photo du serveur. Les joueurs du round restent.

#### Scenario: Suppression confirmée
- **WHEN** l'utilisateur touche « Supprimer » sur la page du round, puis « Supprimer » dans la feuille
- **THEN** la liste des rounds s'ouvre, affiche « Round supprimé. » et ne montre plus le round

#### Scenario: Texte de la feuille
- **WHEN** l'utilisateur demande la suppression du round de référence
- **THEN** la feuille montre « Supprimer ce round ? » et « BETHPAGE BLACK · 17 oct. 2026. Les index de tous les joueurs seront recalculés. », puis les boutons « Supprimer » et « Annuler »

#### Scenario: Suppression annulée
- **WHEN** l'utilisateur demande la suppression puis touche « Annuler »
- **THEN** le round reste inchangé

#### Scenario: Round avec photo supprimé
- **GIVEN** le round de référence de la base de démonstration, qui a une photo
- **WHEN** l'utilisateur le supprime et confirme
- **THEN** l'ancienne adresse de la photo répond 404 et le fichier n'existe plus sur le disque

#### Scenario: Joueurs conservés
- **WHEN** l'utilisateur supprime le seul round de Sean
- **THEN** Sean figure toujours sur la page Joueurs

### Requirement: Classement net d'un round
Pour chaque joueur d'un round, la page du round SHALL afficher le rang net, le nom, « {brut} − {handicap de jeu} » et le net, les joueurs rangés par rang net croissant, des ex æquo dans l'ordre de la carte. Le net vaut brut moins handicap de jeu. Le rang est un rang de compétition : des nets égaux partagent le même rang, et le rang suivant saute les places partagées. Chaque premier porte la pastille ambre « 1ER ».

#### Scenario: Rang après des ex æquo
- **GIVEN** quatre joueurs dont les nets valent, dans l'ordre de la carte, 80, 70, 59 et 70
- **WHEN** l'utilisateur ouvre le round
- **THEN** les lignes sont, dans l'ordre, le troisième au rang « 1 » avec « 1ER », le deuxième et le quatrième au rang « 2 », puis le premier au rang « 4 »

#### Scenario: Classement avec rating
- **GIVEN** Gab avec un index de 1,0 et Manu de 17,4 juste avant un round sur « BETHPAGE BLACK / Red » à 71,4 / 144, par 71, où Gab joue 72 et Manu 88
- **WHEN** l'utilisateur ouvre le round
- **THEN** la première ligne est « 1 », Manu, « 1ER », « 88 − 23 », « 65 », et la seconde « 2 », Gab, « 72 − 2 », « 70 »

#### Scenario: Ex æquo
- **GIVEN** Gab et Manu à 71 net sur la carte `IMG_3064`, sans rating
- **WHEN** l'utilisateur ouvre le round
- **THEN** Gab puis Manu sont tous deux au rang « 1 » avec la pastille « 1ER »

### Requirement: Joueur sans index au classement net
Sur la page du round, un joueur sans index MUST venir après les joueurs classés, sans rang ni pastille, avec « {brut} · pas encore d'index » et « — » comme net : il n'est pas classé en net.

#### Scenario: Joueur sans index
- **GIVEN** un round où Sean joue son tout premier round, 95, avec Gab et Manu
- **WHEN** l'utilisateur ouvre le round
- **THEN** Sean vient en dernier, sans rang, avec « 95 · pas encore d'index » et « — » comme net

### Requirement: Handicap de jeu d'un round
Le handicap de jeu d'un joueur sur un round SHALL être son handicap de parcours : index du joueur juste avant ce round × slope / 113 + (course rating − par total du round), arrondi à l'entier le plus proche (0,5 vers le haut), avec la rating et le slope du parcours et des tees du round (spec `course-ratings`). Sans rating, c'est l'index d'avant le round arrondi à l'entier.

#### Scenario: Classement net à deux
- **GIVEN** Gab avec un index de 1,0 et Manu de 17,4 juste avant un round sans rating
- **WHEN** Gab y joue 72 et Manu 88
- **THEN** Gab a un handicap de jeu de 1 et un net de 71, Manu de 17 et un net de 71, et les deux sont premiers ex æquo

#### Scenario: Classement net avec rating
- **GIVEN** Gab avec un index de 1,0 et Manu de 17,4 juste avant un round sur « BETHPAGE BLACK / Red » à 71,4 / 144, par 71
- **WHEN** Gab y joue 72 et Manu 88
- **THEN** Gab a un handicap de jeu de 2 et un net de 70, Manu de 23 et un net de 65, Manu est premier et Gab deuxième

#### Scenario: Index d'avant le round
- **GIVEN** Gab à 1,0 et Manu à 17,0 après un round le 2026-10-10, et la carte `IMG_3064` le 2026-10-17
- **WHEN** l'utilisateur ouvre la carte `IMG_3064`
- **THEN** les handicaps de jeu sont 1 et 17, calculés depuis l'index d'avant ce round et non depuis celui d'après

#### Scenario: Joueur plus
- **GIVEN** un joueur avec un index de −1,6 juste avant un round sans rating
- **WHEN** il y joue 70
- **THEN** son handicap de jeu vaut −2 et son net 72

### Requirement: Classement lisible sur téléphone
Le classement net d'un round SHALL montrer pour chaque joueur son rang, son nom, « {brut} − {handicap de jeu} » et son net sans en couper aucun sur un écran de 320 px, un nom trop long coupé par « … », et la page MUST NOT défiler horizontalement. Les premiers nets sont marqués par la pastille ambre « 1ER », pas par la couleur de leur nom.

#### Scenario: Classement à 320 px
- **WHEN** l'utilisateur ouvre à 320 px un round de Manu et Sean où les deux ont un index
- **THEN** le rang, « {brut} − {handicap de jeu} » et le net de chaque ligne sont entièrement visibles sans défilement horizontal

### Requirement: Rating affichée sur le round
La page d'un round SHALL afficher la course rating et le slope utilisés pour ses différentiels et son classement net à la fin de sa ligne de méta (spec ci-dessus, « En-tête d'un round ») : « 71,4 / 144 », ou « SANS RATING » quand le parcours n'a pas de rating, le par total du round étant déjà dans la méta. Cette valeur MUST être un lien vers la page Parcours.

#### Scenario: Round avec rating
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144
- **WHEN** l'utilisateur ouvre la carte `IMG_3064`
- **THEN** la méta finit par « 71,4 / 144 », lien vers la page Parcours

#### Scenario: Round sans rating
- **WHEN** l'utilisateur ouvre un round de par 72 sur un parcours sans rating
- **THEN** la méta contient « PAR 72 » et finit par « SANS RATING », lien vers la page Parcours

### Requirement: Mise en page de la page Rounds
À 390 px, la page Rounds SHALL suivre le design : titre « Rounds » 22 px sous la rangée du haut, liens « Parcours » et « Saisie manuelle » à droite du titre (Geist 500, 14 px, 16 px d'écart), filet 12 px dessous, puis une ligne par round en grille de trois colonnes (44 px, reste, contenu) espacées de 14 px, 16 px de marge verticale, filet entre deux lignes.

#### Scenario: Colonne de date
- **WHEN** l'utilisateur ouvre `/rounds` avec le round de référence
- **THEN** « 17 » est en Geist Mono 500, 22 px, et « OCT » 4 px dessous en Geist Mono 500, 10 px, approche 0,08 em, gris

#### Scenario: Colonnes du parcours et du gagnant
- **WHEN** la ligne du round de référence s'affiche
- **THEN** « BETHPAGE BLACK » est en Geist 600, 15 px, suivi de « · Red » en graisse 400 grise ; « Gab 72 » et « Manu 88 » sont en Geist Mono 500, 12 px, gris, chacun après une pastille de 6 px à la couleur du joueur ; « 1ER NET » est en Geist Mono 500, 10 px, gris, et le gagnant dessous en Geist 600, 14 px, ambre

### Requirement: Mise en page de la page d'un round
À 390 px, la page d'un round SHALL suivre le design : nom du parcours en titre de page 14 px sous la rangée du haut, méta en Geist Mono 500, 12 px, gris, 8 px dessous, libellés « CLASSEMENT NET » et « BRUT − HCP » 30 px plus bas, une ligne par joueur classé, puis la carte de score 44 px plus bas et la légende 16 px sous la carte.

#### Scenario: Ligne du classement
- **WHEN** l'utilisateur ouvre le round de référence à 390 px
- **THEN** chaque ligne a 18 px de marge verticale : le rang en Geist Mono 500, 18 px, gris, dans 22 px ; le nom en Geist 600, 22 px, après une pastille de 10 px à la couleur du joueur ; « 72 − 1 » dessous en Geist Mono 500, 15 px, gris ; le net à droite en Geist Mono 500, 44 px

#### Scenario: Rangées de la carte
- **WHEN** la carte de score s'affiche à 390 px
- **THEN** chaque rangée de trou fait 44 px de haut, le numéro en Geist Mono 500, 17 px, dans 40 px, « P4 · 8 » en Geist Mono 500, 12 px, gris, chaque score dans une colonne de 52 px ; les rangées de sous-total font 40 px, fond `oklch(0.17 0.006 260)`, rayon 8 px

### Requirement: Photo et explication sur la page d'un round
La page d'un round SHALL garder, sous la légende, la photo de la carte quand elle existe (rayon 12 px, proportions 16/10, fond `oklch(0.2 0.006 260)`) puis le lien « Comment l’index est calculé » vers la page « Calcul de l'index » (spec `handicap-index`), que le design ne dessine pas.

#### Scenario: Round avec photo
- **GIVEN** le round de référence de la base de démonstration, qui a une photo
- **WHEN** l'utilisateur ouvre le round à 390 px
- **THEN** l'image « Carte du round » s'affiche sous la légende, sur toute la largeur moins 20 px de chaque côté, aux coins de 12 px

#### Scenario: Lien vers le calcul
- **WHEN** l'utilisateur ouvre le round de référence et touche « Comment l’index est calculé »
- **THEN** la page `/handicaps/calcul` s'ouvre

### Requirement: Mise en page de l'éditeur
À 390 px, l'éditeur SHALL suivre le design : lien de retour (« Rounds » pour un nouveau round, « Round » pour une modification, « Importer » pour une vérification), titre « Nouveau round », « Modifier le round » ou « Vérifier la carte », champs PARCOURS et TEES côte à côte (reste et 110 px), DATE dessous, « LIGNES DE LA CARTE », les lignes, puis la grille. La barre d'onglets et le bouton Importer ne s'affichent pas.

#### Scenario: Nouveau round
- **WHEN** l'utilisateur touche « Saisie manuelle »
- **THEN** l'éditeur s'ouvre avec le lien de retour « Rounds » et le titre « Nouveau round », sans barre d'onglets

#### Scenario: Champs
- **WHEN** l'éditeur s'affiche à 390 px
- **THEN** chaque champ fait 48 px, fond `oklch(0.17 0.006 260)`, rayon 10 px, texte Geist 500, 16 px, sous un libellé en Geist Mono 500, 10 px, gris, à 6 px

#### Scenario: Cases de la grille
- **WHEN** la grille s'affiche à 390 px
- **THEN** chaque case fait 44 px de haut, rayon 8 px, Geist Mono 500, 16 px ; une case de score sous le par a le fond `oklch(0.7 0.17 25 / 0.22)` et la bordure `oklch(0.7 0.17 25 / 0.5)` ; une case de score vide, une fois en erreur, a le fond `oklch(0.78 0.16 60 / 0.08)` et la bordure `oklch(0.78 0.16 60 / 0.6)`

### Requirement: Barre d'enregistrement de l'éditeur
L'éditeur SHALL garder en bas de l'écran une barre collée au-dessus de la zone sûre, sur un dégradé du fond vers le transparent : les messages des problèmes restants joints par « · » en Geist 500, 13 px, ambre, après un point ambre de 6 px, puis le bouton d'enregistrement de 56 px, rayon 14 px. Le bouton garde ses libellés et son blocage (« Enregistrement bloqué tant que la carte est incohérente »).

#### Scenario: Problèmes restants
- **WHEN** la ligne 1 n'a pas de joueur et tout le reste est correct
- **THEN** la barre montre le message du joueur manquant en ambre et le bouton « 1 problème à corriger », fond `oklch(0.22 0.006 260)`, texte `oklch(0.5 0.01 260)`

#### Scenario: Carte cohérente
- **WHEN** tous les contrôles passent
- **THEN** la barre ne montre aucun message et le bouton « Enregistrer » a le fond `oklch(0.97 0.003 260)` et le texte `oklch(0.13 0.005 260)`

### Requirement: Noms distincts sur la carte
Sur la carte de score d'un round, des joueurs dont les cinq premières lettres sont identiques en capitales SHALL porter chacun leurs trois premières lettres, « … », puis la première lettre qui diffère de tous les autres d'entre eux. Seuls lettres et chiffres comptent pour trouver cette lettre. Un nom qui n'en a pas garde ses cinq premières lettres, comme les autres joueurs du round. Une colonne ainsi abrégée MUST être annoncée par le nom complet du joueur.

#### Scenario: Deux prénoms composés
- **GIVEN** un round de Jean-François, Jean-Philippe et Manu
- **WHEN** l'utilisateur ouvre le round
- **THEN** l'en-tête de la carte montre « JEA…F », « JEA…P » et « MANU », et les lecteurs d'écran annoncent les deux premières colonnes « Jean-François » et « Jean-Philippe »

#### Scenario: Un seul prénom composé
- **GIVEN** un round de Jean-François et Gab
- **WHEN** l'utilisateur ouvre le round
- **THEN** l'en-tête montre « JEAN- » et « GAB »

#### Scenario: Trois noms semblables
- **GIVEN** un round de Jean-François, Jean-Philippe et Jean-Paul
- **WHEN** l'utilisateur ouvre le round
- **THEN** l'en-tête montre « JEA…F », « JEA…H » et « JEA…A » : Jean-Philippe et Jean-Paul partagent encore le « P »

#### Scenario: Nom contenu dans un autre
- **GIVEN** un round de Philippe et Philippe R
- **WHEN** l'utilisateur ouvre le round
- **THEN** l'en-tête montre « PHILI » et « PHI…R »

#### Scenario: Trait d'union et espace
- **GIVEN** un round de Marie-Ève et Marie Claude
- **WHEN** l'utilisateur ouvre le round
- **THEN** l'en-tête montre « MAR…È » et « MAR…C »

#### Scenario: Quatre joueurs à 320 px
- **GIVEN** un round de quatre joueurs dont Jean-François et Jean-Philippe
- **WHEN** l'utilisateur ouvre le round à 320 px
- **THEN** « JEA…F » et « JEA…P » sont entiers dans leurs colonnes de 44 px

### Requirement: Noms longs sur la page Rounds
Dès 320 px, dans une ligne de la page Rounds, la colonne « 1ER NET » SHALL faire au plus 100 px de large et MUST NOT recouvrir le parcours ni sortir de l'écran. Des ex æquo y passent à la ligne entre deux noms. Un nom de joueur trop long se coupe par « … », jamais son brut. Le parcours et ses tees passent à la ligne, à l'intérieur d'un mot s'il le faut.

#### Scenario: Gagnant au nom long
- **GIVEN** un round sur « THE NATIONAL GOLF LINKS OF AMERICA » gagné par Papadimitrakopoulos-Konstantinidis, avec 104 brut
- **WHEN** l'utilisateur ouvre `/rounds` à 390 puis 320 px
- **THEN** le gagnant finit par « … » sous « 1ER NET », le parcours se lit en entier à sa gauche, « 104 » est entier, et rien ne sort de l'écran

#### Scenario: Trois ex æquo
- **GIVEN** un round gagné à égalité par Jo, Jean-Philippe et Jean-François Beauchemin-Lévesque
- **WHEN** l'utilisateur ouvre `/rounds` à 320 px
- **THEN** la colonne montre « Jo, », « Jean-Philippe, », puis le troisième nom coupé par « … », sur trois lignes

#### Scenario: Parcours sans espace
- **GIVEN** un round sur « LLANFAIRPWLLGWYNGYLLGOGERYCHWYRNDROBWLL »
- **WHEN** l'utilisateur ouvre `/rounds` à 320 px
- **THEN** le nom passe à la ligne et se lit en entier

#### Scenario: Noms courts inchangés
- **GIVEN** le round de référence, gagné par Manu
- **WHEN** l'utilisateur ouvre `/rounds` à 390 px
- **THEN** « Gab 72 », « Manu 88 » et « Manu » se lisent chacun sur une ligne, sans « … »

### Requirement: Handicap de jeu négatif au classement net
Au classement net d'un round, un handicap de jeu négatif SHALL s'écrire avec le signe moins typographique, comme tout nombre négatif de l'application : « {brut} − −{n} ».

#### Scenario: Joueur plus
- **GIVEN** un joueur au handicap de jeu de −2 qui joue 70
- **WHEN** l'utilisateur ouvre le round
- **THEN** sa ligne montre « 70 − −2 » et le net « 72 »

### Requirement: Longueur du parcours et des tees dans l'éditeur
Dans l'éditeur de round, les champs « Parcours » et « Tees » SHALL accepter au plus 100 caractères, la limite de l'enregistrement : la frappe et le collage s'y arrêtent.

#### Scenario: Collage trop long
- **WHEN** l'utilisateur colle 120 caractères dans « Parcours »
- **THEN** le champ garde les 100 premiers, et le round peut s'enregistrer

#### Scenario: Limite atteinte
- **WHEN** l'utilisateur saisit des tees de 100 caractères exactement et enregistre une carte cohérente
- **THEN** le round est enregistré avec ces tees

### Requirement: Parcours long dans la feuille de suppression
La feuille « Supprimer ce round ? » SHALL montrer le nom du parcours en entier dès 320 px : un nom sans espace passe à la ligne au lieu de sortir de l'écran.

#### Scenario: Parcours sans espace
- **GIVEN** un round sur « LLANFAIRPWLLGWYNGYLLGOGERYCHWYRNDROBWLL »
- **WHEN** l'utilisateur touche « Supprimer » sur la page du round à 320 px
- **THEN** le nom se lit en entier sur deux lignes, et « Supprimer » et « Annuler » sont visibles

### Requirement: Cases quittées au retrait d'une ligne
Quand l'éditeur ne marque une case vide qu'une fois quittée, une case quittée SHALL rester attachée à sa ligne de joueur, quelle que soit la place de cette ligne sur la carte. Retirer une ligne MUST NOT mettre en erreur une case vide d'une autre ligne que l'utilisateur n'a pas quittée, ni ôter l'erreur d'une case qu'il a quittée vide. Une ligne ajoutée après un retrait SHALL s'afficher sans case en erreur.

#### Scenario: Ligne quittée puis retirée
- **GIVEN** une saisie manuelle à 2 lignes, où l'utilisateur a quitté vide le trou 3 de la ligne 1 sans entrer dans la ligne 2
- **WHEN** il retire la ligne 1
- **THEN** la ligne qui reste, devenue la ligne 1, n'a aucune case en erreur

#### Scenario: Erreur gardée par la ligne qui reste
- **GIVEN** une saisie manuelle à 2 lignes, où l'utilisateur a quitté vide le trou 3 de la ligne 2 sans entrer dans la ligne 1
- **WHEN** il retire la ligne 1
- **THEN** le trou 3 de la ligne qui reste, devenue la ligne 1, est toujours en erreur, et c'est sa seule case en erreur

#### Scenario: Ligne ajoutée après un retrait
- **GIVEN** une saisie manuelle à 2 lignes, où l'utilisateur a quitté vide le trou 3 de la ligne 2
- **WHEN** il retire la ligne 2, puis en ajoute une
- **THEN** la nouvelle ligne 2 n'a aucune case en erreur

#### Scenario: Liste du joueur quittée puis ligne retirée
- **GIVEN** une saisie manuelle à 2 lignes, où l'utilisateur a quitté la liste « Joueur de la ligne 1 » sans choisir de joueur, et n'est pas entré dans la ligne 2
- **WHEN** il retire la ligne 1
- **THEN** la liste de la ligne qui reste n'est pas annoncée en erreur

### Requirement: Une écriture à la fois dans l'éditeur
Dans l'éditeur de round, pendant l'enregistrement du round ou la création d'un joueur, « Enregistrer », « Enregistrer quand même » et tous les boutons « Créer » MUST être désactivés, et Entrée dans le nom d'un nouveau joueur n'envoie rien. Les cases et les champs SHALL rester modifiables. Cette attente finit à la réponse, ou quand l'envoi échoue.

#### Scenario: Création touchée pendant l'enregistrement
- **GIVEN** la carte de référence dans l'éditeur, « Nouveau joueur… » choisi sur la ligne 1 et « Julien » tapé
- **WHEN** l'utilisateur touche « Enregistrer », puis appuie sur Entrée dans le nom avant la réponse
- **THEN** seul l'enregistrement du round est parti, « Créer » est désactivé, et le nom se modifie toujours

#### Scenario: Enregistrement touché pendant une création
- **GIVEN** la carte de référence dans l'éditeur, « Nouveau joueur… » choisi sur la ligne 1 et « Julien » tapé
- **WHEN** l'utilisateur touche « Créer » et que la réponse n'est pas arrivée
- **THEN** « Enregistrer » est désactivé sans afficher « Enregistrement du round… », et le trou 1 de la ligne 2 se modifie toujours

#### Scenario: Doublon affiché pendant une création
- **GIVEN** « Ce round semble déjà enregistré » affiché, et « Nouveau joueur… » choisi sur la ligne 1
- **WHEN** l'utilisateur touche « Créer » et que la réponse n'est pas arrivée
- **THEN** « Enregistrer quand même » est désactivé

#### Scenario: Deux joueurs à créer
- **GIVEN** « Nouveau joueur… » choisi sur les lignes 1 et 2, avec « Julien » et « Zoé »
- **WHEN** l'utilisateur touche « Créer » sur la ligne 1 et que la réponse n'est pas arrivée
- **THEN** les deux boutons « Créer » sont désactivés, et « Création du joueur… » ne s'affiche qu'à côté de la ligne 1

#### Scenario: Création refusée
- **GIVEN** la carte de référence dans l'éditeur, et la création de « gab » depuis la ligne 1, sans réponse
- **WHEN** le serveur refuse avec « Ce joueur existe déjà »
- **THEN** « Créer » et « Enregistrer » redeviennent actifs, et « gab » reste dans le champ

#### Scenario: Enregistrement sans réponse du serveur
- **GIVEN** l'enregistrement de la carte de référence, sans réponse, et « Julien » tapé sur la ligne 1
- **WHEN** le réseau tombe et que l'envoi échoue
- **THEN** « Enregistrer » et « Créer » redeviennent actifs, et la carte et « Julien » restent à l'écran

### Requirement: Parcours reconnu dans l'adresse de la partie virtuelle
Le parcours et les tees portés par l'adresse de la page Partie virtuelle SHALL être reconnus comme la liste des parcours connus réunit les rounds : deux écritures réunies en une seule entrée désignent le même parcours. La page montre le parcours tel que la liste l'écrit. Un parcours inconnu ou un texte illisible MUST être ignoré sans erreur : la page s'ouvre sur le premier parcours connu, sans joueur-round choisi.

#### Scenario: Round enregistré sous une autre écriture
- **GIVEN** un round de Gab sur « istanbul / Red » le 2026-10-02 et un de Manu sur « İSTANBUL / Red » le 2026-10-03, que la liste des parcours connus réunit sous « İSTANBUL / Red », et un round sur « BETHPAGE BLACK / Red »
- **WHEN** l'utilisateur ouvre la partie virtuelle depuis la page du round du 2026-10-02
- **THEN** la page s'ouvre sur « İSTANBUL / Red », avec Gab et Manu choisis

#### Scenario: Casse et espaces de l'adresse
- **GIVEN** un round de Gab sur « BETHPAGE BLACK / Red », choisi dans l'adresse
- **WHEN** l'adresse demande le parcours «  Bethpage Black  » et les tees « red »
- **THEN** la page s'ouvre sur « BETHPAGE BLACK / Red », avec Gab choisi

#### Scenario: Parcours inconnu
- **GIVEN** un round de Gab sur « BETHPAGE BLACK / Red », choisi dans l'adresse
- **WHEN** l'adresse demande « PEBBLE BEACH / Red », où personne n'a joué
- **THEN** la page s'ouvre sur « BETHPAGE BLACK / Red », sans joueur-round choisi

#### Scenario: Adresse abîmée
- **GIVEN** un round de Gab sur « BETHPAGE BLACK / Red », choisi dans l'adresse
- **WHEN** le parcours ou les tees de l'adresse contiennent un octet qui n'est pas de l'UTF-8 (`course=BETHPAGE%FF`)
- **THEN** la page répond 200 et s'ouvre sur « BETHPAGE BLACK / Red », sans joueur-round choisi

### Requirement: Refus du serveur détaillé
Quand le serveur refuse une carte incohérente, à la création d'un round, à sa correction ou à l'enregistrement d'un import, le refus SHALL donner les messages des contrôles, dans l'ordre et sous la forme de la barre de l'éditeur : joints par « · », les identiques regroupés avec leur nombre. Il MUST NOT se limiter au nombre de problèmes. Le bouton de l'éditeur garde ce nombre.

#### Scenario: Un seul problème
- **GIVEN** une session ouverte
- **WHEN** une visite de l'application envoie un nouveau round avec un par de 6 au trou 3, tout le reste étant correct
- **THEN** le message éphémère d'erreur dit « Par 6 hors de 3 à 5 », et aucun round n'est écrit

#### Scenario: Demande JSON
- **GIVEN** une session ouverte
- **WHEN** un client qui demande du JSON envoie la même carte
- **THEN** le système répond 422 avec `{ "error": "Par 6 hors de 3 à 5" }`

#### Scenario: Plusieurs problèmes différents
- **WHEN** l'enregistrement d'un import arrive avec pour Gab une somme aller de 36, un OUT de 38, un IN de 34 et un TOT de 70
- **THEN** le refus dit « Somme aller 36 ≠ OUT 38 · OUT + IN 72 ≠ TOT 70 », et ni round ni alias n'est écrit

#### Scenario: Problèmes identiques regroupés
- **WHEN** une carte arrive avec les 18 pars vides et un score de 16 au trou 2 de la ligne 1
- **THEN** le refus dit « Case vide (×18) · Score 16 hors de 1 à 15 »

#### Scenario: Correction refusée
- **GIVEN** un round enregistré
- **WHEN** sa correction arrive avec un par de 6 au trou 3
- **THEN** le refus dit « Par 6 hors de 3 à 5 », et le round ne change pas

#### Scenario: Bouton de l'éditeur
- **WHEN** l'utilisateur saisit 6 comme par du trou 3 dans l'éditeur, tout le reste étant correct
- **THEN** la barre dit « Par 6 hors de 3 à 5 » et le bouton « 1 problème à corriger »

### Requirement: Ordre des joueurs suggérés
Sur la page d'un round, les joueurs que nomme la suggestion de partie virtuelle SHALL être rangés par date de leur round, puis par nom sans tenir compte de la casse, comme sur la page Joueurs.

#### Scenario: Même date, casse différente
- **GIVEN** le round de Manu du 2026-11-19, et un round de Gab et « alex » le 2026-11-18 sur le même parcours et les mêmes tees
- **WHEN** l'utilisateur ouvre le round de Manu
- **THEN** l'encadré dit « alex (18 nov.) et Gab (18 nov.) ont joué ce parcours. »

#### Scenario: Dates différentes
- **GIVEN** le round de Manu du 2026-11-19, un round de Gab le 2026-11-17 et un round de « alex » le 2026-11-18, sur le même parcours et les mêmes tees
- **WHEN** l'utilisateur ouvre le round de Manu
- **THEN** l'encadré nomme Gab avant « alex »

### Requirement: Brut tiré des statistiques du joueur
Chaque joueur d'un round enregistré SHALL avoir ses statistiques pour ce round, écrites en même temps que le round à la saisie, à la correction et à l'enregistrement d'un import. La page Rounds SHALL afficher le brut que ces statistiques gardent. Si elles manquent, elle MUST répondre par une erreur, sans montrer de brut ni de gagnant net. L'accès reste celui de la page : sans session du code d'accès, elle mène à `/login`.

#### Scenario: Score corrigé
- **GIVEN** le round de référence, où Gab a 72 et Manu 88
- **WHEN** l'utilisateur ajoute un coup à Gab au trou 1, enregistre, puis ouvre `/rounds`
- **THEN** la ligne du round montre « Gab 73 » et « Manu 88 »

#### Scenario: Joueur remplacé
- **GIVEN** le round de référence, où Gab a 72 et Manu 88
- **WHEN** l'utilisateur remplace Manu par Sean sur la carte, enregistre, puis ouvre `/rounds`
- **THEN** la ligne du round montre « Gab 72 » et « Sean 88 », sans Manu

#### Scenario: Import enregistré
- **GIVEN** un import prêt de la carte `IMG_3064`, dont les lignes sont associées à Gab et à Manu
- **WHEN** l'utilisateur l'enregistre, puis ouvre `/rounds`
- **THEN** la ligne du round montre « Gab 72 » et « Manu 88 »

#### Scenario: Statistiques absentes
- **GIVEN** le round de référence, dont les statistiques de Manu ont été effacées de la base
- **WHEN** l'utilisateur ouvre `/rounds`
- **THEN** le système répond par une erreur 500, et non par une liste où le round n'a pas de gagnant net
