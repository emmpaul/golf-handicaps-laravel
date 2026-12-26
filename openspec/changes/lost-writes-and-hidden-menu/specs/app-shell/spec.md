# Spec Delta

## ADDED Requirements

### Requirement: Liste au-dessus de la barre d'onglets
Une liste ou un calendrier ouvert par un bouton SHALL s'afficher au-dessus de la barre d'onglets et du bouton Importer. Aucune partie visible de la liste MUST NOT être recouverte par la barre. Une feuille de confirmation et un message éphémère restent au-dessus de la liste.

#### Scenario: Liste d'ajout de la partie virtuelle
- **GIVEN** la page Partie virtuelle sans aucun choix, sur un écran de 390 px sur 667 px, avec assez de joueurs-rounds pour que la liste descende jusqu'à la barre d'onglets
- **WHEN** l'utilisateur touche « + Ajouter » puis touche le dernier joueur-round visible, à la hauteur de la barre
- **THEN** ce joueur-round est ajouté à la partie, et aucun onglet ne s'ouvre
