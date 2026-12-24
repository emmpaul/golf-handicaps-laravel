# Spec Delta

## ADDED Requirements

### Requirement: Groupes de la page Parcours
La page Parcours SHALL ranger les parcours en deux groupes, chacun avec son nombre à droite : « À régler », en ambre, pour tout parcours dont la recherche n'est pas « Confirmé », puis « Confirmés ». « À régler » suit l'ordre du nom puis des tees, sans tenir compte de la casse, et rappelle « Une valeur ne compte dans les index qu’une fois confirmée. ». Un groupe vide MUST NOT s'afficher.

#### Scenario: Tout est confirmé
- **GIVEN** 25 parcours confirmés
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la page montre « Confirmés », 25, et ni « À régler » ni son rappel

#### Scenario: Parcours à régler en tête
- **GIVEN** « BETHPAGE BLACK / Red » confirmé, « PAYNES VALLEY / Blue » en « Proposition à confirmer » et « CALA NOVA / White » « Introuvable sur SGT »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** « À régler », 2, liste « CALA NOVA · White » puis « PAYNES VALLEY · Blue », au-dessus de « Confirmés », 1

#### Scenario: Parcours sans ligne de rating
- **GIVEN** « THE SANCTUARY / White » sans ligne de rating
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** il est dans « À régler » avec « Sans rating », sans pastille de statut

### Requirement: Slope moyen des parcours
La page Parcours SHALL afficher sous son titre la moyenne, arrondie à l'entier, des slopes de tous les parcours qui ont une rating, un par parcours et tees, avec « slope moyen de vos parcours. 113 est la difficulté standard. ». La recherche MUST NOT changer cette valeur. Sans aucune rating, ni la valeur ni son texte ne s'affichent.

#### Scenario: Moyenne arrondie
- **GIVEN** trois parcours aux slopes 144, 131 et 120, et un quatrième sans rating
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la page affiche « 132 »

#### Scenario: Aucune rating
- **GIVEN** un seul parcours, sans rating
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la page ne montre ni slope moyen ni « 113 est la difficulté standard. »

### Requirement: Barre de slope
La ligne d'un parcours qui a une rating SHALL dessiner son slope sur une barre qui va de 55 à 155, avec une marque à 113. La barre est masquée aux lecteurs d'écran : le slope est écrit à côté. À l'ouverture de la page, les barres SHALL grandir depuis la gauche en 600 ms ; un tri, une recherche, un changement de page ou de groupe MUST NOT rejouer cette entrée. Sous mouvement réduit, elles sont entières dès la première image.

#### Scenario: Longueur de la barre
- **GIVEN** « BETHPAGE BLACK / Red » à 144 et « PALMILLA BEACH GOLF CLUB / Blue » à 108
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** leurs barres remplissent 89 % et 53 % de la largeur, et la marque est à 58 % sur les deux

#### Scenario: Tri sans entrée
- **GIVEN** la page Parcours ouverte depuis plus d'une seconde
- **WHEN** l'utilisateur touche « Nom »
- **THEN** les barres s'affichent entières d'un coup

### Requirement: Ouverture de la ligne d'un parcours
Toucher la ligne d'un parcours SHALL ouvrir son détail sur place, et la toucher de nouveau le referme. Une seule ligne est ouverte à la fois, sauf celles que garde « Ligne en attente de réponse » ; aucune ne l'est à l'arrivée sur la page. Refermer une ligne abandonne la saisie non enregistrée. Un parcours qui change de groupe MUST se refermer.

#### Scenario: Une ligne à la fois
- **GIVEN** la ligne de « BETHPAGE BLACK · Red » ouverte
- **WHEN** l'utilisateur touche « PAYNES VALLEY · Blue »
- **THEN** la ligne de « PAYNES VALLEY · Blue » s'ouvre et celle de « BETHPAGE BLACK · Red » se referme

#### Scenario: Champs pré-remplis
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144 et « PAYNES VALLEY / Blue » sans rating
- **WHEN** l'utilisateur ouvre l'une puis l'autre ligne
- **THEN** les champs de la première contiennent « 71,4 » et « 144 », ceux de la seconde sont vides

#### Scenario: Clavier et lecteur d'écran
- **WHEN** l'utilisateur atteint « BETHPAGE BLACK · Red » au clavier et appuie sur Entrée
- **THEN** la ligne s'ouvre, et son bouton passe de « réduit » à « développé »

#### Scenario: Proposition confirmée
- **GIVEN** la ligne ouverte de « PAYNES VALLEY · Blue » dans « À régler »
- **WHEN** l'utilisateur touche « Confirmer » et que le serveur répond
- **THEN** le parcours est dans « Confirmés », refermé, « Rating confirmée. » s'affiche, et la page n'a pas défilé

#### Scenario: Correction d'un parcours confirmé
- **GIVEN** la ligne ouverte de « BETHPAGE BLACK · Red », confirmé à 71,4 / 144
- **WHEN** l'utilisateur enregistre 70,0 et 130
- **THEN** la ligne reste ouverte et montre le slope 130 et « Rating 70,0 »

### Requirement: Focus d'une ligne refermée
Quand la réponse à une écriture referme sa ligne, ou qu'une ligne refermée quitte la page affichée, le focus SHALL passer au titre « Parcours », sans faire défiler la page, s'il était dans cette ligne ou sur aucun élément. S'il est ailleurs, il MUST NOT bouger.

#### Scenario: Confirmation sans autre geste
- **GIVEN** la ligne ouverte de « PAYNES VALLEY · Blue » dans « À régler »
- **WHEN** l'utilisateur touche « Confirmer » et que le serveur répond
- **THEN** le focus est sur le titre « Parcours », et la page n'a pas défilé

