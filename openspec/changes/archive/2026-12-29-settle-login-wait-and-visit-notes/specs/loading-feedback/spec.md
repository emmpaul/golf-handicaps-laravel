# Spec Delta

## MODIFIED Requirements

### Requirement: Attente de l'ouverture de session
Pendant l'envoi du code d'accès, la page de saisie SHALL afficher l'indicateur d'attente avec le texte « Connexion… », et le bouton « Entrer » MUST être désactivé jusqu'à la réponse ou à l'échec de l'envoi. Le champ « Code d'accès » MUST être marqué invalide et décrit par le refus seulement tant que ce refus est affiché, donc jamais pendant l'attente.

#### Scenario: Ouverture de session en cours
- **WHEN** l'utilisateur saisit le code et appuie sur « Entrer » et que la réponse n'est pas arrivée
- **THEN** l'écran affiche « Connexion… » et le bouton « Entrer » est désactivé

#### Scenario: Réponse arrivée
- **WHEN** la réponse à un code faux arrive
- **THEN** « Connexion… » disparaît, « Code incorrect » s'affiche et le bouton « Entrer » est de nouveau actif

#### Scenario: Nouvel envoi après un refus
- **GIVEN** « Code incorrect » affiché sous le champ, que les lecteurs d'écran lisent comme invalide et décrit par « Code incorrect »
- **WHEN** l'utilisateur envoie un autre code et que la réponse n'est pas arrivée
- **THEN** « Connexion… » remplace « Code incorrect », et le champ n'est ni marqué invalide ni relié à une description

#### Scenario: Second refus
- **GIVEN** un second code faux en cours d'envoi après un premier refus
- **WHEN** la réponse arrive
- **THEN** « Code incorrect » s'affiche de nouveau, et le champ est marqué invalide et décrit par ce message

#### Scenario: Envoi sans réponse après un refus
- **GIVEN** « Code incorrect » affiché, puis un autre code en cours d'envoi
- **WHEN** le réseau tombe avant la réponse
- **THEN** « Connexion… » disparaît, « Code incorrect » s'affiche de nouveau, le champ est marqué invalide et décrit par ce message, et « Entrer » est de nouveau actif

#### Scenario: Premier envoi sans réponse
- **GIVEN** la page de saisie sans refus affiché, puis un code en cours d'envoi
- **WHEN** le réseau tombe avant la réponse
- **THEN** « Connexion… » disparaît, aucun refus ne s'affiche, le champ n'est ni marqué invalide ni relié à une description, et « Entrer » est de nouveau actif
