# Spec Delta

## MODIFIED Requirements

### Requirement: Focus visible au clavier
Chaque élément interactif (lien, bouton, onglet, champ, case, liste) SHALL montrer, dès qu'il reçoit le focus au clavier et sans fondu, un contour de 2 px en `oklch(0.97 0.003 260)` décalé de 2 px, soit au moins 3:1 contre ce qui l'entoure. Le design ne dessine pas de focus ; ce contour est le seul ajout.

#### Scenario: Tabulation dans la barre d'onglets
- **WHEN** l'utilisateur passe au clavier sur l'onglet « Handicaps »
- **THEN** l'onglet montre le contour de focus dans la même image, sans transition

#### Scenario: Case de l'éditeur de round
- **WHEN** l'utilisateur arrive avec la touche Tab sur la case « Par trou 1 », puis sur une case « Distance » du bloc « Distances » ouvert
- **THEN** chacune montre le contour de 2 px en `oklch(0.97 0.003 260)` décalé de 2 px, et garde sa propre bordure

#### Scenario: Case en erreur
- **GIVEN** une saisie manuelle où l'utilisateur a quitté vide la case « Par trou 1 », marquée en erreur
- **WHEN** il y revient au clavier
- **THEN** elle montre à la fois sa bordure ambre et le contour de focus

#### Scenario: Contrôles dessinés hors des primitives
- **WHEN** l'utilisateur arrive avec la touche Tab sur « Ajouter une ligne » de l'éditeur, sur la carte de score d'un round, sur le lien vers la partie virtuelle de cette page, puis sur un joueur choisi et sur « + Ajouter » de la partie virtuelle
- **THEN** chacun montre le même contour de 2 px, décalé de 2 px

### Requirement: Pastilles d'état
Les états courts (premier net, provisoire, à vérifier, lecture, sans rating, échec) SHALL s'afficher en pastille : Geist Mono 500, 10 ou 12 px, en capitales, rayon 999 px, texte dans la couleur de l'état sur un fond de cette couleur à 15 %. Un état neutre prend le texte gris sur la surface `oklch(0.22 0.006 260)`.

#### Scenario: Premier net
- **WHEN** la page d'un round montre le vainqueur net
- **THEN** sa pastille « 1ER » a le texte `oklch(0.78 0.16 60)` sur le fond `oklch(0.78 0.16 60 / 0.15)`

#### Scenario: Parcours sans rating
- **WHEN** la page Parcours montre un parcours sans rating, « Introuvable sur SGT »
- **THEN** sa pastille a le texte `oklch(0.68 0.01 260)` sur le fond `oklch(0.22 0.006 260)`

#### Scenario: Parcours confirmé
- **WHEN** la page Parcours montre « BETHPAGE BLACK · Red » avec sa rating confirmée 71,4 / 144
- **THEN** sa ligne n'a aucune pastille d'état

### Requirement: Palette du design
L'application SHALL utiliser la palette du design, commune à toutes les pages. Chaque couleur, chaque police, chaque rayon et chaque ombre MUST venir d'un token déclaré une seule fois. La couleur destructive reste distincte de la couleur principale et de l'accent ambre.

#### Scenario: Fonds et encres
- **WHEN** une page s'affiche
- **THEN** le fond vaut `oklch(0.13 0.005 260)`, les surfaces `oklch(0.17 0.006 260)`, `oklch(0.2 0.006 260)` et `oklch(0.22 0.006 260)`, le texte et le fond du bouton principal `oklch(0.97 0.003 260)`, le texte secondaire et les indications de champ `oklch(0.68 0.01 260)`, le texte d'un bouton bloqué `oklch(0.5 0.01 260)`

#### Scenario: Couleurs porteuses de sens
- **WHEN** une page affiche l'accent, le rouge, l'information et la confirmation
- **THEN** l'accent (bouton Importer, imports à vérifier, premier net, provisoire, case vide) vaut `oklch(0.78 0.16 60)`, le rouge (sous le par, suppression, baisse de forme) `oklch(0.7 0.17 25)`, l'information (lecture en cours, repère IA) `oklch(0.8 0.12 200)` et la confirmation (moyenne bonne) `oklch(0.8 0.14 145)`

#### Scenario: Palette des joueurs
- **WHEN** le thème déclare les couleurs de joueur
- **THEN** elles valent, dans l'ordre, `oklch(0.72 0.24 145)`, `oklch(0.62 0.22 260)`, `oklch(0.75 0.19 55)`, `oklch(0.72 0.17 200)`, `oklch(0.58 0.26 300)` et `oklch(0.85 0.19 105)`

#### Scenario: Aucune couleur hors des tokens
- **WHEN** un composant ou une page de l'interface contient une couleur écrite en dur (`#1b1b18`, `oklch(…)`, `rgb(…)`, une classe `bg-[#…]`) ou une classe de couleur Tailwind par défaut (`text-gray-500`)
- **THEN** `make test-frontend` échoue en nommant le fichier, ou la classe ne produit aucun style