#### Scenario: Confirmation reçue pendant une frappe
- **GIVEN** la confirmation de « PAYNES VALLEY / Blue » sans réponse, et « 70 » tapé dans « Rating » de « BETHPAGE BLACK / Red », ouverte depuis
- **WHEN** le serveur répond
- **THEN** « PAYNES VALLEY · Blue » est dans « Confirmés », refermée, et le champ « Rating » de « BETHPAGE BLACK / Red » garde « 70 » et le focus

### Requirement: Ligne en attente de réponse
Une ligne dont une écriture attend sa réponse SHALL rester ouverte jusqu'à elle, même si l'utilisateur la touche ou en ouvre une autre. Si l'écriture est refusée, sous un champ ou par un message passager, ou échoue, la ligne reste ouverte avec sa saisie (sauf « Parcours modifié ailleurs pendant une saisie »), et ouvrir ou enregistrer une autre ligne MUST NOT la refermer. La toucher alors la referme et abandonne la saisie, comme une recherche, un tri ou un changement de page.

#### Scenario: Refus après l'ouverture d'une autre ligne
- **GIVEN** l'enregistrement de 71,4 et 160 pour « BETHPAGE BLACK / Red », sans réponse
- **WHEN** l'utilisateur touche « PAYNES VALLEY · Blue », puis que le serveur refuse
- **THEN** les deux lignes sont ouvertes, et « Slope entre 55 et 155 » s'affiche sous le slope de « BETHPAGE BLACK / Red »

#### Scenario: Confirmation refusée après l'ouverture d'une autre ligne
- **GIVEN** « PAYNES VALLEY / Blue » en « Proposition à confirmer » à l'écran, sa recherche relancée depuis un autre appareil, « 70 » tapé dans sa « Rating », et sa confirmation sans réponse
- **WHEN** l'utilisateur touche « BETHPAGE BLACK · Red », puis que le serveur refuse
- **THEN** « Aucune proposition à confirmer » s'affiche, les deux lignes sont ouvertes, « PAYNES VALLEY · Blue » garde « 70 », et les boutons d'envoi redeviennent actifs

#### Scenario: Ligne touchée pendant son attente
- **GIVEN** l'enregistrement de 71,4 et 160 pour « BETHPAGE BLACK / Red », sans réponse
- **WHEN** l'utilisateur touche « BETHPAGE BLACK · Red », puis que le serveur refuse
- **THEN** la ligne est restée ouverte, avec « 160 » et « Slope entre 55 et 155 »

#### Scenario: Ligne refusée puis refermée
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144, dont la saisie de 160 vient d'être refusée
- **WHEN** l'utilisateur touche « BETHPAGE BLACK · Red », puis la touche de nouveau
- **THEN** la ligne se referme, puis se rouvre avec « 71,4 » et « 144 », sans message

#### Scenario: Autre ligne enregistrée après un refus
- **GIVEN** la saisie de 160 refusée pour « BETHPAGE BLACK / Red », et « PAYNES VALLEY · Blue » ouverte ensuite
- **WHEN** l'utilisateur enregistre 72,0 et 130 pour « PAYNES VALLEY / Blue » et que le serveur accepte
- **THEN** la ligne de « BETHPAGE BLACK · Red » est toujours ouverte, avec « 160 » et « Slope entre 55 et 155 »

#### Scenario: Réussite après l'ouverture d'une autre ligne
- **GIVEN** la correction de « BETHPAGE BLACK / Red » à 70,0 et 130 sans réponse, et « PAYNES VALLEY · Blue » ouverte depuis
- **WHEN** le serveur accepte
- **THEN** « BETHPAGE BLACK · Red » se referme avec le slope 130, et « PAYNES VALLEY · Blue » reste ouverte

#### Scenario: Écriture sans réponse du serveur
- **GIVEN** l'enregistrement de 70,0 et 130 pour « BETHPAGE BLACK / Red », sans réponse
- **WHEN** le réseau tombe et que l'envoi échoue
- **THEN** la ligne reste ouverte avec « 70,0 » et « 130 », et « Enregistrer » redevient actif

### Requirement: Parcours modifié ailleurs pendant une saisie
Quand la réponse à une écriture refusée montre un parcours modifié depuis un autre appareil, l'état reçu SHALL l'emporter sur la saisie : la ligne se referme si le parcours a changé de groupe, et ses champs repartent de sa rating si elle a changé.

#### Scenario: Retrait refusé d'une rating déjà retirée
- **GIVEN** la ligne ouverte de « BETHPAGE BLACK · Red » dans « Confirmés », sa rating retirée depuis un autre appareil
- **WHEN** l'utilisateur touche « Retirer la rating » et que le serveur refuse
- **THEN** « Parcours déjà sans rating » s'affiche, et le parcours est dans « À régler », refermé, avec « Sans rating »

#### Scenario: Rating corrigée ailleurs
- **GIVEN** la ligne ouverte de « BETHPAGE BLACK · Red » à 71,4 / 144, corrigé à 70,0 / 130 depuis un autre appareil
- **WHEN** l'utilisateur enregistre 71,4 et 160, et que le serveur refuse
- **THEN** la ligne reste ouverte avec le slope 130, et ses champs contiennent « 70,0 » et « 130 »

### Requirement: Une écriture à la fois
Pendant qu'une écriture de la page Parcours attend sa réponse, les boutons d'envoi de toutes les lignes, la recherche, le tri et la pagination MUST être désactivés, et Entrée dans un champ n'envoie rien. Les autres lignes SHALL pouvoir s'ouvrir, se refermer et se remplir. Cette attente finit à la réponse, ou quand l'envoi échoue.

