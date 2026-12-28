# Spec Delta

## MODIFIED Requirements

### Requirement: Correction refusée hors vérification
Le système SHALL accepter une correction enregistrée seulement pour un import « Prêt à vérifier » ou en « Échec » qui n'a pas de round. Pour un import inconnu, il SHALL répondre « Import introuvable ». Pour un import en attente, en lecture ou déjà enregistré en round, il MUST refuser sans rien modifier ; l'écran SHALL afficher « Cette carte est déjà enregistrée » quand un round existe, et arrêter la sauvegarde.

#### Scenario: Round déjà enregistré par un autre membre
- **WHEN** Gab enregistre le round d'un import pendant que Manu a encore l'écran de correction de cet import ouvert, puis que Manu modifie une case
- **THEN** la correction de Manu est refusée, son écran affiche « Cette carte est déjà enregistrée », et le round enregistré par Gab ne change pas

#### Scenario: Import en lecture
- **WHEN** une correction est envoyée pour un import « En attente » ou « Lecture en cours »
- **THEN** le système la refuse et l'import ne change pas

#### Scenario: Import inconnu
- **WHEN** une correction est envoyée pour un identifiant qui ne désigne aucun import
- **THEN** le système répond 404 avec « Import introuvable »

#### Scenario: Import supprimé pendant l'envoi
- **GIVEN** l'écran de correction d'un import « Prêt à vérifier » ouvert dans l'onglet A
- **WHEN** l'onglet B supprime l'import après que le serveur a reçu la correction de A, mais avant qu'il l'écrive
- **THEN** le système répond 404 avec « Import introuvable », jamais « Lecture en cours », et l'onglet A affiche « Modifications non enregistrées » et arrête la sauvegarde

### Requirement: Import introuvable
Une adresse d'import dont l'identifiant n'est pas un UUID ou ne désigne aucun import SHALL répondre 404, pour l'écran de correction, la photo, la correction enregistrée, l'enregistrement, la relance de la lecture et la suppression.

#### Scenario: Ancienne adresse numérique
- **WHEN** l'utilisateur ouvre `/imports/12`
- **THEN** le système répond 404

#### Scenario: Écriture sur un identifiant qui n'est pas un UUID
- **GIVEN** une session ouverte
- **WHEN** une demande de suppression, d'enregistrement du round ou de relance de la lecture vise l'import « 12 »
- **THEN** le système répond 404, et aucun import ne change

#### Scenario: Correction sur un identifiant qui n'est pas un UUID
- **GIVEN** une session ouverte
- **WHEN** une correction est envoyée pour l'import « 12 »
- **THEN** le système répond 404 avec « Import introuvable »

#### Scenario: Écriture sans session
- **GIVEN** aucune session ouverte
- **WHEN** un client qui demande du JSON envoie `DELETE /imports/12`
- **THEN** le système répond 401 avec `{ "error": "Session requise" }`
