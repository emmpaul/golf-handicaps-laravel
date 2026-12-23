# Spec Delta

## ADDED Requirements

### Requirement: Zone de toucher plus grande que le dessin
Un lien ou un bouton dessiné à moins de 44 px de haut SHALL répondre au toucher sur 44 px de haut, et sur 44 px de large au moins, sans changer de taille à l'écran. Deux zones voisines MUST NOT se recouvrir. Un lien au milieu d'une phrase n'est pas visé.

#### Scenario: Retrait d'un alias
- **GIVEN** la croix de l'alias « MANU », dessinée dans 24 px
- **WHEN** l'utilisateur touche 18 px au-dessus du centre de la croix
- **THEN** l'alias est retiré

#### Scenario: Alias sur deux rangées
- **GIVEN** un joueur dont les alias occupent deux rangées à 320 px
- **WHEN** l'utilisateur touche entre deux croix placées l'une sous l'autre
- **THEN** seule la croix la plus proche répond

#### Scenario: « Modifier » sous les alias
- **GIVEN** un joueur dont les alias prennent toute la largeur à 320 px, « Modifier » passé à la ligne sous une croix
- **WHEN** l'utilisateur touche entre cette croix et « Modifier »
- **THEN** seul l'élément le plus proche répond

#### Scenario: Liens d'un parcours
- **WHEN** la page Parcours s'affiche à 390 px
- **THEN** « Relancer la recherche », « Retirer la rating » et « Carte SGT » restent dessinés sur 40 px et répondent sur 44 px

#### Scenario: Liens de rating et « Modifier »
- **WHEN** l'utilisateur touche 20 px sous le centre de « Modifier » d'un joueur, du lien de rating de la page Coups ou de celui de la page d'un round
- **THEN** l'élément visé répond

### Requirement: Gestes du système sur les contrôles
Un double toucher sur un lien, un bouton, un champ ou une case MUST NOT zoomer la page. Un appui long sur un bouton, un onglet de la barre ou une case MUST NOT sélectionner son texte. Le zoom à deux doigts et la sélection du contenu (noms, parcours, scores, messages d'erreur) restent possibles. Les effets de survol MUST NOT s'appliquer à un écran tactile.

#### Scenario: Deux touchers rapides
- **WHEN** l'utilisateur touche deux fois de suite la flèche du mois précédent du calendrier
- **THEN** le calendrier recule de deux mois et la page ne zoome pas

#### Scenario: Appui long sur un bouton
- **WHEN** l'utilisateur garde le doigt sur « Modifier » d'un joueur
- **THEN** le mot n'est pas sélectionné

#### Scenario: Contenu copiable
- **WHEN** l'utilisateur garde le doigt sur le titre d'un round
- **THEN** le nom du parcours peut être sélectionné et copié

#### Scenario: Zoom à deux doigts
- **WHEN** l'utilisateur écarte deux doigts sur la carte de score
- **THEN** la page zoome

#### Scenario: Tuile touchée
- **WHEN** l'utilisateur touche « Choisir une photo » sur un téléphone, puis revient sans choisir
- **THEN** la tuile a son fond de repos

### Requirement: Saisie des noms sans correction automatique
Les champs d'un nom de joueur, d'un alias, d'un parcours et de tees SHALL demander au clavier du téléphone de ne pas corriger ni souligner le texte.

#### Scenario: Nom absent du dictionnaire
- **WHEN** l'utilisateur tape « Manu » puis une espace dans « Nouveau joueur » sur iPhone
- **THEN** le champ contient toujours « Manu »

### Requirement: Largeur de page stable sur ordinateur
Avec une barre de défilement toujours visible, la colonne de la page SHALL garder la même position horizontale, que la page défile ou non et qu'une feuille soit ouverte ou non.

#### Scenario: Page courte puis longue
- **GIVEN** un ordinateur dont les barres de défilement sont toujours visibles, à 1440 px
- **WHEN** l'utilisateur passe de la page Coups, sans défilement, à la page Parcours, puis ouvre une feuille de suppression depuis un round
- **THEN** le bord gauche de la colonne ne bouge pas
