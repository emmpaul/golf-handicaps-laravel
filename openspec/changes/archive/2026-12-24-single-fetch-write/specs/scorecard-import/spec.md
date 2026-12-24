# Spec Delta

## ADDED Requirements

### Requirement: Correction renvoyée après un jeton périmé
Quand le serveur refuse une correction parce que le jeton de sécurité de la page est périmé (419), le système SHALL renouveler le jeton et renvoyer la correction une fois, sans rien demander, même si l'utilisateur vient de passer à une autre page de l'application. Le renvoi MUST porter la dernière modification faite, et l'indicateur MUST rester sur « Enregistrement… » jusqu'à sa réponse. Un refus faute de session (401) MUST NOT être renvoyé.

#### Scenario: Jeton renouvelé
- **GIVEN** l'écran de correction de la carte de référence, dont le jeton est périmé
- **WHEN** l'utilisateur remplace le score 7 de Manu au trou 1 par 6
- **THEN** l'indicateur passe de « Enregistrement… » à « Enregistré » sans montrer d'échec, et après rechargement la case vaut 6

#### Scenario: Modifications suivantes
- **GIVEN** une correction vient d'être enregistrée après le renouvellement du jeton
- **WHEN** l'utilisateur remplace le score de Manu au trou 1 par 5
- **THEN** cette modification est enregistrée à son tour

#### Scenario: Écran quitté juste après la modification
- **GIVEN** l'écran de correction dont le jeton est périmé
- **WHEN** l'utilisateur remplace le score de Manu au trou 1 par 6, puis revient à la liste des imports moins d'une seconde après
- **THEN** la correction est renvoyée avec le jeton renouvelé, sans message, et la case vaut 6 à la réouverture de l'import après cet envoi

#### Scenario: Modification pendant le renouvellement
- **GIVEN** la correction qui porte 6 pour Manu au trou 1 a reçu un 419, et le jeton se renouvelle
- **WHEN** l'utilisateur remplace ce 6 par 5, qu'il reste sur l'écran ou le quitte aussitôt
- **THEN** la correction enregistrée porte 5, et aucun envoi plus tardif ne remet 6

#### Scenario: Round enregistré entre-temps
- **GIVEN** la correction de Manu a reçu un 419, et Gab enregistre le round de cet import avant le renvoi
- **WHEN** le renvoi arrive au serveur
- **THEN** l'écran de Manu affiche « Cette carte est déjà enregistrée », la sauvegarde s'arrête et le round ne change pas

#### Scenario: Session fermée
- **GIVEN** la session du navigateur est fermée et l'écran de correction encore ouvert
- **WHEN** l'utilisateur modifie une case et que le serveur répond 401
- **THEN** l'indicateur affiche « Modifications non enregistrées », le jeton n'est pas renouvelé et rien n'est renvoyé

### Requirement: Jeton encore périmé au second envoi
Si le renvoi d'une correction reçoit lui aussi un 419, l'indicateur SHALL afficher « Modifications non enregistrées » et, tant que l'écran reste ouvert, le système SHALL réessayer 5 s plus tard, comme après une panne du serveur. Le système MUST faire de même si le jeton ne peut pas être renouvelé faute de réponse. Une fois l'écran quitté, rien ne MUST être réessayé.

#### Scenario: Second 419, écran ouvert
- **GIVEN** la correction qui porte 6 pour Manu au trou 1 a reçu un 419
- **WHEN** le renvoi reçoit aussi un 419
- **THEN** l'indicateur affiche « Modifications non enregistrées », les cases restent modifiables, et la correction repart 5 s plus tard ; acceptée, elle fait afficher « Enregistré »

#### Scenario: Second 419, écran quitté
- **GIVEN** l'utilisateur a quitté l'écran juste après sa modification, et la correction a reçu un 419
- **WHEN** le renvoi reçoit aussi un 419
- **THEN** aucun autre envoi ne part

#### Scenario: Réseau perdu pendant le renouvellement
- **GIVEN** la correction a reçu un 419, écran ouvert
- **WHEN** le réseau tombe avant que le jeton soit renouvelé
- **THEN** l'indicateur affiche « Modifications non enregistrées », et la correction repart 5 s plus tard
