# Proposition : réunir l'état de la liste des parcours

## Why

La page Parcours mêle son dessin et les règles de sa liste (issue GitHub 80). Quelle ligne est ouverte, laquelle reste ouverte après un refus, quelle page s'affiche, où va le focus : ces règles se partagent entre cinq états, trois refs, trois corrections faites pendant le rendu et un effet, dans un composant de 429 lignes. Pour en changer une, il faut les connaître toutes, et chacune ne se teste qu'en rendant la page, dans un fichier de 2435 lignes.

Aucun bogue n'a été trouvé : c'est un problème de localité et de surface de test.

Les changements dont celui-ci dépend sont archivés : `redesign-courses-page`, qui a écrit ces règles, `single-write-outcome`, qui a sorti l'écriture en cours, et `unify-round-editor-state`, qui sert de modèle.

## What Changes

- L'état de la liste tient dans un seul module, testé sans rendu. Il reçoit les parcours et des gestes, et rend les lignes des deux groupes, leurs nombres, la page, les lignes ouvertes et la destination du focus.
- La page garde le dessin, la relecture toutes les 2 s, l'envoi des écritures, et l'application du focus et du défilement.
- Onze tests de la page passent au module. Le design (D5) nomme ce qui couvre chacun.
- Ce choix remplace le design D4 de `redesign-courses-page` (archivé), qui plaçait cet état dans le composant de la page. Les règles que D4 décrit restent les mêmes.

Non-objectifs :

- changer un comportement, un texte ou l'aspect de la page Parcours ;
- changer la façon d'envoyer une écriture ou d'en lire l'issue (ADR 0018) ;
- garder l'état de la liste d'une visite à l'autre ou dans l'adresse ;
- déplacer la saisie d'une ligne, qui reste dans son formulaire ;
- créer une liste paginée ou un accordéon réutilisable.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune. La spec `course-ratings` décrit déjà ce comportement, qui ne change pas : « Ouverture de la ligne d'un parcours », « Focus d'une ligne refermée », « Ligne en attente de réponse », « Une écriture à la fois », « Tri des parcours confirmés », « Recherche dans la page Parcours », « Pagination des parcours confirmés » et « Page affichée et parcours ouvert ». `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- Front seulement : `pages/courses/index.tsx` et un nouveau `components/courses/list-state.ts`, sous `resources/js/`. Les composants de la page et `lib/courses.ts` ne changent pas.
- Tests : un nouveau `list-state.test.ts`, des parcours d'essai partagés, et `courses.test.tsx` allégé.
- Documentation : `ARCHITECTURE.md`, `DESIGN.md` et `CHANGELOG.md`. Pas d'ADR nouvelle (design D6).
- Aucune route, aucune migration, aucune dépendance.
- Accès et confidentialité : rien ne change. La page reste derrière la session du code d'accès, et l'état ne sort pas de l'onglet.
- Changements ouverts : `virtual-match` et `isolate-demo-round-draws` n'ont plus de tâche ouverte et attendent leur archivage. Aucun conflit.
- Retour arrière : annuler les commits. Aucune donnée n'est écrite autrement.
