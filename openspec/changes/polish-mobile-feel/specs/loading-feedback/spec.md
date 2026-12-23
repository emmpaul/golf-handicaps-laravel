# Spec Delta

## ADDED Requirements

### Requirement: Attente et refus sans décalage
L'indicateur d'attente d'un envoi et le refus d'une ligne qui lui répond SHALL s'afficher dans une place réservée. Leur arrivée et leur départ MUST NOT déplacer un bouton, un champ ou une ligne déjà affichés. Pendant l'attente, l'ancien refus n'est plus affiché. Un refus de plusieurs lignes, ou deux refus à la fois, s'affichent en entier et peuvent agrandir cette place.

#### Scenario: Ajout d'un joueur
- **GIVEN** la page Joueurs à 390 px, avec Gab en première ligne
- **WHEN** l'utilisateur ajoute « gab », que « Enregistrement du joueur… » s'affiche, puis « Ce joueur existe déjà »
- **THEN** « Ajouter » et la ligne de Gab restent à la même place du début à la fin

#### Scenario: Code incorrect
- **WHEN** l'utilisateur entre un code faux et que « Code incorrect » s'affiche
- **THEN** le bouton « Entrer » reste à la même place

#### Scenario: Rating refusée
- **GIVEN** « BETHPAGE BLACK / Red » avec une rating, donc « Retirer la rating » sous la saisie
- **WHEN** l'utilisateur enregistre une rating refusée par le serveur
- **THEN** « Retirer la rating » et le parcours suivant restent à la même place pendant l'attente et à l'arrivée du refus

#### Scenario: Enregistrement d'un round
- **GIVEN** l'éditeur d'un round sans problème, défilé au milieu de la page, puis jusqu'en bas
- **WHEN** l'utilisateur touche « Enregistrer » et que « Enregistrement du round… » s'affiche
- **THEN** dans les deux positions, l'indicateur est au-dessus du bouton, et le bouton reste à la même place

#### Scenario: Feuilles de suppression
- **WHEN** l'utilisateur confirme la suppression d'un round, ou celle d'un import, et que l'attente s'affiche
- **THEN** l'indicateur est entre le texte et les boutons, et la feuille, « Supprimer » et « Annuler », dans cet ordre, restent à la même place

#### Scenario: Envoi d'une photo
- **GIVEN** la page Importer avec un import dans la liste
- **WHEN** l'utilisateur choisit une photo et que « Préparation de la photo… » s'affiche
- **THEN** la liste des imports reste à la même place jusqu'à ce que le nouvel import s'y ajoute

#### Scenario: Envoi des photos en attente
- **GIVEN** la page Importer avec deux photos en attente d'envoi et un import dans la liste
- **WHEN** le réseau revient et que « Envoi de 2 photos… » s'affiche
- **THEN** les deux photos et la liste des imports restent à la même place jusqu'à ce qu'une photo quitte la section

#### Scenario: Relance d'une lecture
- **GIVEN** un import en « Échec » suivi d'un autre import
- **WHEN** l'utilisateur touche « Relancer la lecture » et que « Relance de la lecture… » s'affiche
- **THEN** l'import suivant reste à la même place jusqu'à la réponse

#### Scenario: Joueur créé depuis une ligne
- **WHEN** l'utilisateur crée depuis la ligne 1 de l'éditeur un joueur dont le nom existe déjà
- **THEN** la ligne 2 reste à la même place pendant l'attente et à l'arrivée du refus

#### Scenario: Sauvegarde automatique d'une correction
- **GIVEN** l'écran de vérification d'un import lu par l'IA, à 390 px, puis à 320 px
- **WHEN** l'utilisateur corrige une case, et que l'état passe de vide à « Enregistrement… », puis à « Enregistré » ou à « Modifications non enregistrées »
- **THEN** les champs, les lignes et la grille restent à la même place, nouveaux essais compris

#### Scenario: Problème apparu pendant l'enregistrement
- **GIVEN** « Enregistrement du round… » affiché au-dessus du bouton
- **WHEN** l'utilisateur vide une case avant la réponse
- **THEN** l'attente reste affichée seule et le bouton à la même place ; si l'éditeur reste ouvert, « Case vide » s'affiche à la fin de l'attente

## MODIFIED Requirements

### Requirement: Indicateur d'attente
Pendant toute attente déclenchée par l'utilisateur ou suivie à l'écran, le système SHALL afficher un indicateur composé d'un motif animé et d'un texte court qui dit ce qui se passe et finit par « … ». Le texte MUST être annoncé aux lecteurs d'écran sans interrompre la saisie ; le motif MUST être ignoré par eux. L'indicateur SHALL disparaître dès la fin de l'attente.

#### Scenario: Attente en cours
- **WHEN** une action affiche l'attente « Enregistrement du joueur… »
- **THEN** l'écran montre le motif animé et le texte « Enregistrement du joueur… », et le lecteur d'écran annonce ce texte une fois, poliment, sans lire le motif

#### Scenario: Fin de l'attente
- **WHEN** l'attente se termine
- **THEN** le motif et le texte disparaissent, et leur départ seul ne déplace rien : la place réservée reste tant que l'élément qui la porte est affiché. Une réponse qui retire cet élément (formulaire refermé, import qui quitte « Échec », photo envoyée) peut déplacer la suite

#### Scenario: Attente annoncée dès son début
- **WHEN** une attente commence dans une zone de la page qui n'affichait rien
- **THEN** le lecteur d'écran annonce le texte, parce que la région annoncée existait déjà avant l'attente
