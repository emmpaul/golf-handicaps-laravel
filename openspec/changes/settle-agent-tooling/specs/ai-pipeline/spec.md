# Spec Delta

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

#### Scenario: Disque en lecture seule
- **WHEN** le checkout est sur un disque en lecture seule, que le dossier des exécutions existe déjà ou non
- **THEN** la commande échoue en disant que le verrou ne peut pas être posé, avec son chemin et l'erreur du système

### Requirement: Poste du mainteneur pendant la vérification du navigateur
Quand il vérifie si un navigateur est disponible, le pipeline MUST NOT arrêter Vite, supprimer `public/hot`, ni fermer un navigateur ouvert avant son lancement. Il SHALL fermer alors tout navigateur lancé par `make browser` depuis son lancement, quels qu'en soient l'auteur et le port de débogage. À la fin de l'exécution, succès, arrêt ou interruption compris, il SHALL faire de même.

#### Scenario: Vite et navigateur déjà ouverts
- **GIVEN** le mainteneur a lancé `make dev` et `make browser`
- **WHEN** il lance `make pipeline CHANGE=virtual-match` et que la première session d'apply se prépare
- **THEN** le navigateur est annoncé disponible, Vite répond toujours, `public/hot` existe et ce Chrome reste ouvert

#### Scenario: Aucun navigateur ouvert
- **GIVEN** Chrome est installé et aucun navigateur n'est ouvert sur le port de débogage
- **WHEN** le pipeline vérifie le navigateur
- **THEN** il l'annonce disponible, et le Chrome ouvert pour le savoir est fermé

#### Scenario: Navigateur laissé par une session
- **GIVEN** aucun navigateur n'était ouvert au lancement, et une session a fini sans fermer le sien
- **WHEN** le pipeline vérifie le navigateur avant la session suivante
- **THEN** ce Chrome est fermé, et la session suivante trouve la place libre

#### Scenario: Reprise après une session arrêtée
- **GIVEN** aucun navigateur n'était ouvert au lancement, et une session s'arrête sur une question en laissant le sien ouvert
- **WHEN** le pipeline s'arrête, puis qu'on lance la commande de reprise
- **THEN** ce Chrome est fermé avant la fin de la première commande, et la session reprise trouve la place libre

#### Scenario: Session interrompue pendant la passe navigateur
- **GIVEN** aucun navigateur n'était ouvert au lancement, et une session a ouvert le sien
- **WHEN** on presse Ctrl+C, puis qu'on lance la commande de reprise
- **THEN** ce Chrome est fermé avant la fin de la première commande, et la session reprise trouve la place libre

#### Scenario: Navigateur du mainteneur à la fin de l'exécution
- **GIVEN** le mainteneur a lancé `make browser` avant le pipeline
- **WHEN** l'exécution se termine, par un succès ou par un arrêt
- **THEN** ce Chrome reste ouvert

#### Scenario: Navigateur ouvert par le mainteneur pendant l'exécution
- **GIVEN** aucun navigateur n'était ouvert au lancement
- **WHEN** le mainteneur lance `make browser` pendant l'exécution
- **THEN** ce Chrome est fermé à la vérification suivante ou à la fin de l'exécution

#### Scenario: Navigateur lancé sur un autre port pendant l'exécution
- **GIVEN** aucun navigateur n'était ouvert au lancement, et `CDP_PORT=9444 make browser` a été lancé pendant l'exécution
- **WHEN** le pipeline vérifie le navigateur sur le port 9333, ou que l'exécution se termine
- **THEN** ce Chrome est fermé
