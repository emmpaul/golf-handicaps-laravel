# Spec Delta

## ADDED Requirements

### Requirement: Photo reçue mais pas effacée du téléphone
Quand le serveur a reçu une photo et que l'appareil ne réussit pas à effacer sa copie, l'écran SHALL se comporter comme après un envoi réussi : même message, liste des imports rechargée, tuiles d'envoi actives. La photo MUST rester « En attente d'envoi » jusqu'au prochain envoi, qui l'efface sans créer de second import. Les photos suivantes MUST continuer de partir, et aucune photo ne part deux fois dans le même envoi.

#### Scenario: Photo choisie sur l'écran Importer
- **GIVEN** l'écran Importer ouvert avec du réseau, et un téléphone qui n'arrive pas à effacer une photo gardée
- **WHEN** l'utilisateur choisit la photo de la carte de référence et que le serveur la reçoit
- **THEN** l'écran affiche « Lecture en file d'attente. Tu peux envoyer la photo suivante. », l'import apparaît « En attente » dans la liste des imports, la photo reste dans « EN ATTENTE D'ENVOI » avec « Retirer » actif, et « Photo gardée sur le téléphone. Elle partira au retour du réseau. » ne s'affiche pas

#### Scenario: Envoi suivant
- **GIVEN** une photo reçue par le serveur est restée « En attente d'envoi », et le téléphone peut de nouveau effacer
- **WHEN** l'utilisateur quitte l'application puis y revient avec du réseau
- **THEN** la photo quitte « EN ATTENTE D'ENVOI », l'écran affiche « 1 photo envoyée. », et la liste des imports ne contient qu'un import pour cette photo

#### Scenario: Deux photos en attente
- **GIVEN** deux photos sont en attente d'envoi, et le téléphone n'arrive pas à effacer la première
- **WHEN** le réseau revient et que le serveur reçoit les deux
- **THEN** chaque photo est envoyée une fois, l'écran affiche « 2 photos envoyées. », et seule la première reste « En attente d'envoi »

#### Scenario: Photo choisie pendant un autre envoi
- **GIVEN** la photo de 21:04 est en cours d'envoi, sans réponse du serveur, et le téléphone n'arrive à effacer aucune photo gardée
- **WHEN** l'utilisateur choisit la photo de 21:06, que le serveur reçoit les deux, puis que le renvoi de celle de 21:04 échoue par une erreur 500
- **THEN** l'écran affiche « 2 photos envoyées. », les deux photos restent « En attente d'envoi », et « Photo gardée sur le téléphone. Elle partira au retour du réseau. » ne s'affiche pas

### Requirement: Photos en attente illisibles
Quand l'appareil ne réussit pas à lire les photos gardées pour l'écran Importer, l'écran SHALL afficher le message éphémère d'erreur « Photos en attente illisibles sur ce téléphone. Recharge la page. », une seule fois par ouverture de l'écran. Le reste de l'écran MUST fonctionner normalement, et les photos déjà affichées MUST rester à l'écran. Un envoi arrêté par une lecture ratée garde ses photos, comme un envoi interrompu.

#### Scenario: Ouverture de l'écran
- **GIVEN** un téléphone qui n'arrive pas à lire ses photos gardées
- **WHEN** l'utilisateur ouvre l'écran Importer
- **THEN** « Photos en attente illisibles sur ce téléphone. Recharge la page. » s'affiche, la section « EN ATTENTE D'ENVOI » est absente, et les tuiles d'envoi et la liste des imports restent utilisables

#### Scenario: Photos déjà affichées
- **GIVEN** la section « EN ATTENTE D'ENVOI » affiche les photos de 21:04 et 21:06
- **WHEN** la file change et que sa nouvelle lecture échoue
- **THEN** le message s'affiche, et les photos de 21:04 et 21:06 restent à l'écran

#### Scenario: Deux lectures ratées
- **GIVEN** le message s'est affiché puis a disparu, sans que l'utilisateur quitte l'écran
- **WHEN** une nouvelle lecture des photos échoue
- **THEN** le message ne s'affiche pas une seconde fois

