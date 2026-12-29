# loading-feedback Specification

## Purpose
Montrer à l'utilisateur, de la même façon partout dans l'application, qu'une action est en cours et qu'il doit attendre, sans gêner la saisie ni les personnes sensibles au mouvement.

## Requirements

### Requirement: Indicateur d'attente
Pendant toute attente déclenchée par l'utilisateur ou suivie à l'écran, le système SHALL afficher un indicateur composé d'un motif animé et d'un texte court qui dit ce qui se passe et finit par « … ». Le texte MUST être annoncé aux lecteurs d'écran sans interrompre la saisie ; le motif MUST être ignoré par eux. L'indicateur SHALL disparaître dès la fin de l'attente.

#### Scenario: Attente en cours
- **WHEN** une action affiche l'attente « Enregistrement du joueur… »
- **THEN** l'écran montre le motif animé et le texte « Enregistrement du joueur… », et le lecteur d'écran annonce ce texte une fois, poliment, sans lire le motif

#### Scenario: Fin de l'attente
- **WHEN** l'attente se termine
- **THEN** le motif et le texte disparaissent, et leur départ seul ne déplace rien : la place réservée reste tant que l'élément qui la porte est affiché. Une réponse qui retire cet élément (formulaire refermé, import qui quitte « Échec », photo envoyée) peut déplacer la suite

#### Scenario: Attente annoncée dès son début
- **WHEN** une attente commence dans une zone de la page qui n'affichait rien
- **THEN** le lecteur d'écran annonce le texte, parce que la région annoncée existait déjà avant l'attente

### Requirement: Indicateur dans les deux thèmes
Le motif de l'indicateur SHALL s'afficher dans sa variante sombre, lisible sur le fond `oklch(0.13 0.005 260)` et sur les surfaces, quel que soit le réglage de l'appareil (thème sombre seul, spec `visual-theme`). Son texte MUST prendre le style des métas du design : Geist Mono 500, 12 px, gris `oklch(0.68 0.01 260)`.

#### Scenario: Mode sombre
- **WHEN** l'indicateur s'affiche sur un téléphone réglé en mode clair puis en mode sombre
- **THEN** le motif s'affiche les deux fois dans sa variante sombre, et le texte « Enregistrement du joueur… » en Geist Mono 500, 12 px, gris

### Requirement: Mouvement réduit
Quand le système d'exploitation ou le navigateur demande de réduire les animations, le motif de l'indicateur MUST rester immobile. Le texte de l'indicateur MUST rester affiché et annoncé.

#### Scenario: Réduire les animations activé
- **WHEN** l'option « réduire les animations » est active et qu'une attente commence
- **THEN** l'écran affiche le texte de l'attente avec un motif immobile

### Requirement: Attente de l'ouverture de session
Pendant l'envoi du code d'accès, la page de saisie SHALL afficher l'indicateur d'attente avec le texte « Connexion… », et le bouton « Entrer » MUST être désactivé jusqu'à la réponse ou à l'échec de l'envoi. Le champ « Code d'accès » MUST être marqué invalide et décrit par le refus seulement tant que ce refus est affiché, donc jamais pendant l'attente.

#### Scenario: Ouverture de session en cours
- **WHEN** l'utilisateur saisit le code et appuie sur « Entrer » et que la réponse n'est pas arrivée
- **THEN** l'écran affiche « Connexion… » et le bouton « Entrer » est désactivé

#### Scenario: Réponse arrivée
- **WHEN** la réponse à un code faux arrive
- **THEN** « Connexion… » disparaît, « Code incorrect » s'affiche et le bouton « Entrer » est de nouveau actif

#### Scenario: Nouvel envoi après un refus
- **GIVEN** « Code incorrect » affiché sous le champ, que les lecteurs d'écran lisent comme invalide et décrit par « Code incorrect »
- **WHEN** l'utilisateur envoie un autre code et que la réponse n'est pas arrivée
- **THEN** « Connexion… » remplace « Code incorrect », et le champ n'est ni marqué invalide ni relié à une description

