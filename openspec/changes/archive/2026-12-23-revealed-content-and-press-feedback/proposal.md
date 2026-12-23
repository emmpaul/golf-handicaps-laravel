# Proposition : contenu révélé et appui des boutons

## Why

Les grands moments de l'application sont animés (entrée de page, onglets, barres, feuille, toast), mais deux manques restent. Au toucher, presque aucun bouton ne répond : « Vérifier », « Ajouter » ou « Confirmer » ne donnent aucun signe avant la réponse du serveur. Et le contenu qui arrive après l'ouverture d'une page surgit d'un coup, parfois sans geste de l'utilisateur, comme « Vérifier » quand la lecture d'une carte se termine.

Aucune entrée de `ROADMAP.md` ne couvre ce besoin. Ce changement ajoute l'entrée 26 `revealed-content-and-press-feedback` ; le numéro 25 est réservé à `virtual-match`, en cours et sans rapport. Sa dépendance, la refonte visuelle (`visual-redesign`), est archivée.

## What Changes

- Tout bouton actif, plein, à contour ou carré à icône seule, s'enfonce à l'appui : échelle 0,98, ou 0,92 pour un bouton carré à icône seule, où 0,98 déplacerait moins d'un pixel. Les flèches de mois du calendrier sont de ceux-là ; ses jours, qui portent un nombre, prennent 0,98. La rangée « imports à vérifier » de l'accueil passe à l'opacité 0,6, comme les autres lignes de liste.
- Un seul motif, le « contenu révélé » (opacité 0 à 1, 6 px plus haut vers sa place, 250 ms), pour le contenu ajouté après l'ouverture de la page :
    - les actions d'un import dont la lecture se termine, réussie ou non, corbeille comprise ;
    - le parcours SGT et la proposition ou les choix d'une recherche qui se termine ;
    - les blocs de coups, dès le deuxième joueur coché ;
    - les formulaires d'un joueur ouverts par « Modifier » ;
    - le contenu du bloc « Distances » de l'éditeur.
- Une pastille d'état qui change de couleur le fait en 300 ms.
- Un contenu présent à l'ouverture de la page arrive avec elle, sans entrée propre. Sous mouvement réduit, le contenu révélé est en place dès la première image.

Non-objectifs :

- animer une hauteur : la règle de `DESIGN.md` ne change pas, le contenu qui suit se décale d'un coup comme aujourd'hui ;
- animer une fermeture ou un retrait ;
- animer la raison d'un échec (« Budget IA du mois atteint ») ou la note d'une recherche (« SGT injoignable ») : ces lignes de texte s'affichent d'un coup, avec le nouvel état de leur ligne ;
- l'alerte « Ce round semble déjà enregistré » de l'éditeur : il faut d'abord vérifier à l'écran si la barre collée en bas la recouvre ;
- l'arrivée du bloc STATS, qui est un décalage de mise en page et non un manque d'animation ;
- l'appui des liens texte (« Modifier », « Relancer la recherche », « Comment l'index est calculé ») et du retrait d'un alias ;
- toute modification des animations existantes, et toute nouvelle dépendance.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `visual-theme` : cinq exigences ajoutées, sur l'appui des boutons, le contenu révélé, les textes d'un résultat affichés d'un coup, le contenu déjà présent à l'ouverture et le changement de couleur d'une pastille. Les exigences existantes, dont « Animations du design », ne changent pas : ces mouvements sont des ajouts au design, pas des reprises.

## Impact

- Front seulement : `components/ui/button.tsx`, `components/ui/calendar.tsx`, `components/ui/badge.tsx`, `lib/motion.ts`, `resources/css/app.css`, les pages Accueil, Parcours et Joueurs, et les composants des imports, des parcours, des coups et de l'éditeur de round (« Ajouter une ligne », bloc « Distances »).
- Aucun effet sur les domaines PHP, les routes, la base ou les requêtes. Le rechargement toutes les 2 s des imports et des recherches reste le même.
- Accès et confidentialité : rien ne change. Aucune page nouvelle, aucune donnée envoyée ou gardée de plus.
- Documentation : `DESIGN.md` (« Mouvement »), `ROADMAP.md`, `CHANGELOG.md` et la carte des fonctionnalités du skill `verify-golf-handicaps`.
- Retour arrière : annuler le commit suffit. Aucune donnée n'est écrite.
