## ADDED Requirements

### Requirement: Groupes en cartes
Chaque liste ou groupe introduit par un libellé de section SHALL s'afficher dans une carte : fond `oklch(0.185 0.007 260)`, filet de 1 px `oklch(0.29 0.008 260)`, rayon 12 px, ombre de carte. Les lignes d'une carte MUST être séparées par un filet de 1 px `oklch(0.24 0.007 260)`, sans filet avant la première ni après la dernière. La carte tient dans la colonne, marges latérales comprises.

#### Scenario: Classement de l'accueil
- **GIVEN** trois joueurs avec un index
- **WHEN** l'utilisateur ouvre l'accueil à 390 px
- **THEN** les trois lignes du classement « INDEX » sont dans une seule carte de 358 px de large, au fond `oklch(0.185 0.007 260)`, au rayon 12 px, et deux filets `oklch(0.24 0.007 260)` les séparent

#### Scenario: Pages en cartes
- **WHEN** l'utilisateur ouvre tour à tour les Rounds, la page d'un round, Importer, Handicaps, le calcul de l'index, Coups, Joueurs et Parcours
- **THEN** chaque liste sous un libellé de section (rounds, classement net, carte de score, imports, historique, STATS, étapes du calcul, joueurs, parcours) est dans une carte, et aucune ligne de liste n'est posée à même le fond de la page

#### Scenario: Champs dans une carte
- **WHEN** l'utilisateur ouvre l'écran du code, la page Joueurs, l'éditeur d'un round et la page Parcours
- **THEN** chaque champ est posé dans une carte, au fond `oklch(0.215 0.007 260)` et au contour `oklch(0.35 0.01 260)`, un cran au-dessus de la carte qui le porte

#### Scenario: Carte à 320 px
- **WHEN** l'utilisateur ouvre la page d'un round à quatre joueurs à 320 px
- **THEN** la carte de score tient dans la colonne et ni la page ni la carte ne défilent de côté

### Requirement: Carte en avant
Le chiffre principal d'un écran SHALL s'afficher dans une carte en avant : fond `oklch(0.215 0.007 260)` et filet de 1 px `oklch(0.35 0.01 260)`, au même rayon et à la même ombre qu'une carte. Trois cartes en avant exactement : le bloc « DERNIER ROUND » de l'accueil, l'index de la page Handicaps (ou « — » sans index) et l'étape finale de l'index sur la page « Calcul de l'index ».

#### Scenario: Index de la page Handicaps
- **WHEN** l'utilisateur ouvre `/handicaps` sur un joueur avec un index
- **THEN** l'index en Geist Mono 88 px est dans une carte au fond `oklch(0.215 0.007 260)` bordée de `oklch(0.35 0.01 260)`

#### Scenario: Aucune autre carte en avant
- **WHEN** l'utilisateur ouvre la page Rounds
- **THEN** aucune carte n'a le fond `oklch(0.215 0.007 260)` ni le filet `oklch(0.35 0.01 260)`

## MODIFIED Requirements

### Requirement: Palette du design
L'application SHALL utiliser la palette du design, commune à toutes les pages. Chaque couleur, chaque police, chaque rayon et chaque ombre MUST venir d'un token déclaré une seule fois. La couleur destructive reste distincte de la couleur principale et de l'accent ambre.

#### Scenario: Fonds et encres
- **WHEN** une page s'affiche
- **THEN** le fond vaut `oklch(0.13 0.005 260)`, les surfaces `oklch(0.185 0.007 260)`, `oklch(0.215 0.007 260)`, `oklch(0.245 0.008 260)` et `oklch(0.275 0.008 260)`, les filets `oklch(0.24 0.007 260)`, `oklch(0.29 0.008 260)` et `oklch(0.35 0.01 260)`, le texte et le fond du bouton principal `oklch(0.97 0.003 260)`, le texte secondaire et les indications de champ `oklch(0.68 0.01 260)`, le texte d'un bouton bloqué `oklch(0.5 0.01 260)`