#### Scenario: Seconde écriture pendant une attente
- **GIVEN** l'enregistrement de 71,4 et 160 pour « BETHPAGE BLACK / Red », sans réponse
- **WHEN** l'utilisateur ouvre « PAYNES VALLEY · Blue », tape 72,0 et 130, et appuie sur Entrée
- **THEN** rien ne part : « Enregistrer », « Confirmer » et « Relancer la recherche » de « PAYNES VALLEY / Blue » sont désactivés ; après le refus de « BETHPAGE BLACK / Red », ils sont actifs, et les champs contiennent toujours « 72,0 » et « 130 »

#### Scenario: Tri pendant une écriture
- **WHEN** une écriture attend sa réponse
- **THEN** les trois tris, le champ de recherche et les flèches de page sont désactivés, puis redeviennent actifs à la réponse

### Requirement: Tri des parcours confirmés
Le groupe « Confirmés » SHALL proposer trois tris exclusifs : « Difficulté », choisi à l'arrivée, du slope le plus haut au plus bas, puis de la rating la plus haute à la plus basse ; « Récents », du dernier round joué au plus ancien ; « Nom ». À égalité, l'ordre du nom puis des tees s'applique, sans tenir compte de la casse. Sous « Récents », la date du dernier round remplace le nombre de rounds. Un tri revient à la première page et referme les lignes ouvertes.

#### Scenario: Difficulté et égalité de slope
- **GIVEN** « ROYAL NEW KENT / Red » à 67,8 / 134, « CALANOVA GOLF CLUB / Yellow » à 70,8 / 134 et « BETHPAGE BLACK / Red » à 71,4 / 144
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** l'ordre est « BETHPAGE BLACK », « CALANOVA GOLF CLUB », « ROYAL NEW KENT »

#### Scenario: Récents
- **GIVEN** « BETHPAGE BLACK / Red » joué le 2026-10-17 et le 2026-03-02, et « TUALATIN COUNTRY CLUB / White » le 2026-12-20
- **WHEN** l'utilisateur touche « Récents »
- **THEN** « TUALATIN COUNTRY CLUB » passe devant, et la méta de « BETHPAGE BLACK » finit par « 17.10.2026 »

#### Scenario: À régler garde son ordre
- **WHEN** l'utilisateur change de tri
- **THEN** l'ordre du groupe « À régler » ne change pas

### Requirement: Recherche dans la page Parcours
La page Parcours SHALL filtrer les deux groupes à chaque frappe dans « Chercher un parcours ». Un parcours reste affiché quand chaque mot tapé se trouve dans son nom, ses tees, son nom SGT ou son lieu SGT, sans tenir compte de la casse, des accents ni de la forme de l'apostrophe. Le nombre de chaque groupe suit le filtre et le nombre de parcours trouvés est annoncé. La frappe revient à la première page, referme les lignes ouvertes, et MUST NOT envoyer aucune requête.

#### Scenario: Accent et lieu
- **GIVEN** « MEMPHREMAGOG GOLF CLUB / Green », lieu SGT « Magog, Quebec, Canada », et « BETHPAGE BLACK / Red »
- **WHEN** l'utilisateur tape « québec »
- **THEN** seul « MEMPHREMAGOG GOLF CLUB · Green » reste, et aucune requête ne part

#### Scenario: Deux mots
- **GIVEN** « PAYNES VALLEY / Blue », « PAYNES VALLEY / White » et « HUNTERS POINT / Blue »
- **WHEN** l'utilisateur tape « blue pay »
- **THEN** seul « PAYNES VALLEY · Blue » reste

#### Scenario: Aucun résultat
- **WHEN** l'utilisateur tape « zzz »
- **THEN** les deux groupes, le tri et la pagination disparaissent, et la page affiche « Aucun parcours pour « zzz ». »

#### Scenario: Recherche effacée
- **GIVEN** « québec » dans le champ
- **WHEN** l'utilisateur touche « Effacer la recherche »
- **THEN** le champ est vide et garde le focus, et tous les parcours reviennent

### Requirement: Pagination des parcours confirmés
Au-delà de dix parcours confirmés affichables, le groupe SHALL en montrer dix par page, avec « 1–10 sur 25 » entre les boutons « Page précédente » et « Page suivante », de 44 px. Le bouton sans page à montrer est désactivé. Changer de page SHALL refermer les lignes ouvertes et ramener le titre « Confirmés », avec le focus, en haut de l'écran sans animation. Le groupe « À régler » MUST NOT être paginé.

#### Scenario: Trois pages
- **GIVEN** 25 parcours confirmés
- **WHEN** l'utilisateur touche « Page suivante » deux fois
- **THEN** la page montre 5 parcours et « 21–25 sur 25 », et « Page suivante » est désactivé

#### Scenario: Dix parcours
- **GIVEN** 10 parcours confirmés
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** les 10 parcours s'affichent, sans pagination

#### Scenario: Recherche depuis la troisième page
- **GIVEN** la troisième page affichée
- **WHEN** l'utilisateur tape une recherche qui garde 12 parcours confirmés
- **THEN** la page montre « 1–10 sur 12 »

### Requirement: Page affichée et parcours ouvert
La page affichée SHALL suivre le parcours confirmé qu'on vient d'ouvrir quand son rang change. Refermer cette ligne, en ouvrir une autre ou retirer sa rating MUST NOT changer la page affichée. Si elle n'existe plus, la dernière s'affiche. Une ligne en attente ou refusée reste affichée, en plus des dix, même quand son rang passe sur une autre page ; refermée, elle rejoint sa page.