#### Scenario: Photo choisie pendant que la lecture échoue
- **GIVEN** un téléphone qui garde une nouvelle photo mais n'arrive pas à relire ses photos gardées
- **WHEN** l'utilisateur choisit une photo avec du réseau
- **THEN** l'écran affiche « Photo gardée sur le téléphone. Elle partira au retour du réseau. », les tuiles d'envoi redeviennent actives, et aucun import n'est créé avant le prochain envoi

### Requirement: Photo non retirée
Quand l'appareil ne réussit pas à effacer une photo que l'utilisateur retire, l'écran SHALL afficher le message éphémère d'erreur « Photo non retirée. Réessaie. ». La photo MUST rester dans « EN ATTENTE D'ENVOI », avec « Retirer » toujours actif.

#### Scenario: Retrait raté puis réussi
- **GIVEN** la photo de 21:04 est en attente d'envoi, et le téléphone n'arrive pas à l'effacer
- **WHEN** l'utilisateur touche « Retirer », puis touche « Retirer » une seconde fois quand le téléphone peut de nouveau effacer
- **THEN** le premier toucher affiche « Photo non retirée. Réessaie. » et laisse la photo de 21:04 avec « Retirer » actif, et le second la fait disparaître de la liste

### Requirement: Onglet fermé pendant un envoi
Quand l'onglet qui envoie une photo se ferme avant la fin de l'envoi, les autres onglets MUST NOT continuer d'afficher cet envoi. La photo SHALL y rester « En attente d'envoi », avec « Retirer » actif, tant qu'aucun onglet ne l'envoie. Tant que le premier onglet envoie, « Retirer » MUST rester désactivé sur cette photo dans tous les onglets, y compris un onglet ouvert après le début de l'envoi, et même si un autre onglet garde ou retire une photo entre-temps.

#### Scenario: Onglet fermé, puis envoi impossible
- **GIVEN** un premier onglet envoie la photo de 21:04, et un second affiche l'écran Importer avec « Envoi d'1 photo… » et « Retirer » désactivé
- **WHEN** le premier onglet est fermé pendant l'envoi, et que le second n'arrive pas à envoyer la photo parce que le serveur répond par une erreur 500
- **THEN** le second onglet n'affiche plus « Envoi d'1 photo… », et la photo de 21:04 reste dans la liste avec « Retirer » actif, sans rechargement

#### Scenario: Écran ouvert pendant l'envoi
- **GIVEN** un premier onglet envoie la photo de 21:04, sans réponse du serveur
- **WHEN** l'utilisateur ouvre l'écran Importer dans un second onglet
- **THEN** le second onglet affiche « Envoi d'1 photo… », et « Retirer » y est désactivé sur la photo de 21:04

#### Scenario: Photo gardée par un autre onglet pendant l'envoi
- **GIVEN** un premier onglet envoie la photo de 21:04, sans réponse du serveur, et un second affiche l'écran Importer
- **WHEN** un troisième onglet garde la photo de 21:09
- **THEN** le second onglet affiche les deux photos, avec « Retirer » désactivé sur celle de 21:04 et actif sur celle de 21:09

### Requirement: Photo impossible à préparer
Quand le navigateur décode une photo mais ne réussit pas à la dessiner pour la préparer, l'écran MUST afficher « Format de photo non lisible, exporte-la en JPEG » avec le lien « Saisie manuelle ». Une image vide MUST NOT être gardée sur l'appareil ni envoyée.

#### Scenario: Mémoire d'image épuisée
- **GIVEN** un navigateur qui refuse de dessiner une image de plus
- **WHEN** l'utilisateur choisit la photo de la carte de référence
- **THEN** l'écran affiche « Format de photo non lisible, exporte-la en JPEG » et « Saisie manuelle », aucune photo n'est gardée sur l'appareil et aucun import n'est créé

