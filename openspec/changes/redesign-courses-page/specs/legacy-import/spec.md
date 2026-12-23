# Spec Delta

## MODIFIED Requirements

### Requirement: Recherches de rating remises en file
La commande SHALL reprendre chaque ligne `course_ratings` avec son statut, sa rating, sa source, son parcours SGT, ses candidats, ses tees lus, son tee proposé et sa note. Après le commit d'un import réel, chaque ligne « Recherche en cours » est remise en file de recherche ; les autres ne le sont pas. L'essai à blanc ne met rien en file.

#### Scenario: Recherche interrompue
- **GIVEN** une base SQLite avec une rating « Recherche en cours » et une « Parcours SGT à choisir » avec deux candidats
- **WHEN** l'import réussit
- **THEN** une seule recherche de rating est en file, pour la première ligne, la seconde garde ses deux candidats sur la page Parcours et le rapport affiche « Recherches de rating remises en file : 1 »

#### Scenario: Rating confirmée
- **GIVEN** une rating SQLite « Confirmé » 71,4 / 144, source `sgt`, sur le parcours du round importé
- **WHEN** l'import réussit
- **THEN** la page Parcours montre ce parcours dans « Confirmés », slope 144 et « Rating 71,4 » et les statistiques recalculées utilisent cette rating