#### Scenario: Correction qui change le rang
- **GIVEN** 25 parcours confirmés triés par difficulté, et la ligne ouverte du premier, à 144
- **WHEN** l'utilisateur corrige son slope à 100, le plus bas du groupe
- **THEN** la page montre « 21–25 sur 25 », avec ce parcours encore ouvert

#### Scenario: Parcours corrigé puis refermé
- **GIVEN** « 21–25 sur 25 » affiché après cette correction, avec le parcours corrigé ouvert
- **WHEN** l'utilisateur referme sa ligne, ou ouvre à la place une ligne de « À régler »
- **THEN** la page montre toujours « 21–25 sur 25 », avec le parcours corrigé, refermé

#### Scenario: Parcours corrigé puis retiré
- **GIVEN** « 21–25 sur 25 » affiché après cette correction, avec le parcours corrigé ouvert
- **WHEN** l'utilisateur touche « Retirer la rating » et que le serveur répond
- **THEN** le parcours est dans « À régler », refermé, et la page montre « 21–24 sur 24 »

#### Scenario: Ligne refusée et page qui change
- **GIVEN** 25 parcours confirmés triés par difficulté, le premier, « BETHPAGE BLACK / Red », avec sa saisie de 160 refusée, et « PAYNES VALLEY · Blue » ouverte sur la même page
- **WHEN** l'utilisateur corrige « PAYNES VALLEY / Blue » à 100, le plus bas du groupe, puis referme « BETHPAGE BLACK · Red »
- **THEN** la page passe à « 21–25 sur 25 » avec « BETHPAGE BLACK · Red » au-dessus, ouverte sur « 160 » et « Slope entre 55 et 155 » ; refermée, elle quitte cette page, « 21–25 sur 25 » reste, et le focus est sur « Parcours »

#### Scenario: Dernière page vidée
- **GIVEN** 11 parcours confirmés, et la deuxième page affichée
- **WHEN** l'utilisateur retire la rating du seul parcours de cette page
- **THEN** la page montre les 10 parcours restants, sans pagination

## MODIFIED Requirements

### Requirement: Saisie et correction à la main
Sur la page Parcours, le système SHALL permettre de saisir ou de corriger la rating et le slope de chaque parcours. La rating accepte une virgule ou un point et une décimale au plus ; le slope est un entier. Une valeur hors bornes, vide ou mal formée MUST être refusée sans rien enregistrer, avec « Rating entre 40,0 et 90,0 » ou « Slope entre 55 et 155 ». Une saisie acceptée entre aussitôt dans les calculs.

#### Scenario: Saisie acceptée
- **WHEN** l'utilisateur saisit « 71,4 » et « 144 » pour « BETHPAGE BLACK / Red »
- **THEN** la ligne du parcours affiche le slope 144 et « Rating 71,4 », et un message « Rating enregistrée. » s'affiche

#### Scenario: Point décimal
- **WHEN** l'utilisateur saisit « 90.0 » et « 155 »
- **THEN** la rating 90,0 et le slope 155 sont enregistrés

#### Scenario: Bornes basses incluses
- **WHEN** l'utilisateur saisit « 40,0 » et « 55 »
- **THEN** la rating 40,0 et le slope 55 sont enregistrés

#### Scenario: Slope hors bornes
- **WHEN** l'utilisateur saisit « 71,4 » et « 160 »
- **THEN** la saisie est refusée avec « Slope entre 55 et 155 » sous le champ du slope, et rien n'est enregistré

#### Scenario: Slope non entier
- **WHEN** l'utilisateur saisit « 71,4 » et « 144,5 »
- **THEN** la saisie est refusée avec « Slope entre 55 et 155 »

#### Scenario: Rating refusée
- **WHEN** l'utilisateur saisit pour la rating « 39,9 », « 90,1 », « 71,45 », « abc » ou rien, avec un slope de 144
- **THEN** la saisie est refusée avec « Rating entre 40,0 et 90,0 » sous le champ de la rating, et rien n'est enregistré

#### Scenario: Correction
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144 et la carte `IMG_3064` enregistrée
- **WHEN** l'utilisateur corrige à « 70,0 » et « 130 »
- **THEN** la ligne affiche le slope 130 et « Rating 70,0 », le différentiel de Gab vaut 1,7 et celui de Manu 15,6

#### Scenario: Parcours sans round
- **WHEN** une saisie vise un parcours et des tees sur lesquels aucun round n'est enregistré
- **THEN** elle est refusée avec « Parcours introuvable » et rien n'est enregistré

### Requirement: Retrait d'une rating
Sur la page Parcours, le système SHALL proposer « Retirer la rating » dans la ligne ouverte de chaque parcours qui a une rating, et sur lui seul. Le retrait efface la rating et le slope du parcours et de ses tees, sans tenir compte de la casse ni des espaces autour : le parcours redevient « sans rating », ses rounds se calculent de nouveau sur le par total du round et le slope 113, et le message « Rating retirée. » s'affiche.

#### Scenario: Rating retirée
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144 et la carte `IMG_3064` enregistrée
- **WHEN** l'utilisateur touche « Retirer la rating » sur la ligne de « BETHPAGE BLACK / Red »
- **THEN** la ligne passe dans « À régler », refermée, avec « Sans rating » ; rouverte, ses champs « Rating » et « Slope » sont vides ; le message « Rating retirée. » s'affiche, et les différentiels de Gab et de Manu valent 1,0 et 17,0

#### Scenario: Retrait sans tenir compte de la casse
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144
- **WHEN** une demande de retrait vise « bethpage black / RED »
- **THEN** « BETHPAGE BLACK / Red » redevient « sans rating »