#### Scenario: Second refus
- **GIVEN** un second code faux en cours d'envoi après un premier refus
- **WHEN** la réponse arrive
- **THEN** « Code incorrect » s'affiche de nouveau, et le champ est marqué invalide et décrit par ce message

#### Scenario: Envoi sans réponse après un refus
- **GIVEN** « Code incorrect » affiché, puis un autre code en cours d'envoi
- **WHEN** le réseau tombe avant la réponse
- **THEN** « Connexion… » disparaît, « Code incorrect » s'affiche de nouveau, le champ est marqué invalide et décrit par ce message, et « Entrer » est de nouveau actif

#### Scenario: Premier envoi sans réponse
- **GIVEN** la page de saisie sans refus affiché, puis un code en cours d'envoi
- **WHEN** le réseau tombe avant la réponse
- **THEN** « Connexion… » disparaît, aucun refus ne s'affiche, le champ n'est ni marqué invalide ni relié à une description, et « Entrer » est de nouveau actif

### Requirement: Attentes de l'éditeur de round
Dans l'éditeur de round, le système SHALL afficher l'indicateur d'attente pendant l'enregistrement du round (« Enregistrement du round… ») et pendant la création d'un joueur depuis une ligne (« Création du joueur… »). Le bouton d'enregistrement MUST rester désactivé, et l'indicateur affiché, jusqu'à l'ouverture de la page suivante quand l'enregistrement réussit.

#### Scenario: Enregistrement d'un round
- **WHEN** l'utilisateur clique sur « Enregistrer » et que la réponse du serveur n'est pas arrivée
- **THEN** l'écran affiche « Enregistrement du round… » et le bouton reste désactivé

#### Scenario: Création d'un joueur depuis une ligne
- **WHEN** l'utilisateur crée le joueur « Julien » depuis la ligne 1 et que la création n'est pas terminée
- **THEN** l'écran affiche « Création du joueur… » à côté de la ligne 1

### Requirement: Attentes des joueurs et des rounds
Le système SHALL afficher l'indicateur d'attente pendant l'ajout ou le renommage d'un joueur (« Enregistrement du joueur… ») et pendant la suppression d'un round (« Suppression du round… »), et désactiver le bouton qui l'a déclenchée jusqu'à la réponse. Sur la page Joueurs, tous les boutons d'envoi MUST l'être aussi (spec `players`, « Une écriture à la fois sur la page Joueurs »).

#### Scenario: Ajout d'un joueur
- **WHEN** l'utilisateur ajoute le joueur « Alex » et que la réponse n'est pas arrivée
- **THEN** la page Joueurs affiche « Enregistrement du joueur… » et le bouton d'ajout est désactivé

#### Scenario: Suppression d'un round
- **WHEN** l'utilisateur confirme la suppression d'un round et que la réponse n'est pas arrivée
- **THEN** la boîte de confirmation affiche « Suppression du round… »

### Requirement: Attente de la saisie d'une rating
Sur la page Parcours, le système SHALL afficher l'indicateur d'attente « Enregistrement de la rating… » à côté du parcours dont la rating est envoyée, et désactiver son bouton « Enregistrer » jusqu'à la réponse. Les autres lignes s'ouvrent et se remplissent, sans indicateur, mais leurs boutons d'envoi MUST rester désactivés jusqu'à la réponse (spec `course-ratings`, « Une écriture à la fois »).

#### Scenario: Rating en cours d'enregistrement
- **WHEN** l'utilisateur enregistre 71,4 / 144 pour « BETHPAGE BLACK / Red » et que la réponse n'est pas arrivée
- **THEN** la ligne de ce parcours affiche « Enregistrement de la rating… » et son bouton « Enregistrer » est désactivé

