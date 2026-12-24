# Proposition : page Parcours, l'échelle de difficulté

## Why

La page Parcours se lit mal. Sur la base réelle, ses 25 parcours occupent 7 494 px à 390 px de large, et moins de deux tiennent à l'écran. Les 25 sont confirmés, donc il n'y a rien à y faire, mais chacun garde son formulaire ouvert, ses liens et sa pastille verte. Rien ne dit quel parcours est dur, ni lequel attend une décision.

Le mainteneur a choisi le prototype B, « L'échelle », parmi trois, et demandé en plus une recherche et une pagination. Aucune entrée de `ROADMAP.md` ne couvre ce besoin : ce changement ajoute l'entrée 30 `redesign-courses-page`. Il dépend de 29 (`polish-mobile-feel`), en cours, qui modifie les mêmes composants.

## What Changes

- **Slope moyen** du groupe en très grand en haut de page, avec le repère 113, la difficulté standard.
- **Deux groupes** : « À régler » d'abord, en ambre, absent quand tout est confirmé ; puis « Confirmés ».
- **Une ligne par parcours** au lieu d'un bloc : nom et tees, slope, barre de slope, rating, par et nombre de rounds. La pastille « · CONFIRMÉ » disparaît, le groupe le dit.
- **Le détail s'ouvre sur place**, une ligne à la fois : parcours SGT, proposition ou choix, saisie, relance et retrait. Une ligne dont l'envoi attend ou vient d'être refusé, sous un champ ou par un toast, reste ouverte en plus, avec sa saisie.
- **Une écriture à la fois** : pendant un envoi, les autres lignes s'ouvrent et se remplissent, mais leurs boutons d'envoi attendent la réponse. Aujourd'hui ils restent actifs, et un second envoi interrompt le premier, dont le refus n'arrive jamais. C'est la seule action retirée, le temps d'une réponse.
- **Recherche** par nom, tees ou lieu, sans tenir compte de la casse ni des accents.
- **Tri** des parcours confirmés : « Difficulté » (par défaut), « Récents », « Nom ».
- **Pagination** des parcours confirmés, dix par page. « À régler » n'est jamais paginé.
- Le serveur envoie en plus la date du dernier round de chaque parcours.

Non-objectifs :

- une page par parcours (entrée 22, `course-page`) ;
- arriver sur un parcours précis depuis la page d'un round ou la page Coups : ces liens ouvrent la page Parcours, comme aujourd'hui, et la recherche fait le reste ;
- garder la recherche, le tri ou la page dans l'adresse ;
- changer la recherche SGT, les bornes, les messages ou les calculs.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `course-ratings` : page Parcours en deux groupes de lignes repliables, une écriture à la fois, slope moyen, barre, recherche, tri, pagination.
- `loading-feedback` : pendant la saisie, le retrait, la confirmation ou la relance d'une rating, boutons d'envoi des autres lignes désactivés.
- `visual-theme` : contenu révélé et pastille neutre de la page Parcours.
- `development-seed-data`, `legacy-import` : ce que la page Parcours montre d'une rating confirmée.

## Impact

- Front : `pages/courses/index.tsx`, `components/courses/*`, `lib/courses.ts` (nouveau), `segmented-control` ouvert à trois positions et partagé avec la page Coups, `SectionLabel`.
- PHP : `CourseOverview` ajoute `lastPlayedOn`, lu sur le round déjà chargé. Aucune requête, route, migration ou dépendance de plus.
- Accès et confidentialité : rien ne change. La page reste derrière le code d'accès. La recherche se fait dans le navigateur : le texte tapé ne part nulle part.
- `virtual-match` ne touche pas la page Parcours.
- Documentation : `DESIGN.md`, `ROADMAP.md`, `CHANGELOG.md`, `ARCHITECTURE.md` et la carte `courses-and-players.md` du skill `verify-golf-handicaps`. Pas d'ADR : aucun motif d'architecture nouveau.
- Retour arrière : annuler les commits. Aucune donnée n'est écrite.