#### Scenario: Parcours sans rating
- **GIVEN** « PAYNES VALLEY / Blue » sans rating
- **WHEN** l'utilisateur ouvre `/courses` et touche « PAYNES VALLEY · Blue »
- **THEN** la ligne de « PAYNES VALLEY / Blue » ne propose pas « Retirer la rating »

### Requirement: Page Parcours
Le système SHALL afficher une page Parcours qui liste chaque parcours connu, nom et tees, sur une ligne repliable. Sans round, la page affiche « Aucun parcours : enregistrez d'abord un round. ». La page MUST être une section de la barre de navigation, l'onglet « Parcours », et rester atteignable depuis la page d'un round par sa rating.

#### Scenario: Aucun parcours
- **GIVEN** une base sans round
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la page affiche « Aucun parcours : enregistrez d'abord un round. », sans slope moyen, recherche, tri ni pagination

#### Scenario: Navigation
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la barre garde ses quatre onglets et le bouton Importer, et marque « Parcours » comme section courante

#### Scenario: Ouverture par l'onglet
- **WHEN** l'utilisateur touche l'onglet « Parcours » depuis la page Rounds
- **THEN** la page Parcours s'ouvre

#### Scenario: Plus de lien depuis la liste des rounds
- **WHEN** l'utilisateur ouvre `/rounds`
- **THEN** la page n'affiche plus de lien « Parcours » à côté de son titre ; « Saisie manuelle » reste

#### Scenario: Depuis la page d'un round
- **WHEN** l'utilisateur touche la rating (« 71,4 / 144 » ou « SANS RATING ») sur la page d'un round
- **THEN** la page Parcours s'ouvre

#### Scenario: Sans session
- **GIVEN** un navigateur sans session
- **WHEN** il ouvre `/courses`, envoie une saisie de rating ou une demande de retrait
- **THEN** la lecture est redirigée vers `/login`, et la saisie comme le retrait ne changent rien

### Requirement: Bloc d'un parcours
Chaque ligne de la page Parcours SHALL montrer le nom suivi de « · » et des tees, puis « Rating 71,4 » ou « Sans rating », le par du round le plus récent joué dessus (« Par 71 ») et le nombre de rounds joués sur ce parcours et ces tees (« 3 rounds », « 1 round »). Un parcours qui a une rating montre en plus son slope et sa barre. Un parcours confirmé MUST NOT répéter « Confirmé » : son groupe le dit.

#### Scenario: Parcours sans rating
- **GIVEN** la carte `IMG_3064` enregistrée, sans rating, et 3 rounds sur ce parcours
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne montre « BETHPAGE BLACK » suivi de « · Red » et « Sans rating · Par 71 · 3 rounds », sans slope ni barre

#### Scenario: Parcours avec rating
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144, joué 1 fois
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne montre « BETHPAGE BLACK · Red », le slope 144, sa barre et « Rating 71,4 · Par 71 · 1 round », sans pastille

#### Scenario: Rating gardée pendant une nouvelle proposition
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144, dont la recherche relancée est en « Proposition à confirmer »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne est dans « À régler » avec le slope 144, sa barre, « Rating 71,4 » et la pastille « Proposition à confirmer »

### Requirement: Champs nommés par parcours
Sur la page Parcours, chaque champ de saisie et chaque bouton « Retirer la rating » SHALL porter un nom accessible qui nomme son parcours et ses tees, et la page MUST NOT défiler horizontalement à 320 px.

#### Scenario: Noms accessibles
- **WHEN** l'utilisateur ouvre `/courses`, touche « BETHPAGE BLACK · Red », puis « PAYNES VALLEY · Blue »
- **THEN** les champs s'appellent « Rating de BETHPAGE BLACK / Red » et « Slope de BETHPAGE BLACK / Red », puis « Rating de PAYNES VALLEY / Blue » et « Slope de PAYNES VALLEY / Blue »

#### Scenario: Bouton de retrait nommé
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144
- **WHEN** l'utilisateur ouvre `/courses` et touche « BETHPAGE BLACK · Red »
- **THEN** le bouton « Retirer la rating » de cette ligne s'appelle « Retirer la rating de BETHPAGE BLACK / Red »

#### Scenario: Téléphone
- **WHEN** l'utilisateur ouvre `/courses` sur un écran de 320 px
- **THEN** chaque ligne empile le parcours, sa barre et sa méta, la saisie d'une ligne ouverte tient dans l'écran, et la page ne défile pas horizontalement

### Requirement: Statuts de la recherche
Sur la page Parcours, chaque parcours de « À régler » qui a une ligne de rating SHALL afficher, sans l'ouvrir, l'état de sa recherche par l'un de ces libellés exacts : « Recherche en cours », « Proposition à confirmer », « Parcours SGT à choisir », « Tee à choisir », « Saisie manuelle », « Introuvable sur SGT » ou « Recherche échouée », suivi de sa note quand il en a une. L'état « Confirmé » se lit au groupe « Confirmés ».

#### Scenario: Recherche échouée
- **GIVEN** « PAYNES VALLEY / Blue » en échec avec la note « SGT injoignable »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne montre « Sans rating », « Recherche échouée » et « SGT injoignable »

#### Scenario: Rating confirmée
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne est dans « Confirmés » avec le slope 144 et « Rating 71,4 », sans statut ni note

### Requirement: Parcours SGT et proposition sur la page Parcours
Sur la page Parcours, la ligne ouverte d'un parcours dont un parcours SGT est retenu SHALL montrer son nom et son lieu SGT et les liens « Carte SGT » (image de carte) et « The Course View », ouverts dans un nouvel onglet. Il SHALL montrer selon son état la proposition avec « Confirmer », les tees lus chacun avec « Retenir », ou les candidats SGT chacun avec son lieu, son par, son lien « Carte SGT » et « Choisir ».

