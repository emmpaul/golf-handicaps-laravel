# Spec Delta

## ADDED Requirements

### Requirement: Bloc STATS présent à l'ouverture
Le bloc STATS du joueur choisi SHALL s'afficher en même temps que le reste de la page Handicaps. Il MUST NOT s'insérer ensuite au-dessus de la liste des rounds. L'accès reste celui de la page : sans session du code d'accès, aucune statistique n'est envoyée.

#### Scenario: Ouverture sur une connexion lente
- **GIVEN** Gab a 23 rounds et la connexion est lente
- **WHEN** l'utilisateur ouvre la page Handicaps
- **THEN** le bloc STATS est là dès l'affichage de la page, et la liste des rounds ne se déplace pas ensuite

#### Scenario: Changement de joueur
- **WHEN** l'utilisateur touche l'onglet de Manu
- **THEN** l'historique et les statistiques de Manu arrivent dans la même réponse

#### Scenario: Joueur sans round
- **GIVEN** Sean n'a aucun round
- **WHEN** l'utilisateur ouvre sa page Handicaps
- **THEN** le bloc STATS n'apparaît pas

#### Scenario: Page relue hors ligne
- **GIVEN** la page Handicaps de Gab visitée en ligne
- **WHEN** l'utilisateur la rouvre hors ligne
- **THEN** la copie montre aussi le bloc STATS
