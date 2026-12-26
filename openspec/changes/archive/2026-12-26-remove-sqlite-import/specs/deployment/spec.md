# Spec Delta

## ADDED Requirements

### Requirement: Aucun import de la base Next
L'application MUST NOT fournir de commande, de page ni de route qui importe une base de l'application Next, ou qui vide les données du groupe pour les remplacer par elle.

#### Scenario: Commande retirée
- **GIVEN** une base qui contient des joueurs et des rounds
- **WHEN** l'opérateur lance `php artisan golf:import-sqlite /tmp/app.db --force`
- **THEN** la commande est inconnue, elle sort avec un code différent de 0, et la base garde les mêmes joueurs et les mêmes rounds

#### Scenario: Commandes proposées à l'opérateur
- **WHEN** l'opérateur liste les commandes `golf` de l'application
- **THEN** aucune ne parle d'import, de SQLite ni de Next

### Requirement: Données de Next gardées avant la suppression du volume
`docs/deployment.md` SHALL décrire, commande par commande, comment garder hors du serveur une copie de la base et des photos de l'application Next, tant que son volume `golf-data` existe. La suppression du volume MUST venir après la vérification de cette copie.

#### Scenario: Volume encore présent
- **GIVEN** le volume `golf-data` sur le serveur, avec une base en mode WAL et des photos
- **WHEN** l'opérateur suit la procédure
- **THEN** il obtient hors du serveur une copie de la base prise par `VACUUM INTO`, dont `integrity_check` vaut `ok`, et toutes les photos, et la procédure ne supprime le volume qu'ensuite

#### Scenario: Volume déjà supprimé
- **GIVEN** un serveur sans volume `golf-data`
- **WHEN** l'opérateur lance la première commande de la procédure
- **THEN** elle n'affiche rien, et la procédure dit qu'il n'y a rien à copier ni à supprimer

#### Scenario: Copie abîmée pendant le transfert
- **GIVEN** une copie sortie du serveur dont une photo diffère de l'original
- **WHEN** l'opérateur vérifie les empreintes
- **THEN** la vérification nomme ce fichier en échec, et la procédure dit de garder le volume et de refaire le transfert

#### Scenario: Copie gardée en privé
- **WHEN** l'opérateur a vérifié la copie sortie du serveur
- **THEN** la procédure lui fait effacer la copie restée sur le serveur, et dit de garder l'autre hors du dépôt et de tout dossier partagé

## REMOVED Requirements

### Requirement: Bascule depuis l'application Next documentée
**Reason**: Le déménagement est fait depuis le 2026-10-29, et la commande d'import qu'il employait est retirée.
**Migration**: L'exigence « Données de Next gardées avant la suppression du volume » couvre ce qui reste à faire de Next.
