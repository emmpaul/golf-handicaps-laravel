# Spec Delta

## ADDED Requirements

### Requirement: Une relance ou une suppression à la fois
Dans la liste des imports, pendant une relance ou une suppression, « Relancer la lecture » et « Supprimer » MUST être désactivés sur tous les imports, ainsi que les autres actions de l'import concerné. Sur les autres imports, « Vérifier », « Ouvrir l'écran de correction vide » et « Voir le round » SHALL rester actifs, comme l'envoi de photos. Cette attente finit à la réponse, ou quand l'envoi échoue.

#### Scenario: Deux imports en échec
- **GIVEN** deux imports en « Échec » et un import enregistré
- **WHEN** l'utilisateur touche « Relancer la lecture » sur le premier et que la réponse n'est pas arrivée
- **THEN** « Relancer la lecture » et « Supprimer » sont désactivés sur les deux imports en « Échec », « Ouvrir l'écran de correction vide » reste actif sur le second, et « Voir le round » sur l'import enregistré

#### Scenario: Feuille refermée pendant la suppression
- **GIVEN** la suppression d'un import « Prêt à vérifier » confirmée, sans réponse
- **WHEN** l'utilisateur referme la feuille en touchant le voile
- **THEN** « Vérifier » de cet import est désactivé, ainsi que « Relancer la lecture » et « Supprimer » de tous les imports

#### Scenario: Photo choisie pendant une relance
- **GIVEN** une relance sans réponse, avec du réseau
- **WHEN** l'utilisateur veut envoyer la carte suivante
- **THEN** les tuiles d'envoi sont actives, et la photo choisie part sans interrompre la relance

#### Scenario: Suppression sans réponse du serveur
- **GIVEN** la suppression d'un import confirmée, sans réponse
- **WHEN** le réseau tombe et que l'envoi échoue
- **THEN** la feuille reste ouverte avec « Supprimer » et « Annuler » actifs, et les actions de tous les imports redeviennent actives

#### Scenario: Suppression refusée
- **GIVEN** la suppression confirmée d'un import dont la lecture vient de commencer
- **WHEN** le serveur refuse avec « Lecture en cours »
- **THEN** la feuille se referme, le message s'affiche, et les actions des autres imports redeviennent actives