#### Scenario: Couleurs porteuses de sens
- **WHEN** une page affiche l'accent, le rouge, l'information et la confirmation
- **THEN** l'accent (bouton Importer, imports à vérifier, premier net, provisoire, case vide) vaut `oklch(0.78 0.16 60)`, le rouge (sous le par, suppression, baisse de forme) `oklch(0.7 0.17 25)`, l'information (lecture en cours, repère IA) `oklch(0.8 0.12 200)` et la confirmation (rating confirmée, moyenne bonne) `oklch(0.8 0.14 145)`

#### Scenario: Palette des joueurs
- **WHEN** le thème déclare les couleurs de joueur
- **THEN** elles valent, dans l'ordre, `oklch(0.72 0.24 145)`, `oklch(0.62 0.22 260)`, `oklch(0.75 0.19 55)`, `oklch(0.72 0.17 200)`, `oklch(0.58 0.26 300)` et `oklch(0.85 0.19 105)`

#### Scenario: Aucune couleur hors des tokens
- **WHEN** un composant ou une page de l'interface contient une couleur écrite en dur (`#1b1b18`, `oklch(…)`, `rgb(…)`, une classe `bg-[#…]`) ou une classe de couleur Tailwind par défaut (`text-gray-500`)
- **THEN** `make test-frontend` échoue en nommant le fichier, ou la classe ne produit aucun style

### Requirement: Rayons, ombre et filets
Chaque coin arrondi SHALL prendre l'un des rayons du design et chaque élément levé l'une des trois ombres du design : carte, flottant, superposé. Chaque ombre MUST porter un liseré clair de 1 px sur son bord haut. Les séparations de liste MUST être des filets de 1 px, plus marqués autour d'une carte qu'entre deux lignes.

#### Scenario: Rayons
- **WHEN** une page affiche une pilule, une feuille, un bouton principal collé en bas, une tuile, une carte, un champ, un sous-total et une case de coups
- **THEN** leurs rayons valent respectivement 999 px, 22 px (coins du haut), 14 px, 14 px (groupe de tuiles), 12 px, 10 px, 8 px et 6 px

#### Scenario: Ombre de carte
- **WHEN** une carte s'affiche
- **THEN** elle porte l'ombre `inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 1px 2px rgba(0, 0, 0, 0.4), 0 8px 24px rgba(0, 0, 0, 0.35)`

#### Scenario: Ombre
- **WHEN** la barre d'onglets, le bouton Importer et un toast s'affichent
- **THEN** chacun porte l'ombre `inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 10px 30px rgba(0, 0, 0, 0.5)`

#### Scenario: Ombre superposée
- **WHEN** la feuille de confirmation, un popover ou le calendrier s'ouvre
- **THEN** il porte l'ombre `inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 0 48px rgba(0, 0, 0, 0.6)`

#### Scenario: Aucune autre ombre
- **WHEN** une page affiche une ligne de liste, un libellé de section, un champ ou un bouton
- **THEN** aucun d'eux ne porte d'ombre

#### Scenario: Filets
- **WHEN** une liste s'affiche dans une carte sous un libellé de section
- **THEN** la carte est bordée de `oklch(0.29 0.008 260)`, le filet entre deux lignes est `oklch(0.24 0.007 260)`, chacun de 1 px, et le libellé ne porte aucun filet

### Requirement: Pastilles d'état
Les états courts (premier net, provisoire, à vérifier, lecture, confirmé, sans rating, échec) SHALL s'afficher en pastille : Geist Mono 500, 10 ou 12 px, en capitales, rayon 999 px, texte dans la couleur de l'état sur un fond de cette couleur à 15 %. Un état neutre prend le texte gris sur la surface `oklch(0.245 0.008 260)`.

#### Scenario: Premier net
- **WHEN** la page d'un round montre le vainqueur net
- **THEN** sa pastille « 1ER » a le texte `oklch(0.78 0.16 60)` sur le fond `oklch(0.78 0.16 60 / 0.15)`

#### Scenario: Parcours sans rating
- **WHEN** la page Parcours montre un parcours sans rating
- **THEN** sa pastille « SANS RATING » a le texte `oklch(0.68 0.01 260)` sur le fond `oklch(0.245 0.008 260)`

