# Spec Delta

## ADDED Requirements

### Requirement: Une écriture à la fois sur la page Joueurs
Pendant qu'un envoi de la page Joueurs attend sa réponse, « Ajouter », « Renommer », « Ajouter l’alias » et les croix des alias MUST être désactivés pour tous les joueurs, et Entrée dans un champ n'envoie rien. Les champs SHALL rester modifiables, et « Modifier » et « Fermer » actifs. L'attente ne s'affiche qu'à côté du formulaire envoyé. Elle finit à la réponse, ou quand l'envoi échoue.

#### Scenario: Ajout pendant un renommage
- **GIVEN** le renommage de Manu en « Emmanuel », sans réponse
- **WHEN** l'utilisateur tape « Alex » dans « Nouveau joueur » et appuie sur Entrée
- **THEN** rien ne part, « Ajouter » est désactivé, « Enregistrement du joueur… » ne s'affiche que sous le nom de Manu, et à la réponse « Ajouter » redevient actif avec « Alex » dans le champ

#### Scenario: Retrait d'un alias en cours
- **GIVEN** Manu porte les alias « EMMA » et « MANU »
- **WHEN** l'utilisateur retire « EMMA » et que la réponse n'est pas arrivée
- **THEN** la croix de « MANU » et « Ajouter » sont désactivés, et aucun formulaire de la page n'affiche d'attente

#### Scenario: Autre joueur ouvert pendant une attente
- **GIVEN** l'ajout de l'alias « SEANP » à Sean, sans réponse
- **WHEN** l'utilisateur touche « Modifier » sur la ligne de Gab
- **THEN** la ligne de Gab s'ouvre, ses champs se remplissent, « Renommer » et « Ajouter l’alias » y sont désactivés sans attente affichée, et redeviennent actifs à la réponse

#### Scenario: Ajout sans réponse du serveur
- **GIVEN** l'ajout de « Alex », sans réponse
- **WHEN** le réseau tombe et que l'envoi échoue
- **THEN** « Alex » reste dans le champ, et tous les boutons d'envoi de la page redeviennent actifs
