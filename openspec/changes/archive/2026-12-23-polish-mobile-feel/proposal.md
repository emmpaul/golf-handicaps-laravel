# Proposition : cinq passes de finition sur téléphone

## Why

Le mainteneur demande de passer cinq skills sur l'application, dans cet ordre, en appliquant les correctifs de chacun avant le suivant : `break-ui`, `fix-layout-shift`, `mobile-native`, `review-animations`, `emil-design-eng`. Leur passage pendant la proposition montre des défauts réels : « Éloïse » s'écrit « ELOIS » sur la carte de score, le bloc STATS pousse la liste des rounds de 489 px en arrivant, « Enregistrer » monte de 30 px sous le doigt, et retirer un alias demande de viser 24 px.

Aucune entrée de `ROADMAP.md` ne couvre ce besoin : ce changement ajoute l'entrée 29 `polish-mobile-feel`. Ses dépendances, 26 (`revealed-content-and-press-feedback`) et 28 (`withstand-worst-case-data`), sont archivées.

## What Changes

Une section de `tasks.md` par skill, chacune vérifiée et commitée avant la suivante.

1. **`break-ui`**. Le changement 28 l'a déjà passé : les noms longs, l'écriture arabe et les états d'import tiennent à 320 px. Restent :
    - les accents et cédilles des noms, rognés sur six pages (« É », « Ç », et la virgule entre deux gagnants) ;
    - une photo d'import introuvable, qui montre l'icône d'image brisée du navigateur.
2. **`fix-layout-shift`**.
    - Le bloc STATS arrive avec la page Handicaps, plus après elle.
    - Une attente ou un refus d'une ligne s'affiche dans une place réservée : ni bouton, ni champ, ni ligne ne bouge. Concerne la connexion, les joueurs, les ratings, l'éditeur, la sauvegarde automatique d'une correction, les imports, les photos en attente d'envoi et les deux feuilles de suppression.
    - Le bandeau « Hors ligne » devient une pilule flottante au-dessus de la barre d'onglets (décision du mainteneur), ou de la barre d'enregistrement dans l'éditeur. Elle porte l'ombre unique du design. Hors de l'éditeur, page défilée jusqu'en bas, elle peut couvrir la ligne de version, et elle seule ; cette ligne fait désormais 44 px de haut à toute largeur. Son texte est annoncé par une région à part, qui reste la même d'une page à l'autre.
    - Sur ordinateur, la colonne garde sa place quand la barre de défilement apparaît.
3. **`mobile-native`**.
    - Chaque lien et bouton trop petit reçoit une zone de toucher de 44 px, sans changer de dessin, « Voir le round existant », le sélecteur de mode et les flèches du calendrier compris. Un lien écrit dans une phrase n'est pas visé.
    - Un double toucher ne zoome plus la page, un appui long ne sélectionne plus le texte d'un bouton.
    - iOS ne corrige plus un nom de joueur, un alias ou un parcours pendant la saisie.
    - Les effets de survol ne s'appliquent qu'à une souris ou un pavé tactile.
4. **`review-animations`** (décision du mainteneur : les écarts à la spec et les fermetures seulement).
    - L'appui sur un onglet de joueur et sur « Enregistrer » dure 150 ms, comme la spec le demande, au lieu de 300. Le survol d'une tuile d'import dure 200 ms, au lieu de 150.
    - La feuille de confirmation se ferme en 250 ms au lieu de 400, le calendrier en 150 ms au lieu de 250.
    - Le calendrier peut être fermé pendant son ouverture sans saut.
5. **`emil-design-eng`**. Tout ce qui se touche répond à l'appui : tous les liens texte, ratings, liens d'un message et ligne de version compris, « Modifier », « Supprimer », retrait d'un alias, ligne d'un joueur de la page Coups, sélecteur de mode, « Distances ».

Non-objectifs :

- raccourcir les entrées de la maquette (page en 420 ms, barres en 600 et 700 ms, changement d'index) ou la sortie du toast ;
- la bascule « Demo data / Worst case » de `break-ui`, écartée par le changement 28 ;
- bloquer le geste « tirer pour recharger », utile dans une application qui se lit comme un document ;
- redimensionner la page à l'ouverture du clavier Android (`interactive-widget`) : la barre d'onglets et la barre d'enregistrement remonteraient sur le contenu ;
- garder les fondus sous mouvement réduit : la spec demande l'état final sans fondu ;
- agrandir les jours du calendrier sous 348 px de large, réduits pour que la semaine tienne dans l'écran ;
- animer une hauteur, ajouter une dépendance, versionner un test navigateur.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `visual-theme` : noms accentués entiers, ombre étendue à la pilule « Hors ligne » et au calendrier, qui la porte déjà, fermeture de la feuille et du calendrier, appui sur les liens et les contrôles restants.
- `scorecard-import` : miniature d'une photo introuvable.
- `handicap-index` : bloc STATS présent à l'ouverture de la page.
- `loading-feedback` : attente et refus sans décalage ; à la fin de l'attente, la place réservée reste.
- `offline-mode` : place du bandeau « Hors ligne ».
- `app-shell` : zones de toucher, gestes du système, saisie des noms, largeur stable sur ordinateur, ligne de version que la pilule « Hors ligne » peut couvrir.

## Impact

- Front : `resources/css/app.css` et `base.css`, les primitives `alert-dialog`, `calendar`, `popover` et `pending`, le layout, le bandeau hors ligne et les composants cités ci-dessus. Un composant nouveau, `form-status`.
- PHP : `HandicapController::index` seulement. La prop `scoringStats` n'est plus différée. Coût mesuré sur la base locale : une requête et 1,5 ms par affichage ; une requête HTTP de moins.
- Aucune route, migration, règle de validation ou dépendance nouvelle. `tw-animate-css` est retirée : le calendrier était seul à s'en servir (accord du mainteneur).
- Accès et confidentialité : rien ne change. Aucune page nouvelle ; la copie hors ligne de la page Handicaps contient désormais les statistiques déjà visibles sur cette page. Une copie gardée avant ce changement s'affiche sans elles.
- `virtual-match`, en cours, touche `round-scorecard`, `net-leaderboard` et `strokes-planner` : voir les risques de `design.md`.
- Le changement est mené par `make pipeline`, donc en une seule pull request. Ses sessions ne chargent aucun skill personnel : les tâches font lire chaque `SKILL.md` par son chemin, sous `~/.claude/skills/`.
- Documentation : `DESIGN.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `CHANGELOG.md` et la carte du skill `verify-golf-handicaps`.
- Retour arrière : annuler les commits, section par section au besoin. Aucune donnée n'est écrite.
