# Spec Delta

## MODIFIED Requirements

### Requirement: Pastilles d'état
Les états courts (premier net, provisoire, à vérifier, lecture, sans rating, échec) SHALL s'afficher en pastille : Geist Mono 500, 10 ou 12 px, en capitales, rayon 999 px, texte dans la couleur de l'état sur un fond de cette couleur à 15 %. Un état neutre prend le texte gris sur la surface `oklch(0.22 0.006 260)`.

#### Scenario: Premier net
- **WHEN** la page d'un round montre le vainqueur net
- **THEN** sa pastille « 1ER » a le texte `oklch(0.78 0.16 60)` sur le fond `oklch(0.78 0.16 60 / 0.15)`

#### Scenario: Parcours sans rating
- **WHEN** la page Parcours montre un parcours sans rating, « Introuvable sur SGT »
- **THEN** sa pastille a le texte `oklch(0.68 0.01 260)` sur le fond `oklch(0.22 0.006 260)`

#### Scenario: Parcours confirmé
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144, dans le groupe « Confirmés »
- **WHEN** l'utilisateur ouvre la page Parcours
- **THEN** sa ligne n'a aucune pastille d'état
