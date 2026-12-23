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
- **WHEN** l'utilisateur touche « Enregistrer » dans l'éditeur et que « Enregistrement du round… » s'affiche
- **THEN** l'indicateur est au-dessus du bouton, et le bouton reste à la même place

#### Scenario: Feuilles de suppression
- **WHEN** l'utilisateur confirme la suppression d'un round, ou celle d'un import, et que l'attente s'affiche
- **THEN** l'indicateur est entre le texte et les boutons, et la feuille, « Supprimer » et « Annuler », dans cet ordre, restent à la même place

#### Scenario: Envoi d'une photo
- **GIVEN** la page Importer avec un import dans la liste
- **WHEN** l'utilisateur choisit une photo et que « Préparation de la photo… » s'affiche
- **THEN** la liste des imports reste à la même place jusqu'à ce que le nouvel import s'y ajoute

#### Scenario: Relance d'une lecture
- **GIVEN** un import en « Échec » suivi d'un autre import
- **WHEN** l'utilisateur touche « Relancer la lecture » et que « Relance de la lecture… » s'affiche
- **THEN** l'import suivant reste à la même place jusqu'à la réponse

#### Scenario: Joueur créé depuis une ligne
- **WHEN** l'utilisateur crée depuis la ligne 1 de l'éditeur un joueur dont le nom existe déjà
- **THEN** la ligne 2 reste à la même place pendant l'attente et à l'arrivée du refus
