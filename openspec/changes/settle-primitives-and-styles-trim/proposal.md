# Proposition : régler les points mineurs de la pull request #114

## Why

La pull request #114 (changement archivé `remove-unused-primitives-and-styles`) a laissé des points mineurs, repris par l'issue #115. Deux textes encore en vigueur sont faux et peuvent induire une prochaine session en erreur :

- le scénario « Parcours confirmé » de `visual-theme` refuse toute pastille à un parcours « avec sa rating confirmée 71,4 / 144 ». `course-ratings` exige pourtant « Proposition à confirmer » quand la recherche de ce même parcours est relancée. Lu à la lettre, le premier ferait retirer cette pastille ;
- le commentaire du test du contour de focus présente la règle de `base.css` comme la seule source du contour hors de `components/ui`. Quatre composants écrivent encore le leur, et ce test ne les couvre pas. La ligne « Focus » de `DESIGN.md` dit la même chose.

## What Changes

- **Spec `visual-theme`** : le scénario « Parcours confirmé » part d'un parcours du groupe « Confirmés », et non plus d'une rating confirmée.
- **`resources/js/tests/touch-styles.test.ts`** : le commentaire se limite aux contrôles sans classe de contour et nomme ceux que le test ne couvre pas. Les attentes ne changent pas.
- **`DESIGN.md`, ligne « Focus »** : elle nomme les quatre composants qui écrivent encore leur contour.
- **`CHANGELOG.md`** : une ligne pour `DESIGN.md`.

Points de l'issue sans modification à faire (design, « Context » et D3) :

- `DESIGN.md` n'annonce déjà plus de garde-fou sur les chiffres en Geist Mono ;
- les tâches 4.1 et 6.1 archivées restent telles quelles. Le relevé de 6.1 est bien parti de ef72b66, et la preuve qui manquait à 4.1 est donnée dans le design.

Non-objectifs :

- retirer ou changer les classes de contour des quatre composants, ou leur ajouter un test ;
- trancher l'écart entre la tuile d'import, dont le contour est tracé à l'intérieur, et l'exigence « Focus visible au clavier », qui demande un décalage de 2 px : il est antérieur et demande son propre changement ;
- changer un écran, un style ou le code de l'application.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `visual-theme` : dans « Pastilles d'état », le scénario « Parcours confirmé » vise le groupe « Confirmés ».

## Impact

- **Documentation** : la spec `visual-theme`, `DESIGN.md` et `CHANGELOG.md`.
- **Tests** : un commentaire.
- **Code, base, routes, paquets, production** : rien ne change.
- **Accès et confidentialité** : rien ne change. La page Parcours exige toujours la session du code d'accès.
- **Changements dont celui-ci dépend** : `remove-unused-primitives-and-styles`, terminé et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées et ne touchent pas `visual-theme`.
- **Retour arrière** : annuler la pull request. Aucune donnée ne change.