### Requirement: Correction renvoyée une seule fois
Après un envoi raté, la dernière correction SHALL être renvoyée. Quand la page passe en arrière-plan ou se ferme pendant ce renvoi, l'envoi MUST se poursuivre, et le système MUST NOT envoyer une seconde fois la même correction. Une modification faite depuis le renvoi MUST toujours partir tout de suite.

#### Scenario: Arrière-plan pendant le renvoi
- **GIVEN** sur l'import de la carte de référence, l'utilisateur a remplacé le score 7 de Manu au trou 1 par 6, puis par 5 pendant l'envoi du 6, et l'envoi du 6 a échoué
- **WHEN** la correction qui porte 5 repart 5 s plus tard et que l'utilisateur met l'application en arrière-plan avant la réponse
- **THEN** le serveur reçoit une seule correction qui porte 5

#### Scenario: Page fermée pendant le renvoi
- **GIVEN** la correction qui porte 5 vient de repartir après un échec, sans réponse
- **WHEN** l'utilisateur ferme l'onglet
- **THEN** le serveur reçoit une seule correction qui porte 5, et la case de Manu au trou 1 vaut 5 à la réouverture de l'import

#### Scenario: Modification pendant le renvoi
- **GIVEN** la correction qui porte 5 vient de repartir après un échec, sans réponse
- **WHEN** l'utilisateur remplace 5 par 4 puis met l'application en arrière-plan moins d'une seconde après
- **THEN** une correction qui porte 4 part tout de suite

## MODIFIED Requirements

### Requirement: Envoi au retour du réseau
Quand l'application est ouverte et que le réseau revient, ou à l'ouverture de l'application avec du réseau, les photos en attente SHALL partir seules, une à la fois, de la plus ancienne à la plus récente. Une photo envoyée MUST apparaître « En attente » dans la liste des imports et, sauf effacement raté sur l'appareil, quitter la liste « En attente d'envoi ». Après le dernier envoi, l'écran SHALL afficher « N photos envoyées. » (« 1 photo envoyée. » pour une seule).

#### Scenario: Retour du réseau
- **GIVEN** deux photos sont en attente d'envoi et l'écran Importer est ouvert
- **WHEN** l'appareil retrouve le réseau
- **THEN** les deux imports apparaissent « En attente », dans l'ordre de la prise, la section « EN ATTENTE D'ENVOI » disparaît et l'écran affiche « 2 photos envoyées. »

#### Scenario: Application rouverte avec du réseau
- **GIVEN** une photo a été gardée hors ligne puis l'application fermée
- **WHEN** l'utilisateur rouvre l'application sur l'accueil avec du réseau
- **THEN** la photo part sans autre geste et l'import apparaît « En attente » dans la liste des imports

### Requirement: Photo refusée à l'envoi
Quand le serveur refuse une photo gardée pour elle-même (photo illisible, trop lourde, lecture des photos désactivée), la photo SHALL quitter la liste « En attente d'envoi » et l'écran MUST afficher le refus du serveur avec le lien « Saisie manuelle ». Si l'appareil ne réussit pas à l'effacer, le refus MUST s'afficher quand même, et la photo reste en attente jusqu'au prochain envoi. Les photos suivantes MUST continuer de partir.

#### Scenario: Lecture désactivée entre-temps
- **GIVEN** deux photos sont en attente et la clé d'IA a été retirée du serveur
- **WHEN** le réseau revient
- **THEN** l'écran affiche le refus « Lecture des photos désactivée : aucune clé d’IA n’est configurée. » avec « Saisie manuelle », et aucune photo ne reste en attente

#### Scenario: Photo refusée que le téléphone n'efface pas
- **GIVEN** deux photos sont en attente, et le téléphone n'arrive pas à effacer la première
- **WHEN** le réseau revient, que le serveur refuse la première avec « La photo dépasse 20 Mo » et reçoit la seconde
- **THEN** l'écran affiche « La photo dépasse 20 Mo » avec « Saisie manuelle » et « 1 photo envoyée. », et seule la première reste « En attente d'envoi »
