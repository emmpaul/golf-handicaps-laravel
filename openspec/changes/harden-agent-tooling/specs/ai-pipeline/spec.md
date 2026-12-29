# Spec Delta

## ADDED Requirements

### Requirement: Poste du mainteneur pendant la vérification du navigateur
Quand il vérifie si un navigateur est disponible, le pipeline MUST NOT arrêter Vite, supprimer `public/hot`, ni fermer un navigateur ouvert avant son lancement. Il SHALL fermer le navigateur que cette vérification a ouvert, ou qu'une session a laissé ouvert.

#### Scenario: Vite et navigateur déjà ouverts
- **GIVEN** le mainteneur a lancé `make dev` et `make browser`
- **WHEN** il lance `make pipeline CHANGE=virtual-match` et que la première session d'apply se prépare
- **THEN** le navigateur est annoncé disponible, Vite répond toujours, `public/hot` existe et ce Chrome reste ouvert

#### Scenario: Aucun navigateur ouvert
- **GIVEN** Chrome est installé et aucun navigateur n'est ouvert sur le port de débogage
- **WHEN** le pipeline vérifie le navigateur
- **THEN** il l'annonce disponible, et le Chrome ouvert pour le savoir est fermé

#### Scenario: Navigateur laissé par une session
- **GIVEN** aucun navigateur n'était ouvert au lancement, et une session s'est arrêtée sans fermer le sien
- **WHEN** le pipeline vérifie le navigateur avant la session suivante
- **THEN** ce Chrome est fermé, et la session suivante trouve la place libre

## MODIFIED Requirements

### Requirement: Une seule exécution à la fois
Le pipeline SHALL refuser de démarrer pendant qu'une autre exécution tourne dans le même checkout. Le verrou d'un processus disparu, ou libéré pendant qu'on le prend, MUST NOT bloquer une nouvelle exécution. Un verrou que le disque refuse de poser MUST arrêter la commande avec un message qui le dit et en donne la cause.

#### Scenario: Deuxième lancement
- **WHEN** une exécution tourne et qu'on en lance une autre
- **THEN** la seconde échoue en nommant le changement en cours, et la première continue

#### Scenario: Processus disparu
- **GIVEN** l'exécution précédente a été tuée
- **WHEN** on relance la commande
- **THEN** elle démarre

#### Scenario: Verrou libéré au même moment
- **GIVEN** une exécution se termine
- **WHEN** une autre trouve son verrou posé, et que ce verrou est libéré avant qu'elle ne l'écarte
- **THEN** la seconde démarre et tient le verrou

#### Scenario: Disque sans liens physiques
- **WHEN** le checkout est sur un disque qui refuse les liens physiques
- **THEN** la commande échoue en disant que le verrou ne peut pas être posé, avec son chemin et l'erreur du système
