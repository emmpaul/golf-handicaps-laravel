# Spec Delta

## ADDED Requirements

### Requirement: Fichier partiel retiré
Chaque passe de sauvegarde SHALL retirer, avant d'écrire la sienne, les fichiers partiels laissés par les sauvegardes interrompues, quelle que soit la cause de l'interruption. Elle MUST NOT toucher aux sauvegardes réussies à ce moment.

#### Scenario: Conteneur tué pendant un dump
- **GIVEN** une sauvegarde réussie, puis le conteneur de sauvegarde tué pendant un dump, qui laisse un fichier partiel
- **WHEN** le conteneur redémarre et finit sa sauvegarde
- **THEN** le volume contient les deux sauvegardes réussies et aucun fichier partiel

#### Scenario: Plusieurs coupures
- **GIVEN** deux fichiers partiels d'horodatages différents
- **WHEN** la passe suivante commence
- **THEN** les deux sont retirés
