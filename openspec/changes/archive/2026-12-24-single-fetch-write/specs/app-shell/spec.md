# Spec Delta

## MODIFIED Requirements

### Requirement: Données à jour après une écriture
Après toute écriture réussie depuis l'application (round, joueur, alias, rating, import, photo gardée, correction, ouverture ou fermeture de session), le système SHALL oublier toutes les pages préchargées, même si l'écran d'où part l'écriture est déjà quitté. La page suivante MUST refléter l'écriture.

#### Scenario: Round supprimé
- **GIVEN** les pages Rounds et Handicaps sont préchargées
- **WHEN** l'utilisateur supprime un round puis touche « Handicaps »
- **THEN** l'historique et l'index affichés ne comptent plus ce round

#### Scenario: Correction enregistrée automatiquement
- **GIVEN** la page Import est préchargée, et l'utilisateur corrige un score sur l'écran de correction
- **WHEN** la sauvegarde automatique réussit puis l'utilisateur touche « Importer »
- **THEN** la page Import est redemandée au serveur

#### Scenario: Correction envoyée en quittant l'écran
- **GIVEN** l'import de la carte de référence, ouvert depuis la liste, qui l'a préchargé
- **WHEN** l'utilisateur remplace le score 7 de Manu au trou 1 par 6, revient à la liste moins d'une seconde après, puis rouvre l'import une fois la correction enregistrée, dans les 30 s
- **THEN** la case vaut 6, et une autre case corrigée ensuite ne remet pas 7

#### Scenario: Photo gardée partie depuis l'accueil
- **GIVEN** l'accueil est affiché, la page Import est préchargée et une photo est en attente d'envoi
- **WHEN** la photo part et que le serveur l'accepte, puis l'utilisateur touche « Importer »
- **THEN** la page Import est redemandée au serveur, et le nouvel import y apparaît « En attente »

#### Scenario: Écriture refusée
- **GIVEN** la page Joueurs est préchargée
- **WHEN** l'ajout d'un joueur est refusé pour un nom déjà pris
- **THEN** les pages préchargées restent utilisables