#### Scenario: Autre parcours
- **GIVEN** la rating de « BETHPAGE BLACK / Red » en cours d'enregistrement
- **WHEN** l'utilisateur ouvre la ligne de « PAYNES VALLEY / Blue »
- **THEN** cette ligne s'ouvre, ses champs se remplissent, son bouton « Enregistrer » est désactivé jusqu'à la réponse et elle n'affiche aucun indicateur ; celle de « BETHPAGE BLACK / Red » reste ouverte avec le sien

### Requirement: Attente du retrait d'une rating
Sur la page Parcours, le système SHALL afficher l'indicateur d'attente « Retrait de la rating… » à côté du parcours dont la rating est retirée, et désactiver ses boutons « Enregistrer » et « Retirer la rating » jusqu'à la réponse. Les autres lignes s'ouvrent et se remplissent, sans indicateur, mais leurs boutons d'envoi MUST rester désactivés jusqu'à la réponse (spec `course-ratings`, « Une écriture à la fois »).

#### Scenario: Retrait en cours
- **WHEN** l'utilisateur retire la rating de « BETHPAGE BLACK / Red » et que la réponse n'est pas arrivée
- **THEN** la ligne de ce parcours affiche « Retrait de la rating… », et ses boutons « Enregistrer » et « Retirer la rating » sont désactivés

### Requirement: Attentes de l'envoi d'une photo
Sur l'écran d'import, le système SHALL afficher l'indicateur d'attente pendant la préparation de la photo choisie dans le navigateur (« Préparation de la photo… ») puis, avec du réseau, pendant son envoi au serveur (« Envoi de la photo… »). Les actions d'envoi MUST rester désactivées jusqu'à la fin de la préparation et de l'envoi. Sans réseau, l'indicateur MUST disparaître dès que la photo est gardée sur l'appareil, sans afficher « Envoi de la photo… ».

#### Scenario: Photo lourde choisie
- **WHEN** l'utilisateur choisit une photo et que sa préparation n'est pas terminée
- **THEN** l'écran affiche « Préparation de la photo… » et « Choisir une photo » est désactivé

#### Scenario: Envoi en cours
- **WHEN** la photo est prête, que l'appareil a du réseau et que l'envoi au serveur n'est pas terminé
- **THEN** l'écran affiche « Envoi de la photo… », annoncé une fois par le lecteur d'écran

#### Scenario: Fin de l'envoi
- **WHEN** l'envoi de la photo se termine
- **THEN** l'indicateur disparaît et le message « Lecture en file d'attente. Tu peux envoyer la photo suivante. » s'affiche

#### Scenario: Photo gardée hors ligne
- **WHEN** l'appareil est hors ligne et que la préparation de la photo se termine
- **THEN** l'indicateur disparaît, « Envoi de la photo… » ne s'affiche pas, et les tuiles « Prendre une photo » et « Choisir une photo » redeviennent actives

### Requirement: Imports en attente de lecture
Dans la liste des imports, chaque import « En attente » ou « Lecture en cours » SHALL afficher le motif animé à côté de son état. Les imports « Prêt à vérifier » et « Échec » MUST NOT l'afficher. Le libellé de l'état reste le texte annoncé.

#### Scenario: Lecture en cours
- **WHEN** la liste des imports contient un import « Lecture en cours » et un import « Prêt à vérifier »
- **THEN** seul l'import « Lecture en cours » affiche le motif animé

#### Scenario: Lecture terminée
- **WHEN** un import affiché « En attente » passe à « Prêt à vérifier » au rafraîchissement de la liste
- **THEN** son motif animé disparaît

### Requirement: Attentes de la suppression d'un import
Le système SHALL afficher l'indicateur d'attente « Suppression de l’import… » dans la boîte de confirmation pendant la suppression d'un import, et désactiver ses boutons jusqu'à la réponse. Dans la liste, les actions que désigne la spec `scorecard-import`, « Une relance ou une suppression à la fois », MUST l'être aussi.

#### Scenario: Suppression en cours
- **WHEN** l'utilisateur confirme la suppression d'un import et que la réponse n'est pas arrivée
- **THEN** la boîte de confirmation affiche « Suppression de l’import… »