#### Scenario: Proposition à confirmer
- **GIVEN** la recherche de « BETHPAGE BLACK / Red » aboutie sur le parcours SGT 30
- **WHEN** l'utilisateur ouvre `/courses` et touche « BETHPAGE BLACK · Red »
- **THEN** la ligne montre « Sans rating », « SGT : Bethpage Black » et « Farmingdale, NY », « 71,4 / 144 » avec « Tee Red, lu sur la carte SGT », l'action « Confirmer », un lien « Carte SGT » vers `https://simulatorgolftour.com/public/assets/courseImages/scorecards/scorecard_30.jpg` et un lien « The Course View » vers `https://thecourseview.com/courses/bethpage-black`

#### Scenario: Lien The Course View d'un nom avec ponctuation
- **GIVEN** le parcours SGT retenu « Diamond Hawk Golf Course & Pub »
- **WHEN** l'utilisateur ouvre `/courses` et touche ce parcours
- **THEN** le lien « The Course View » mène à `https://thecourseview.com/courses/diamond-hawk-golf-course-pub`

#### Scenario: Candidats
- **GIVEN** « SANCTUARY COVE / Blue » à choisir entre « Sanctuary » (Sedalia, CO, par 72) et « The Pines Sanctuary Cove » (Hope Island, Queensland, Australia, par 72)
- **WHEN** l'utilisateur ouvre `/courses` et touche « SANCTUARY COVE · Blue »
- **THEN** la ligne liste les deux candidats avec leur lieu, « Par 72 », un lien « Carte SGT » et l'action « Choisir »

#### Scenario: Sans parcours SGT retenu
- **GIVEN** « CALA NOVA / White » « Introuvable sur SGT »
- **WHEN** l'utilisateur ouvre `/courses` et touche « CALA NOVA · White »
- **THEN** la ligne ne montre ni lien « Carte SGT », ni lien « The Course View »

### Requirement: Page Parcours rafraîchie pendant une recherche
Tant qu'au moins un parcours est « Recherche en cours », la page Parcours SHALL relire l'état des parcours toutes les 2 secondes, sans recharger la page, ni perdre une saisie en cours, ni changer la ligne ouverte, la recherche, le tri ou la page affichée, et MUST cesser de le faire dès qu'aucun parcours n'est en recherche.

#### Scenario: Recherche qui aboutit
- **GIVEN** la page Parcours ouverte avec « BETHPAGE BLACK / Red » en « Recherche en cours »
- **WHEN** la recherche aboutit
- **THEN** la ligne passe à « Proposition à confirmer » dans les 2 secondes, sans action de l'utilisateur

#### Scenario: Aucune recherche en cours
- **GIVEN** aucun parcours en « Recherche en cours »
- **WHEN** l'utilisateur laisse la page Parcours ouverte une minute
- **THEN** la page ne relit pas l'état des parcours

#### Scenario: Recherche qui aboutit sur une ligne ouverte
- **GIVEN** la ligne ouverte de « BETHPAGE BLACK / Red », en « Recherche en cours », avec « 71 » tapé dans « Rating »
- **WHEN** la recherche aboutit sur une proposition
- **THEN** la ligne reste ouverte, la proposition s'affiche et « Rating » contient toujours « 71 »

### Requirement: Confirmation d'une proposition
Sur la page Parcours, « Confirmer » SHALL enregistrer la rating et le slope proposés comme valeurs confirmées du parcours et de ses tees, passer le parcours à « Confirmé », recalculer l'historique de tous les joueurs qui ont un round sur ce parcours, et afficher « Rating confirmée. ».

#### Scenario: Confirmation
- **GIVEN** la carte `IMG_3064` enregistrée et la proposition 71,4 / 144 du tee Red pour « BETHPAGE BLACK / Red »
- **WHEN** l'utilisateur touche « Confirmer »
- **THEN** la ligne passe dans « Confirmés », refermée, avec le slope 144 et « Rating 71,4 », le message « Rating confirmée. » s'affiche, et les différentiels de Gab et de Manu sur cette carte passent de 1,0 à 0,5 et de 17,0 à 13,0

### Requirement: Choix d'un tee lu
Sur la page Parcours, « Retenir » sur un tee lu SHALL enregistrer sa rating et son slope comme valeurs confirmées du parcours, passer le parcours à « Confirmé », recalculer l'historique des joueurs du parcours, et afficher « Rating confirmée. ».

#### Scenario: Tee retenu
- **GIVEN** « BETHPAGE BLACK / Gold » en « Tee à choisir » avec les tees lus de la carte SGT 30
- **WHEN** l'utilisateur touche « Retenir » sur le tee White
- **THEN** la ligne passe dans « Confirmés », refermée, avec le slope 148 et « Rating 74,2 », et les rounds de « BETHPAGE BLACK / Gold » se calculent sur 74,2 et 148

### Requirement: Relance de la recherche
Sur la page Parcours, la ligne ouverte de chaque parcours qui a une ligne de rating SHALL proposer « Relancer la recherche ». La relance oublie le parcours SGT retenu, remet le parcours en « Recherche en cours », relance toute la recherche et affiche « Recherche relancée. ». Elle MUST NOT changer une rating confirmée avant une nouvelle confirmation. Deux relances rapprochées MUST donner une seule recherche exécutée.

