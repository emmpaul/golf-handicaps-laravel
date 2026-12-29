# Spec Delta

## MODIFIED Requirements

### Requirement: Joueur relu à chaque changement d'onglet
Sur les pages Handicaps et « Calcul de l'index », toucher l'onglet d'un joueur SHALL relire les joueurs, leur index, leur tendance et leur marque provisoire dans la même réponse que les rounds du joueur choisi. L'index affiché MUST NOT contredire les rounds affichés, même si un round a été enregistré ailleurs depuis l'ouverture de la page. Sans session du code d'accès, la relecture MUST renvoyer vers `/login` sans aucune donnée.

#### Scenario: Round enregistré par un autre membre
- **GIVEN** Sean avec 2 rounds de différentiels 17,0 puis 12,0, et `/handicaps` ouvert sur Gab
- **WHEN** un autre membre enregistre le troisième round de Sean, de différentiel 20,0, puis l'utilisateur touche l'onglet de Sean
- **THEN** la section montre « 10,0 » et « ▼ 4,5 » sans la pastille « PROVISOIRE », au-dessus de « 3 rounds · meilleur différentiel sur 3 − 2,0. » et de trois lignes dont la première donne « 20,0 » et « 10,0 »

#### Scenario: Même cas sur la page de calcul
- **GIVEN** Sean avec 2 rounds de différentiels 17,0 puis 12,0, et `/handicaps/calcul` ouvert sur Gab
- **WHEN** un autre membre enregistre le troisième round de Sean, de différentiel 20,0, puis l'utilisateur touche l'onglet de Sean
- **THEN** l'étape 05 montre « Meilleur différentiel » et « 12,0 », « Ajustement » et « −2,0 », puis « INDEX SEAN » et « 10,0 »

#### Scenario: Premier round d'un joueur
- **GIVEN** Sean sans round, et `/handicaps` ouvert sur Gab
- **WHEN** un autre membre enregistre le premier round de Sean, de différentiel 17,0, puis l'utilisateur touche l'onglet de Sean
- **THEN** la section montre « 17,0 » et la pastille « PROVISOIRE », pas « Pas encore d'index. Un premier round donne un index provisoire. »

#### Scenario: Session fermée entre-temps
- **GIVEN** `/handicaps` ouvert sur Gab, et la session fermée depuis
- **WHEN** l'utilisateur touche l'onglet de Sean
- **THEN** le navigateur affiche `/login`, et la réponse ne contient ni nom de joueur ni index

#### Scenario: Index changé, puis autre joueur choisi
- **GIVEN** Gab à 10,0 avec 3 rounds de différentiels 17,0, 12,0 et 20,0, Manu à 15,8, et `/handicaps` ouvert sur Gab
- **WHEN** un autre membre enregistre le quatrième round de Gab, de différentiel 15,0, puis l'utilisateur touche l'onglet de Gab, lit « 11,0 » et touche l'onglet de Manu
- **THEN** « 11,0 » s'efface, puis « 15,8 » le remplace, et « 10,0 » ne revient à aucun moment à la place de l'index

### Requirement: Échelle du graphique des différentiels
Les hauteurs des barres du graphique des différentiels SHALL se calculer sur les seuls rounds dessinés : 110 px pour le plus grand de leurs différentiels, ou pour 1,0 s'ils sont tous sous 1,0, et une hauteur proportionnelle pour les autres, jamais sous 4 px. Un round trop ancien pour être dessiné MUST NOT changer la hauteur d'une barre.

#### Scenario: Grand différentiel hors du graphique
- **GIVEN** Manu avec 25 rounds : 20,0 au plus récent, 40,0 au 22e plus récent et 10,0 à tous les autres
- **WHEN** l'utilisateur ouvre `/handicaps` sur Manu
- **THEN** le graphique dessine 20 barres : la plus récente fait 110 px et les 19 autres 55 px

#### Scenario: Grand différentiel au 20e round
- **GIVEN** Manu avec 25 rounds : 20,0 au plus récent, 40,0 au 20e plus récent et 10,0 à tous les autres
- **WHEN** l'utilisateur ouvre `/handicaps` sur Manu
- **THEN** la barre la plus ancienne du graphique fait 110 px et la plus récente 55 px

#### Scenario: Seul différentiel sous 1,0
- **GIVEN** Gab avec un seul round, de différentiel 0,5
- **WHEN** l'utilisateur ouvre `/handicaps` sur Gab
- **THEN** sa barre fait 55 px de haut

#### Scenario: Petit différentiel face à un grand
- **GIVEN** Manu avec deux rounds, de différentiels 40,0 puis 0,5
- **WHEN** l'utilisateur ouvre `/handicaps` sur Manu
- **THEN** la barre de 40,0 fait 110 px et celle de 0,5 fait 4 px