### Requirement: Attente de la relance d'une lecture
Dans la liste des imports, le système SHALL afficher l'indicateur d'attente « Relance de la lecture… » sur la ligne de l'import dont la relance est envoyée, et désactiver ses actions jusqu'à la réponse. Les autres imports n'affichent aucune attente, et leurs actions « Relancer la lecture » et « Supprimer » MUST être désactivées jusqu'à la réponse (spec `scorecard-import`, « Une relance ou une suppression à la fois »).

#### Scenario: Relance en cours
- **WHEN** l'utilisateur touche « Relancer la lecture » sur un import en « Échec » et que la réponse n'est pas arrivée
- **THEN** la ligne de cet import affiche « Relance de la lecture… », et ses actions « Relancer la lecture », « Ouvrir l'écran de correction vide » et « Supprimer » sont désactivées

#### Scenario: Autre import pendant une relance
- **GIVEN** deux imports en « Échec »
- **WHEN** l'utilisateur touche « Relancer la lecture » sur le premier et que la réponse n'est pas arrivée
- **THEN** la ligne du second n'affiche aucune attente, et son « Ouvrir l'écran de correction vide » reste actif

### Requirement: Attentes des actions de la recherche
Sur la page Parcours, le système SHALL afficher l'indicateur d'attente « Confirmation de la rating… » à côté du parcours dont une proposition est confirmée ou un tee retenu, et « Relance de la recherche… » à côté du parcours dont la recherche est relancée ou un candidat choisi. Les boutons d'envoi de toutes les lignes MUST être désactivés jusqu'à la réponse (spec `course-ratings`, « Une écriture à la fois ») ; les autres lignes s'ouvrent et se remplissent, sans indicateur.

#### Scenario: Confirmation en cours
- **WHEN** l'utilisateur touche « Confirmer » pour « BETHPAGE BLACK / Red » et que la réponse n'est pas arrivée
- **THEN** la ligne de ce parcours affiche « Confirmation de la rating… » et ses boutons sont désactivés

#### Scenario: Relance en cours
- **GIVEN** « Relancer la recherche » touché pour « PAYNES VALLEY / Blue », sans réponse
- **WHEN** l'utilisateur ouvre la ligne de « BETHPAGE BLACK / Red »
- **THEN** la ligne de « PAYNES VALLEY / Blue » affiche « Relance de la recherche… » ; les boutons d'envoi des deux lignes sont désactivés jusqu'à la réponse, et celle de « BETHPAGE BLACK / Red » n'affiche aucun indicateur

### Requirement: Recherche en cours signalée
Sur la page Parcours, un parcours en « Recherche en cours » SHALL montrer l'indicateur d'attente à côté de son statut, et seulement lui.

#### Scenario: Ligne en recherche
- **GIVEN** « BETHPAGE BLACK / Red » en « Recherche en cours » et « PAYNES VALLEY / Blue » « Confirmé »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** l'indicateur d'attente s'affiche sur la ligne de « BETHPAGE BLACK / Red » et pas sur celle de « PAYNES VALLEY / Blue »

