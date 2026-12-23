# Spec Delta

## ADDED Requirements

### Requirement: Sauvegarde des données locales
`make data-save` SHALL copier la base de développement et les photos sous `reports/`, ignoré par git, avec des droits réservés à l'utilisateur. S'il reste une sauvegarde non restaurée, la commande MUST échouer sans y toucher. Une sauvegarde interrompue ne compte pas comme une sauvegarde.

#### Scenario: Sauvegarde simple
- **WHEN** on lance `make data-save` avec 40 rounds et 12 photos
- **THEN** la commande affiche l'emplacement de la sauvegarde, et la base comme les photos restent inchangées

#### Scenario: Sauvegarde déjà en attente
- **GIVEN** `make data-save` a déjà tourné sans restauration
- **WHEN** on le relance
- **THEN** la commande échoue, indique `make data-restore`, et la première sauvegarde est intacte

### Requirement: Restauration des données locales
`make data-restore` SHALL remettre la base et les photos telles que sauvegardées, schéma compris, même si des migrations ont ajouté des tables depuis. Si elle échoue, la base MUST rester dans l'état d'avant la commande et la sauvegarde rester disponible.

#### Scenario: Après une démonstration
- **GIVEN** une sauvegarde de 40 rounds et 12 photos, puis `make demo`
- **WHEN** on lance `make data-restore`
- **THEN** la base contient les 40 rounds, les 12 photos sont là, celles de la démonstration n'y sont plus, et une nouvelle sauvegarde redevient possible

#### Scenario: Table ajoutée entre-temps
- **GIVEN** une migration a créé une table liée à `rounds` après la sauvegarde
- **WHEN** on lance `make data-restore`
- **THEN** la restauration réussit et cette table n'existe plus

#### Scenario: Aucune sauvegarde
- **WHEN** aucune sauvegarde n'attend
- **THEN** la commande échoue en le disant, et les données restent inchangées
