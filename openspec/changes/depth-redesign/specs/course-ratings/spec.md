## MODIFIED Requirements

### Requirement: Recherche SGT dans le bloc d'un parcours
Entre la pastille de rating et la saisie, le bloc d'un parcours SHALL montrer dans le style du design tout ce que la recherche sur Simulator Golf Tour a trouvé (spec ci-dessus, « Statuts de la recherche » et « Parcours SGT et proposition sur la page Parcours ») : statut en pastille d'état et note, parcours SGT et ses liens, proposition, tees lus ou candidats et leurs actions.

#### Scenario: Couleur des statuts
- **WHEN** la page Parcours affiche les statuts de recherche
- **THEN** « Recherche en cours » est en `oklch(0.8 0.12 200)` ; « Proposition à confirmer », « Parcours SGT à choisir » et « Tee à choisir » en ambre `oklch(0.78 0.16 60)` ; « Recherche échouée » en `oklch(0.7 0.17 25)` ; « Saisie manuelle » et « Introuvable sur SGT » en pastille neutre ; la note suit en Geist 400, 13 px, gris

#### Scenario: Parcours SGT et liens
- **GIVEN** un parcours SGT retenu
- **WHEN** le bloc s'affiche à 390 px
- **THEN** « SGT : {nom} » est en Geist 500, 14 px, son lieu en gris, et « Carte SGT » et « The Course View » sont des liens soulignés, Geist 500, 13 px, gris, de 40 px de haut

#### Scenario: Lignes de choix
- **GIVEN** des tees lus ou des candidats SGT
- **WHEN** le bloc s'affiche à 390 px
- **THEN** chaque tee ou candidat occupe une ligne de 52 px séparée par un filet `oklch(0.24 0.007 260)`, avec un bouton à contour de 44 px

#### Scenario: Proposition à confirmer
- **GIVEN** la recherche de « BETHPAGE BLACK / Red » aboutie sur le parcours SGT 30, sans rating
- **WHEN** l'utilisateur ouvre `/courses` à 390 px
- **THEN** le bloc montre la pastille « SANS RATING », la pastille ambre « Proposition à confirmer », « SGT : Bethpage Black » et « Farmingdale, NY », les liens « Carte SGT » et « The Course View », puis « Proposition : tee Red, 71,4 / 144 » et le bouton à contour « Confirmer » de 44 px, au-dessus de la saisie

#### Scenario: Recherche en cours
- **GIVEN** « CALANOVA GOLF CLUB / Yellow » en « Recherche en cours »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** le bloc montre la pastille « Recherche en cours », texte `oklch(0.8 0.12 200)` sur fond `oklch(0.8 0.12 200 / 0.15)`, et l'indicateur d'attente à côté

#### Scenario: Candidats à 320 px
- **GIVEN** « SANCTUARY COVE / Blue » à choisir entre « Sanctuary » et « The Pines Sanctuary Cove »
- **WHEN** l'utilisateur ouvre `/courses` sur un écran de 320 px
- **THEN** chaque candidat occupe sa ligne avec son lieu, « Par 72 », son lien « Carte SGT » et le bouton « Choisir », et la page ne défile pas horizontalement

#### Scenario: Recherche échouée
- **GIVEN** « PAYNES VALLEY / Blue » en « Recherche échouée » avec la note « SGT injoignable »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** le bloc montre la pastille rouge « Recherche échouée », « SGT injoignable » en gris, et le lien « Relancer la recherche » sous la saisie