### Requirement: Envoi des photos en attente signalé
Pendant l'envoi des photos en attente au retour du réseau, la section « EN ATTENTE D'ENVOI » SHALL afficher l'indicateur d'attente « Envoi de N photos… » (« Envoi d'1 photo… » pour une seule), annoncé une fois par le lecteur d'écran. « Retirer » MUST être désactivé sur la photo en cours d'envoi.

#### Scenario: Deux photos à envoyer
- **GIVEN** deux photos sont en attente d'envoi sur l'écran Importer
- **WHEN** le réseau revient et que le premier envoi n'est pas terminé
- **THEN** la section affiche « Envoi de 2 photos… » et « Retirer » est désactivé sur la plus ancienne

### Requirement: Attente et refus sans décalage
L'indicateur d'attente d'un envoi et le refus d'une ligne qui lui répond SHALL s'afficher dans une place réservée. Leur arrivée et leur départ MUST NOT déplacer un bouton, un champ ou une ligne déjà affichés. Pendant l'attente, l'ancien refus n'est plus affiché. Un refus de plusieurs lignes, ou deux refus à la fois, s'affichent en entier et peuvent agrandir cette place.

#### Scenario: Ajout d'un joueur
- **GIVEN** la page Joueurs à 390 px, avec Gab en première ligne
- **WHEN** l'utilisateur ajoute « gab », que « Enregistrement du joueur… » s'affiche, puis « Ce joueur existe déjà »
- **THEN** « Ajouter » et la ligne de Gab restent à la même place du début à la fin

#### Scenario: Code incorrect
- **WHEN** l'utilisateur entre un code faux et que « Code incorrect » s'affiche
- **THEN** le bouton « Entrer » reste à la même place

#### Scenario: Rating refusée
- **GIVEN** « BETHPAGE BLACK / Red » avec une rating, donc « Retirer la rating » sous la saisie
- **WHEN** l'utilisateur enregistre une rating refusée par le serveur
- **THEN** « Retirer la rating » et le parcours suivant restent à la même place pendant l'attente et à l'arrivée du refus

#### Scenario: Enregistrement d'un round
- **GIVEN** l'éditeur d'un round sans problème, défilé au milieu de la page, puis jusqu'en bas
- **WHEN** l'utilisateur touche « Enregistrer » et que « Enregistrement du round… » s'affiche
- **THEN** dans les deux positions, l'indicateur est au-dessus du bouton, et le bouton reste à la même place

#### Scenario: Feuilles de suppression
- **WHEN** l'utilisateur confirme la suppression d'un round, ou celle d'un import, et que l'attente s'affiche
- **THEN** l'indicateur est entre le texte et les boutons, et la feuille, « Supprimer » et « Annuler », dans cet ordre, restent à la même place

#### Scenario: Envoi d'une photo
- **GIVEN** la page Importer avec un import dans la liste
- **WHEN** l'utilisateur choisit une photo et que « Préparation de la photo… » s'affiche
- **THEN** la liste des imports reste à la même place jusqu'à ce que le nouvel import s'y ajoute

#### Scenario: Envoi des photos en attente
- **GIVEN** la page Importer avec deux photos en attente d'envoi et un import dans la liste
- **WHEN** le réseau revient et que « Envoi de 2 photos… » s'affiche
- **THEN** les deux photos et la liste des imports restent à la même place jusqu'à ce qu'une photo quitte la section

#### Scenario: Relance d'une lecture
- **GIVEN** un import en « Échec » suivi d'un autre import
- **WHEN** l'utilisateur touche « Relancer la lecture » et que « Relance de la lecture… » s'affiche
- **THEN** l'import suivant reste à la même place jusqu'à la réponse

#### Scenario: Joueur créé depuis une ligne
- **WHEN** l'utilisateur crée depuis la ligne 1 de l'éditeur un joueur dont le nom existe déjà
- **THEN** la ligne 2 reste à la même place pendant l'attente et à l'arrivée du refus

#### Scenario: Sauvegarde automatique d'une correction
- **GIVEN** l'écran de vérification d'un import lu par l'IA, à 390 px, puis à 320 px
- **WHEN** l'utilisateur corrige une case, et que l'état passe de vide à « Enregistrement… », puis à « Enregistré » ou à « Modifications non enregistrées »
- **THEN** les champs, les lignes et la grille restent à la même place, nouveaux essais compris

#### Scenario: Problème apparu pendant l'enregistrement
- **GIVEN** « Enregistrement du round… » affiché au-dessus du bouton
- **WHEN** l'utilisateur vide une case avant la réponse
- **THEN** l'attente reste affichée seule et le bouton à la même place ; si l'éditeur reste ouvert, « Case vide » s'affiche à la fin de l'attente
