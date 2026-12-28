## ADDED Requirements

### Requirement: Fragment d'adresse ignoré
Le système SHALL ignorer le fragment d'une adresse (`#x` dans `/rounds#x`) pour reconnaître la page affichée. L'onglet touché sur la page même de sa section, ouverte avec un fragment, MUST remonter la page par un défilement doux, sans la redemander au serveur. L'entrée de page MUST NOT se rejouer quand seul le fragment de l'adresse change.

#### Scenario: Onglet touché sur sa page ouverte avec un fragment
- **GIVEN** `/rounds#x` ouvert par une adresse tapée, et la page défilée vers le bas
- **WHEN** l'utilisateur touche l'onglet « Rounds »
- **THEN** la page remonte en haut par un défilement doux, aucune requête ne part vers `/rounds`, l'entrée de page ne se rejoue pas et l'adresse reste `/rounds#x`

#### Scenario: Sous-page ouverte avec un fragment
- **GIVEN** la page d'un round ouverte à `/rounds/0190a6b2-7c3e-7000-8000-000000000001#x`
- **WHEN** l'utilisateur touche l'onglet « Rounds »
- **THEN** la liste des rounds s'ouvre à `/rounds`

#### Scenario: Pas de préchargement de la page ouverte avec un fragment
- **WHEN** l'utilisateur ouvre `/players#x`
- **THEN** aucune requête de préchargement ne vise `/players`, et les pages des autres onglets et du bouton Importer sont préchargées

#### Scenario: Joueur choisi depuis une adresse avec un fragment
- **GIVEN** `/handicaps#x` ouvert sur Gab
- **WHEN** l'utilisateur touche l'onglet de Manu
- **THEN** la section de Manu s'affiche sans que l'entrée de page se rejoue
