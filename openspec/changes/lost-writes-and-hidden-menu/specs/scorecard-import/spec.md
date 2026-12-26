# Spec Delta

## ADDED Requirements

### Requirement: Photo non écrite par le serveur
Quand le serveur ne réussit pas à écrire la photo d'une carte, il MUST répondre par une erreur du serveur, sans créer d'import ni lancer de lecture, et journaliser l'échec. L'appareil SHALL garder la photo en attente d'envoi.

#### Scenario: Disque plein
- **GIVEN** le serveur ne peut plus écrire de photo
- **WHEN** le téléphone envoie la photo de la carte de référence
- **THEN** le serveur répond par une erreur 500, aucun import n'est créé, aucune lecture n'est mise en file, et la photo reste « En attente d'envoi » sur le téléphone

#### Scenario: Envoi suivant réussi
- **GIVEN** une photo que le serveur n'a pas pu écrire
- **WHEN** le serveur peut de nouveau écrire et que le téléphone renvoie la photo avec la même clé
- **THEN** un seul import est créé, avec sa photo

### Requirement: Retour à la valeur enregistrée
Quand l'utilisateur remet la dernière valeur enregistrée pendant qu'une correction est en cours d'envoi, ou après un envoi échoué, le système SHALL envoyer cette valeur. « Enregistré » MUST NOT rester affiché tant que le serveur garde une autre valeur que l'écran.

#### Scenario: Valeur remise pendant l'envoi
- **GIVEN** l'import de la carte de référence, où Manu a 7 au trou 1
- **WHEN** l'utilisateur remplace 7 par 6, puis remet 7 pendant l'envoi du 6, et que le serveur accepte le 6
- **THEN** une seconde correction part avec 7, et l'import rouvert affiche 7

#### Scenario: Écran quitté juste après
- **GIVEN** l'envoi du 6 est en cours
- **WHEN** l'utilisateur remet 7 puis quitte l'écran moins d'une seconde après
- **THEN** la correction part tout de suite avec 7

#### Scenario: Valeur remise après un échec
- **GIVEN** l'envoi du 6 a échoué, et le serveur a pu le recevoir sans que sa réponse revienne
- **WHEN** l'utilisateur remet 7
- **THEN** une correction part avec 7, et l'indicateur finit sur « Enregistré »

### Requirement: Base locale rouverte
Quand la base locale de l'appareil n'a pas pu s'ouvrir ou a été fermée par le navigateur, la file des photos SHALL la rouvrir à l'essai suivant, sans rechargement de l'application. Les photos déjà gardées MUST rester en attente d'envoi.

#### Scenario: Ouverture ratée une fois
- **GIVEN** la base locale n'a pas pu s'ouvrir, et l'écran affiche « Photo non gardée sur le téléphone. Réessaie. »
- **WHEN** l'utilisateur reprend la photo
- **THEN** la photo est gardée

#### Scenario: Base fermée en arrière-plan
- **GIVEN** une photo est en attente d'envoi, et le navigateur a fermé la base locale pendant que l'application était en arrière-plan
- **WHEN** l'utilisateur revient à l'application et prend une autre photo
- **THEN** les deux photos sont gardées, la plus ancienne en premier
