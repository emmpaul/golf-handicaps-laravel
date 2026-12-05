## MODIFIED Requirements

### Requirement: Une action principale à l'import
Sur un appareil à écran tactile, l'écran d'import SHALL présenter « Prendre une photo » et « Choisir une photo » en deux tuiles côte à côte de même largeur, sans libellé de champ entre elles ; sans écran tactile, seule la tuile « Choisir une photo » s'affiche, sur toute la largeur du groupe. Le champ de fichier MUST garder le nom accessible « Photo de la carte ».

#### Scenario: Écran d'import sur iPhone
- **WHEN** l'utilisateur ouvre `/import` sur un iPhone
- **THEN** « Prendre une photo » (icône d'appareil photo ambre, « CAMÉRA ») et « Choisir une photo » (icône d'image claire, « PHOTOTHÈQUE ») sont deux tuiles de même largeur, fond `oklch(0.185 0.007 260)`, séparées par un filet de 1 px, dans un groupe aux coins de 14 px, et aucun libellé « Photo de la carte » n'est affiché entre elles

#### Scenario: Ordinateur sans écran tactile
- **WHEN** l'utilisateur ouvre `/import` sur un ordinateur sans écran tactile
- **THEN** seule la tuile « Choisir une photo » s'affiche, sur toute la largeur du groupe

#### Scenario: Champ toujours trouvable
- **WHEN** un test cherche le champ de fichier par son nom « Photo de la carte »
- **THEN** il le trouve
