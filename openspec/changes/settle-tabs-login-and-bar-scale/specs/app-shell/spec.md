# Spec Delta

## MODIFIED Requirements

### Requirement: Fragment d'adresse ignoré
Le système SHALL ignorer le fragment d'une adresse (`#x` dans `/rounds#x`) pour reconnaître l'onglet courant, la page à ne pas précharger, l'accueil dans la rangée du haut et le changement de page qui joue l'entrée, que la page ait été ouverte avec ce fragment, qu'il ait été ajouté ensuite ou que l'historique du navigateur y ramène. L'onglet touché sur sa propre page MUST la remonter par un défilement doux, sans requête. L'entrée de page MUST NOT se rejouer quand seul le fragment change.

#### Scenario: Onglet touché sur sa page ouverte avec un fragment
- **GIVEN** `/rounds#x` ouvert par une adresse tapée, et la page défilée vers le bas
- **WHEN** l'utilisateur touche l'onglet « Rounds »
- **THEN** la page remonte en haut par un défilement doux, aucune requête ne part vers `/rounds`, l'entrée de page ne se rejoue pas et l'adresse reste `/rounds#x`

#### Scenario: Fragment tapé puis historique
- **GIVEN** `/rounds` ouvert, puis `#x` ajouté à la main dans l'adresse
- **WHEN** l'utilisateur revient en arrière, puis avance
- **THEN** l'onglet « Rounds » reste courant, l'entrée de page ne se rejoue pas, et toucher l'onglet remonte la page sans requête vers `/rounds`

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

#### Scenario: Retour à une page ouverte avec un fragment
- **GIVEN** `/rounds#x` ouvert par une adresse tapée, l'onglet « Joueurs » touché, puis l'utilisateur revenu en arrière et la page défilée vers le bas
- **WHEN** l'utilisateur touche l'onglet « Rounds »
- **THEN** la page remonte en haut par un défilement doux, aucune requête ne part vers `/rounds` et l'adresse reste `/rounds#x`

#### Scenario: Accueil rendu par l'historique
- **GIVEN** l'accueil `/` ouvert, puis `#x` ajouté à la main dans l'adresse
- **WHEN** l'utilisateur revient en arrière, puis avance
- **THEN** « Golf » s'affiche dans la rangée du haut sans être un lien
