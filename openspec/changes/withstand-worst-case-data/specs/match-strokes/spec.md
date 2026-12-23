# Spec Delta

## ADDED Requirements

### Requirement: Noms longs au choix des joueurs
Dès 320 px, dans la liste « JOUEURS · 2 À 4 » de la page Coups, l'index de chaque joueur, ou « pas encore d'index », SHALL rester entier à droite de sa ligne. Un nom trop long se coupe par « … ».

#### Scenario: Un nom long dans le groupe
- **GIVEN** Maximilien Deschênes-Charbonneau de la Durantaye à 36,0, Manu à 17,4 et Jo sans index
- **WHEN** l'utilisateur ouvre `/strokes` à 390 puis 320 px
- **THEN** « Index 36,0 », « Index 17,4 » et « pas encore d'index » sont entiers au bord droit de la colonne, et le nom de Maximilien finit par « … »
