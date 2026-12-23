# Spec Delta

## ADDED Requirements

### Requirement: Marge d'un round sur plusieurs lignes
Dans la liste des 20 derniers rounds de l'étape 03, chaque rangée SHALL garder 8 px au moins entre son texte et les filets qui l'entourent, quel que soit le nombre de lignes du parcours.

#### Scenario: Parcours sur plusieurs lignes
- **GIVEN** un round de Gab sur « THE NATIONAL GOLF LINKS OF AMERICA - CHAMPIONSHIP COURSE »
- **WHEN** l'utilisateur ouvre `/handicaps/calcul` sur Gab à 320 px
- **THEN** le parcours tient sur plusieurs lignes, avec 8 px au-dessus de la première et 8 px sous la ligne « ajusté »