### Requirement: Contraste sur le thème sombre
Le texte courant et le texte secondaire MUST garder au moins 4,5:1 avec chacun de leurs fonds (page, surfaces 1 à 4, pastilles), et les marques non textuelles (contour de focus, marque « au-dessus du par ») au moins 3:1 contre le fond de la page. Trois cas exactement en sont exemptés et gardent la valeur du design (décision Q4 du mainteneur) : contour de champ, case à cocher décochée, texte du bouton rouge « Supprimer ». Aucune autre paire MUST NOT passer sous ces seuils.

#### Scenario: Texte secondaire
- **WHEN** une page affiche du texte secondaire `oklch(0.68 0.01 260)` sur le fond de la page, sur la surface `oklch(0.245 0.008 260)` puis sur la surface `oklch(0.275 0.008 260)`
- **THEN** son contraste vaut au moins 4,5:1 dans les trois cas (6,98:1, 5,63:1 et 5,15:1)

#### Scenario: Texte coloré sur une carte
- **WHEN** une carte au fond `oklch(0.185 0.007 260)` affiche l'accent, le rouge, l'information et la confirmation
- **THEN** leurs contrastes valent 8,91:1, 6,47:1, 10,44:1 et 10,48:1

#### Scenario: Contour de champ
- **WHEN** un champ s'affiche dans une carte au fond `oklch(0.185 0.007 260)`
- **THEN** son contour est `oklch(0.35 0.01 260)`, à 1,65:1 contre la carte : exception nommée, sous le seuil de 3:1

#### Scenario: Case à cocher décochée
- **WHEN** la page Coups affiche, dans sa carte, la case d'un joueur non choisi
- **THEN** sa bordure est `oklch(0.4 0.01 260)`, à 2,02:1 contre la carte : exception nommée, sous le seuil de 3:1

#### Scenario: Bouton de suppression
- **WHEN** la feuille de confirmation affiche le bouton « Supprimer » sur le fond `oklch(0.7 0.17 25)`
- **THEN** son texte est blanc (`#FFFFFF`), à 2,88:1 : exception nommée, sous le seuil de 4,5:1

#### Scenario: Aucune autre exception
- **WHEN** le test de contraste parcourt les paires de texte et de marque du thème
- **THEN** seules les trois paires exemptées passent sous leur seuil, et une quatrième paire sous le seuil le fait échouer en la nommant

### Requirement: Couleurs hors des paires de contraste
Cinq gris SHALL rester hors des paires de contraste et MUST NOT servir de texte lisible : `oklch(0.5 0.01 260)` sert seulement à un contrôle désactivé (exempté par WCAG 1.4.3) ou au décor ; `oklch(0.4 0.01 260)`, `oklch(0.33 0.008 260)`, `oklch(0.29 0.008 260)` et `oklch(0.24 0.007 260)` au décor masqué aux lecteurs d'écran, aux filets et traits sans information et, pour les deux premiers, à une marque doublée d'un texte (DO22). Un texte indicatif prend au moins `oklch(0.68 0.01 260)`.

#### Scenario: Indication d'un champ
- **WHEN** le champ « RATING » de la page Parcours affiche son indication « ex. 71,4 » sur la surface `oklch(0.185 0.007 260)`
- **THEN** l'indication est en `oklch(0.68 0.01 260)`, à au moins 4,5:1, et jamais en `oklch(0.5 0.01 260)` ni `oklch(0.4 0.01 260)`

#### Scenario: Marque doublée d'un texte
- **WHEN** la page Handicaps dessine la barre d'un différentiel qui ne compte pas en `oklch(0.33 0.008 260)` et le segment « Double bogey + » en `oklch(0.4 0.01 260)`
- **THEN** l'historique porte « Compte » sur les seuls rounds qui comptent, et la ligne « Double bogey + » écrit son compte et sa part : aucune information ne tient à la seule couleur

#### Scenario: Couleurs hors des paires
- **WHEN** un composant écrit un texte actif, une indication de champ ou une méta en `oklch(0.5 0.01 260)` ou `oklch(0.4 0.01 260)`
- **THEN** `make test-frontend` échoue en nommant le fichier ; seul un contrôle désactivé peut prendre `oklch(0.5 0.01 260)`