#### Scenario: Recherche relancée sur un parcours confirmé
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144
- **WHEN** l'utilisateur relance la recherche et qu'elle aboutit sur une proposition
- **THEN** la ligne est dans « À régler » avec le slope 144, « Rating 71,4 » et « Proposition à confirmer », et les différentiels restent calculés sur 71,4 et 144 jusqu'à une nouvelle confirmation

#### Scenario: Relance après un échec
- **GIVEN** « PAYNES VALLEY / Blue » en « Recherche échouée », « SGT injoignable »
- **WHEN** l'utilisateur relance la recherche et que SGT répond
- **THEN** la note disparaît et le parcours passe à l'issue de la nouvelle recherche

#### Scenario: Double relance
- **WHEN** l'utilisateur relance deux fois la recherche de « PAYNES VALLEY / Blue » avant que la première ait fini
- **THEN** une seule lecture de la carte est faite et comptée dans le budget

### Requirement: Saisie à la main d'un parcours recherché
Une rating saisie à la main SHALL passer le parcours à « Confirmé », quel que soit l'état de sa recherche, et garder ce qui a été lu sur SGT. Une saisie pour une paire qui n'a pas encore de ligne MUST créer la ligne « Confirmé » sans lancer de recherche.

#### Scenario: Saisie pendant une proposition
- **GIVEN** la proposition 71,4 / 144 du tee Red pour « BETHPAGE BLACK / Red »
- **WHEN** l'utilisateur saisit « 71,0 » et « 140 »
- **THEN** la ligne passe dans « Confirmés », refermée, avec le slope 140 et « Rating 71,0 », et les rounds du parcours se calculent sur 71,0 et 140

### Requirement: Recherche gardée après un retrait
Le retrait d'une rating confirmée SHALL redonner au parcours l'état de sa dernière recherche : « Proposition à confirmer » s'il a une proposition lue, sinon « Tee à choisir » s'il a des tees lus, sinon « Parcours SGT à choisir » s'il a des candidats, sinon « Saisie manuelle ».

#### Scenario: Proposition qui revient
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144 depuis la proposition du tee Red
- **WHEN** l'utilisateur touche « Retirer la rating »
- **THEN** la ligne passe dans « À régler » avec « Sans rating » et « Proposition à confirmer » ; rouverte, elle propose « 71,4 / 144 », « Tee Red, lu sur la carte SGT »

#### Scenario: Rating saisie sans recherche
- **GIVEN** « PAYNES VALLEY / Blue » saisi à la main avant toute recherche
- **WHEN** l'utilisateur retire la rating
- **THEN** la ligne passe dans « À régler » avec « Sans rating » et « Saisie manuelle »

### Requirement: Actions de recherche nommées par parcours
Sur la page Parcours, chaque action de la recherche SHALL porter un nom accessible qui nomme son parcours et ses tees, ou son candidat : « Confirmer 71,4 / 144 pour BETHPAGE BLACK / Red », « Retenir le tee White pour BETHPAGE BLACK / Gold », « Choisir Sanctuary (Sedalia, CO) », « Relancer la recherche pour BETHPAGE BLACK / Red ». La page MUST NOT défiler horizontalement à 320 px, avec des candidats ou des tees lus.

#### Scenario: Noms accessibles
- **GIVEN** « BETHPAGE BLACK / Red » en « Proposition à confirmer » à 71,4 / 144
- **WHEN** l'utilisateur ouvre `/courses` et touche « BETHPAGE BLACK · Red »
- **THEN** les boutons de la ligne s'appellent « Confirmer 71,4 / 144 pour BETHPAGE BLACK / Red » et « Relancer la recherche pour BETHPAGE BLACK / Red »

#### Scenario: Téléphone avec candidats
- **GIVEN** « SANCTUARY COVE / Blue » avec deux candidats
- **WHEN** l'utilisateur ouvre `/courses` sur un écran de 320 px et touche « SANCTUARY COVE · Blue »
- **THEN** chaque candidat s'empile sous le parcours, et la page ne défile pas horizontalement

### Requirement: Mise en page de la page Parcours
À 390 px, la page Parcours SHALL suivre le design d'une page de section, de haut en bas : rangée du haut « Golf » (lien vers l'accueil) avec le nombre de parcours à droite, titre « Parcours », slope moyen, champ de recherche, groupe « À régler », groupe « Confirmés » avec son tri, ses lignes et sa pagination, puis le lien « Comment l’index est calculé ».

#### Scenario: Rangée du haut
- **GIVEN** 25 parcours connus
- **WHEN** l'utilisateur ouvre `/courses` à 390 px
- **THEN** la rangée du haut montre « Golf », lien vers l'accueil, et « 25 PARCOURS » à droite, sans lien de retour, et le titre « Parcours » commence 22 px sous la rangée

#### Scenario: En-tête d'un bloc
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144, joué 1 fois
- **WHEN** l'utilisateur ouvre `/courses` à 390 px
- **THEN** la ligne a 14 px de marge verticale et un filet dessous ; « BETHPAGE BLACK » est en Geist 600, 17 px, suivi de « · Red » en graisse 400 grise, « 144 » à droite en Geist Mono 500, 20 px ; dessous, la barre de 6 px, puis la méta en Geist Mono 500, 12 px, gris, et le chevron à droite

#### Scenario: Saisie
- **WHEN** l'utilisateur ouvre la ligne d'un parcours à 390 px
- **THEN** les champs « RATING » (indication « ex. 71,4 ») et « SLOPE » (indication « ex. 144 ») et le bouton plein « Enregistrer » sont sur une rangée de 48 px, en deux colonnes égales et une colonne au contenu, espacées de 8 px ; le texte des champs est en Geist Mono 500, 16 px

