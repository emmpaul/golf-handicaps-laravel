# Spec Delta

## ADDED Requirements

### Requirement: Message hors ligne réservé aux écritures
« Hors ligne : rien n'a été envoyé. » SHALL s'afficher seulement quand une écriture échoue faute de réseau. Une lecture qui échoue pendant qu'une écriture attend sa réponse (rafraîchissement d'une liste, page préchargée) MUST NOT l'afficher ni changer l'issue de l'écriture.

#### Scenario: Lecture ratée pendant une écriture réussie
- **GIVEN** la suppression d'un import confirmée sur l'écran Importer, sans réponse, pendant que la liste des imports se rafraîchit
- **WHEN** le rafraîchissement échoue faute de réseau, puis que le serveur accepte la suppression
- **THEN** « Hors ligne : rien n'a été envoyé. » ne s'affiche pas, et l'import disparaît de la liste

#### Scenario: Lecture puis écriture ratées
- **GIVEN** la même suppression sans réponse
- **WHEN** le rafraîchissement échoue faute de réseau, puis la suppression échoue à son tour
- **THEN** « Hors ligne : rien n'a été envoyé. » s'affiche une fois, à l'échec de la suppression

#### Scenario: Même adresse pour la lecture et l'écriture
- **GIVEN** l'ajout du joueur « Julien » envoyé à `/players`, sans réponse
- **WHEN** une lecture de `/players` échoue faute de réseau
- **THEN** « Hors ligne : rien n'a été envoyé. » ne s'affiche pas
