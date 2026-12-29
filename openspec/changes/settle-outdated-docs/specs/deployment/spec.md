# Spec Delta

## MODIFIED Requirements

### Requirement: Retour à l'image précédente
L'opérateur SHALL pouvoir revenir à l'image précédente en changeant seulement le tag d'image de la stack puis en redéployant. `docs/deployment.md` MUST dire quand ce retour demande en plus de restaurer une sauvegarde (migration irréversible). La page MUST aussi donner la date, les versions, le lieu et le résultat de chaque essai consigné de ce retour, et dire si aucun ne l'a été sur le serveur.

#### Scenario: Retour sans migration
- **GIVEN** la stack tourne sur `v0.2.0`, qui n'apporte aucune migration par rapport à `v0.1.0`
- **WHEN** l'opérateur remet le tag `v0.1.0` et redéploie
- **THEN** `GET /api/version` répond `"version": "0.1.0"` et les données sont intactes

#### Scenario: Aucun essai consigné sur le serveur
- **GIVEN** aucun essai n'a été consigné sur le serveur, et le retour du mode worker à l'image `v0.2.0` a été essayé avec succès sur la stack locale le 2026-10-29
- **WHEN** l'opérateur lit la section « Retour arrière » de `docs/deployment.md`
- **THEN** elle dit qu'aucun essai n'a été consigné sur le serveur et que seul ce retour à `v0.2.0` a été essayé, avec succès, sur la stack locale le 2026-10-29, et elle ne cite pas `v0.1.1`, jamais publiée

#### Scenario: Essai fait plus tard sur le serveur
- **GIVEN** l'opérateur est revenu de `v0.5.0` à `v0.4.0` sur le serveur le 2027-01-15, et `GET /api/version` a répondu `"version": "0.4.0"`
- **WHEN** il consigne cet essai, le premier depuis celui du 2026-10-29
- **THEN** la note de la section « Retour arrière » donne le 2027-01-15, `v0.5.0`, `v0.4.0` et le serveur comme lieu, dit l'essai réussi, et ne dit plus qu'aucun essai n'a été consigné sur le serveur ni que seul le retour à `v0.2.0` a été essayé

#### Scenario: Essai en échec sur le serveur
- **GIVEN** l'opérateur a remis `v0.4.0` à la place de `v0.5.0` sur le serveur le 2027-01-15, et `GET /api/version` répond encore `"version": "0.5.0"` après le déploiement
- **WHEN** il consigne cet essai
- **THEN** la note donne le 2027-01-15, `v0.5.0`, `v0.4.0` et le serveur comme lieu, et dit l'essai en échec

#### Scenario: Essai fait plus tard sur la stack locale
- **GIVEN** aucun essai n'a été consigné sur le serveur, et l'opérateur est revenu de `v0.5.0` à `v0.4.0` sur la stack locale le 2027-01-15
- **WHEN** il consigne cet essai
- **THEN** la note donne cet essai avec la stack locale comme lieu, dit toujours qu'aucun essai n'a été consigné sur le serveur, et ne dit plus que seul le retour à `v0.2.0` a été essayé