#### Scenario: Liens d'action
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144
- **WHEN** l'utilisateur ouvre sa ligne
- **THEN** « Relancer la recherche » et « Retirer la rating » s'affichent sous la saisie en liens soulignés, Geist 500, 13 px, gris, de 40 px de haut, et gardent leurs noms accessibles qui nomment le parcours et ses tees

#### Scenario: Téléphone étroit
- **GIVEN** un parcours ouvert dans chaque groupe, l'un après l'autre
- **WHEN** l'utilisateur ouvre `/courses` à 320 px
- **THEN** le slope moyen, la recherche, les trois tris et la pagination tiennent dans l'écran, et la page ne défile pas horizontalement

### Requirement: Recherche SGT dans le bloc d'un parcours
Une ligne de « À régler » SHALL montrer sous sa méta le statut de la recherche en pastille d'état, puis sa note. Ouverte, elle SHALL montrer au-dessus de la saisie tout ce que la recherche sur Simulator Golf Tour a trouvé (spec ci-dessus, « Statuts de la recherche » et « Parcours SGT et proposition sur la page Parcours ») : parcours SGT et ses liens, proposition, tees lus ou candidats et leurs actions. Une ligne de « Confirmés » montre, ouverte, son parcours SGT et ses liens.

#### Scenario: Couleur des statuts
- **WHEN** la page Parcours affiche les statuts de recherche
- **THEN** « Recherche en cours » est en `oklch(0.8 0.12 200)` ; « Proposition à confirmer », « Parcours SGT à choisir » et « Tee à choisir » en ambre `oklch(0.78 0.16 60)` ; « Recherche échouée » en `oklch(0.7 0.17 25)` ; « Saisie manuelle » et « Introuvable sur SGT » en pastille neutre ; la note suit en Geist 400, 13 px, gris

#### Scenario: Parcours SGT et liens
- **GIVEN** un parcours SGT retenu
- **WHEN** l'utilisateur ouvre sa ligne à 390 px
- **THEN** « SGT : {nom} » est en Geist 500, 14 px, son lieu en gris, et « Carte SGT » et « The Course View » sont des liens soulignés, Geist 500, 13 px, gris, de 40 px de haut

#### Scenario: Lignes de choix
- **GIVEN** des tees lus ou des candidats SGT
- **WHEN** l'utilisateur ouvre la ligne du parcours à 390 px
- **THEN** chaque tee ou candidat occupe une ligne de 52 px séparée par un filet `oklch(0.21 0.006 260)`, avec un bouton à contour de 44 px

#### Scenario: Proposition à confirmer
- **GIVEN** la recherche de « BETHPAGE BLACK / Red » aboutie sur le parcours SGT 30, sans rating
- **WHEN** l'utilisateur ouvre `/courses` à 390 px, puis touche « BETHPAGE BLACK · Red »
- **THEN** la ligne fermée montre « Sans rating » et la pastille ambre « Proposition à confirmer » ; ouverte, elle montre « SGT : Bethpage Black » et « Farmingdale, NY », les liens « Carte SGT » et « The Course View », puis « 71,4 / 144 » en Geist Mono 500, 24 px, « Tee Red, lu sur la carte SGT » dessous et le bouton plein « Confirmer » de 44 px, au-dessus de la saisie

#### Scenario: Recherche en cours
- **GIVEN** « CALANOVA GOLF CLUB / Yellow » en « Recherche en cours »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne fermée montre la pastille « Recherche en cours », texte `oklch(0.8 0.12 200)` sur fond `oklch(0.8 0.12 200 / 0.15)`, et l'indicateur d'attente à côté

#### Scenario: Candidats à 320 px
- **GIVEN** « SANCTUARY COVE / Blue » à choisir entre « Sanctuary » et « The Pines Sanctuary Cove »
- **WHEN** l'utilisateur ouvre sa ligne sur un écran de 320 px
- **THEN** chaque candidat occupe sa ligne avec son lieu, « Par 72 », son lien « Carte SGT » et le bouton « Choisir », et la page ne défile pas horizontalement

#### Scenario: Recherche échouée
- **GIVEN** « PAYNES VALLEY / Blue » en « Recherche échouée » avec la note « SGT injoignable »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne fermée montre la pastille rouge « Recherche échouée » et « SGT injoignable » en gris ; ouverte, elle propose « Relancer la recherche » sous la saisie

### Requirement: Noms longs dans les résultats SGT
Dès 320 px, sur la page Parcours, le nom d'un tee, celui d'un parcours SGT et son lieu SHALL se lire en entier, sur plusieurs lignes et à l'intérieur d'un mot s'il le faut. Une rating et son slope (« 77,1 / 155 ») MUST rester sur une même ligne.

#### Scenario: Lieu sans espace
- **GIVEN** un candidat situé à « Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, Wales »
- **WHEN** l'utilisateur ouvre `/courses` à 320 px et touche ce parcours
- **THEN** le lieu se lit en entier, et « Carte SGT » et « Choisir » sont dans l'écran

#### Scenario: Tee au nom long
- **GIVEN** un tee lu « Championship/Tournament Men Combo Blue-White » à 77,1 / 155
- **WHEN** l'utilisateur ouvre `/courses` à 320 px et touche ce parcours
- **THEN** le nom du tee passe à la ligne et « 77,1 / 155 » tient sur une ligne

#### Scenario: Proposition au nom long
- **GIVEN** une proposition du tee « Championship/Tournament Men Combo » à 77,1 / 155
- **WHEN** l'utilisateur ouvre `/courses` à 320 px et touche ce parcours
- **THEN** « 77,1 / 155 » tient sur une ligne et « Confirmer » est dans l'écran
