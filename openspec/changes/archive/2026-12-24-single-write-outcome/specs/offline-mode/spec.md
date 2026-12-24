# Spec Delta

## MODIFIED Requirements

### Requirement: Écritures hors ligne refusées
Sans réseau, toute écriture autre que l'envoi d'une photo (saisie ou modification d'un round, suppression, joueurs, alias, ratings, correction d'un import, relance d'une lecture) SHALL échouer avec le message éphémère « Hors ligne : rien n'a été envoyé. ». Le formulaire MUST garder ce qui a été saisi, et rien ne MUST être gardé pour un envoi plus tard.

#### Scenario: Round saisi hors ligne
- **GIVEN** l'utilisateur a rempli une carte sur `/rounds/new` puis perdu le réseau
- **WHEN** il touche « Enregistrer »
- **THEN** le message « Hors ligne : rien n'a été envoyé. » s'affiche, la carte remplie reste à l'écran, et aucun round n'est créé au retour du réseau

#### Scenario: Nouveau joueur saisi hors ligne depuis l'éditeur
- **GIVEN** « Nouveau joueur… » choisi sur la ligne 1 de `/rounds/new`, « Julien » tapé, puis le réseau perdu
- **WHEN** l'utilisateur touche « Créer »
- **THEN** le message « Hors ligne : rien n'a été envoyé. » s'affiche, le formulaire reste ouvert avec « Julien », et « Créer » est de nouveau actif ; au retour du réseau, rien ne part tant que l'utilisateur ne touche pas « Créer »
