# Spec Delta

## MODIFIED Requirements

### Requirement: Simulator Golf Tour injoignable
Quand la liste ou l'image de carte de Simulator Golf Tour ne répond pas, répond par une erreur ou dans un format inattendu, le système SHALL réessayer la recherche une fois. Quand la seconde tentative échoue ainsi, il SHALL mettre le parcours en « Recherche échouée » avec la note « SGT injoignable ». Une réponse qui n'est pas une image JPEG, à l'adresse d'une carte, est un format inattendu : elle MUST NOT être envoyée à l'IA. La saisie à la main et « Relancer la recherche » MUST rester possibles.

#### Scenario: Deux échecs
- **WHEN** la liste SGT répond par une erreur HTTP 503 aux deux tentatives
- **THEN** le parcours est « Recherche échouée », la note « SGT injoignable » et l'action « Relancer la recherche » s'affichent

#### Scenario: Échec passager
- **WHEN** la liste SGT ne répond pas à la première tentative puis répond normalement à la seconde
- **THEN** la recherche aboutit comme si aucune erreur n'avait eu lieu

#### Scenario: Page sans liste
- **WHEN** la page SGT ne contient plus le bloc de la liste des parcours
- **THEN** le parcours finit en « Recherche échouée » avec la note « SGT injoignable », et aucune liste n'est gardée

#### Scenario: Image SGT illisible
- **GIVEN** le parcours de « BETHPAGE BLACK / Red » est trouvé sur la liste SGT
- **WHEN** l'adresse de sa carte SGT répond 200 avec une page HTML aux deux tentatives
- **THEN** le parcours finit en « Recherche échouée » avec la note « SGT injoignable », et l'IA n'est pas appelée

## ADDED Requirements

### Requirement: IA en panne pendant une recherche
Quand la seconde tentative d'une recherche échoue sur une erreur de l'IA, ou dépasse les 120 secondes de la recherche pendant la lecture de la carte, le système SHALL mettre le parcours en « Recherche échouée » avec la note « Lecture IA indisponible ». Dans ces deux cas, il MUST NOT afficher « SGT injoignable ». Toute autre panne de la seconde tentative garde la note « SGT injoignable ». La saisie à la main et « Relancer la recherche » MUST rester possibles.

#### Scenario: Deux pannes de l'IA
- **GIVEN** Simulator Golf Tour répond et le parcours de « BETHPAGE BLACK / Red » est trouvé
- **WHEN** l'IA répond par une erreur HTTP 529 aux deux tentatives
- **THEN** la page Parcours montre « Recherche échouée » et « Lecture IA indisponible », et la ligne ouverte propose la saisie à la main et « Relancer la recherche »

#### Scenario: Clé d'API refusée
- **WHEN** l'IA répond par une erreur HTTP 401 aux deux tentatives
- **THEN** la note est « Lecture IA indisponible »

#### Scenario: Panne passagère de l'IA
- **WHEN** l'IA échoue à la première tentative, puis lit la carte à la seconde
- **THEN** la recherche aboutit comme si aucune erreur n'avait eu lieu

#### Scenario: IA puis Simulator Golf Tour
- **WHEN** l'IA échoue à la première tentative, et la carte de Simulator Golf Tour répond par une erreur HTTP 503 à la seconde
- **THEN** la note est « SGT injoignable »

#### Scenario: Simulator Golf Tour puis IA
- **WHEN** la liste de Simulator Golf Tour répond par une erreur HTTP 503 à la première tentative, et l'IA échoue à la seconde
- **THEN** la note est « Lecture IA indisponible »

#### Scenario: Recherche arrêtée au bout de 120 secondes
- **GIVEN** Simulator Golf Tour a répondu
- **WHEN** la seconde tentative est arrêtée au bout de 120 secondes alors que l'IA lit la carte
- **THEN** la note est « Lecture IA indisponible »

#### Scenario: Panne d'une autre origine
- **WHEN** la seconde tentative échoue sur une erreur qui ne vient ni de l'IA ni de Simulator Golf Tour, comme une erreur de la base de données
- **THEN** la note est « SGT injoignable »

### Requirement: Nom de parcours impossible à comparer
Un nom sans lettre latine ni chiffre SHALL ne correspondre à aucun autre, qu'il vienne du round ou de la liste de Simulator Golf Tour. Un « & » MUST NOT compter comme une lettre, même s'il se compare comme « and » dans les autres noms. Un tel parcours finit en « Introuvable sur SGT », sans candidat ; la saisie à la main reste possible.

#### Scenario: Round au nom non latin
- **GIVEN** Simulator Golf Tour liste plusieurs parcours par 72
- **WHEN** la recherche porte sur « 東京 / White », par 72
- **THEN** le parcours est « Introuvable sur SGT », sans parcours à choisir

#### Scenario: Round au nom non latin avec « & »
- **GIVEN** Simulator Golf Tour liste « Diamond Hawk Golf Course & Pub », par 72
- **WHEN** la recherche porte sur « 東京 & 大阪 / White », par 72
- **THEN** le parcours est « Introuvable sur SGT », sans parcours à choisir

#### Scenario: Round au nom fait de ponctuation
- **WHEN** la recherche porte sur « — / White », par 72
- **THEN** le parcours est « Introuvable sur SGT »

#### Scenario: Parcours SGT au nom non latin
- **GIVEN** Simulator Golf Tour liste un parcours « 東京 », par 72
- **WHEN** la recherche porte sur « CALA NOVA / White », par 72, sans nom égal ni qui se contient
- **THEN** le parcours est « Introuvable sur SGT », et « 東京 » n'est pas proposé

#### Scenario: Parcours SGT au nom non latin avec « & »
- **GIVEN** Simulator Golf Tour liste un parcours « 東京 & 大阪 », par 72
- **WHEN** la recherche porte sur « HIGHLAND LINKS / White », par 72, sans nom égal ni qui se contient
- **THEN** le parcours est « Introuvable sur SGT », et « 東京 & 大阪 » n'est pas proposé
