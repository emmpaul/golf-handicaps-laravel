# Spec Delta

## MODIFIED Requirements

### Requirement: Retour à l'image précédente
L'opérateur SHALL pouvoir revenir à l'image précédente en changeant seulement le tag d'image de la stack puis en redéployant. `docs/deployment.md` MUST dire quand ce retour demande en plus de restaurer une sauvegarde (migration irréversible). La page MUST aussi donner la date, les versions et le lieu de chaque essai consigné de ce retour, et dire si aucun ne l'a été sur le serveur.

#### Scenario: Retour sans migration
- **GIVEN** la stack tourne sur `v0.2.0`, qui n'apporte aucune migration par rapport à `v0.1.0`
- **WHEN** l'opérateur remet le tag `v0.1.0` et redéploie
- **THEN** `GET /api/version` répond `"version": "0.1.0"` et les données sont intactes

#### Scenario: Aucun essai consigné sur le serveur
- **GIVEN** aucun essai n'a été consigné sur le serveur, et le retour du mode worker à l'image `v0.2.0` a été essayé sur la stack locale le 2026-10-29
- **WHEN** l'opérateur lit la section « Retour arrière » de `docs/deployment.md`
- **THEN** elle dit qu'aucun essai n'a été consigné sur le serveur et que seul ce retour à `v0.2.0` a été essayé, sur la stack locale le 2026-10-29, et elle ne cite pas `v0.1.1`, jamais publiée

#### Scenario: Essai fait plus tard sur le serveur
- **GIVEN** l'opérateur est revenu de `v0.5.0` à `v0.4.0` sur le serveur le 2027-01-15
- **WHEN** il consigne cet essai
- **THEN** la note de la section « Retour arrière » donne le 2027-01-15, `v0.5.0` et `v0.4.0`, et ne dit plus qu'aucun essai n'a été consigné sur le serveur
