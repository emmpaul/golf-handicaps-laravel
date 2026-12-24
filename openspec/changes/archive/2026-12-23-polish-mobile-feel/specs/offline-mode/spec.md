# Spec Delta

## MODIFIED Requirements

### Requirement: Bandeau hors ligne
Tant que l'appareil est hors ligne, ou qu'une page affichée vient d'une copie gardée, chaque page SHALL afficher le bandeau « Hors ligne » dans une pilule flottante, au-dessus de la barre d'onglets, ou de la barre d'enregistrement dans l'éditeur de round, suivi pour une copie de « · page du <jour> à <heure> », heure de la copie dans le fuseau d'affichage. Son arrivée et son départ MUST NOT déplacer le contenu de la page, et il MUST NOT intercepter un toucher. Le bandeau MUST disparaître au retour du réseau sans recharger la page, et MUST être annoncé une fois par le lecteur d'écran.

#### Scenario: Copie affichée
- **GIVEN** `/rounds` a été gardé en ligne le 30 octobre 2026 à 21 h 04, heure de Montréal
- **WHEN** l'utilisateur l'ouvre hors ligne
- **THEN** la page affiche « Hors ligne · page du 30 oct. à 21:04 »

#### Scenario: Retour du réseau
- **GIVEN** le bandeau « Hors ligne » est affiché
- **WHEN** l'appareil retrouve le réseau
- **THEN** le bandeau disparaît sans rechargement de la page

#### Scenario: En ligne
- **WHEN** l'utilisateur ouvre une page en ligne
- **THEN** aucun bandeau « Hors ligne » ne s'affiche

#### Scenario: Réseau perdu pendant la lecture
- **GIVEN** la page Rounds ouverte en ligne à 390 px
- **WHEN** l'appareil perd le réseau, puis le retrouve
- **THEN** la pilule « Hors ligne » apparaît au-dessus de la barre d'onglets puis disparaît, et le titre et chaque round restent à la même place

#### Scenario: Éditeur de round
- **GIVEN** l'éditeur d'un round ouvert, avec un problème à corriger
- **WHEN** l'appareil perd le réseau, la page en haut puis défilée jusqu'en bas
- **THEN** dans les deux positions, la pilule s'affiche au-dessus de la barre d'enregistrement, sans recouvrir le message du problème ni le bouton ; tout en bas, elle peut recouvrir le bas du dernier bloc, et les touchers passent au travers

#### Scenario: Passage par l'éditeur hors ligne
- **GIVEN** l'appareil hors ligne, la page Rounds affichée et une copie gardée de `/rounds/new`
- **WHEN** l'utilisateur ouvre la saisie d'un round, puis revient à Rounds
- **THEN** la pilule s'affiche au-dessus de la barre de chaque page, et la région lue par le lecteur d'écran reste la même du début à la fin

#### Scenario: Écran étroit
- **GIVEN** une copie gardée le 30 octobre 2026 à 21 h 04
- **WHEN** l'utilisateur l'ouvre hors ligne à 320 px
- **THEN** la pilule tient dans l'écran avec des marges de 16 px, sur deux lignes s'il le faut, et son texte se lit en entier
