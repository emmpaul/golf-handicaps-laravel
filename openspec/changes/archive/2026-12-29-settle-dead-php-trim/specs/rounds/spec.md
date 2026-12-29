# Spec Delta

## MODIFIED Requirements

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
