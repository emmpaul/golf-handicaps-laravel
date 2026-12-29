# Proposition : régler les points mineurs de la pull request #106

## Why

La pull request #106 a corrigé l'onglet courant, l'en-tête Handicaps, la connexion et l'échelle des barres. Sa revue a laissé huit points mineurs (issue #107) : un ancien index qui réapparaît 140 ms à l'écran, des specs qui en disent trop ou pas assez, et des corrections que les tests ne gardent pas. Sans suite, une régression sur ces quatre écrans passerait inaperçue.

## What Changes

- **Index qui s'efface au changement de joueur.** Quand l'index du joueur affiché vient de changer (son propre onglet retouché après un round enregistré ailleurs), toucher un autre joueur efface l'index qu'on vient de lire. Aujourd'hui, l'index d'avant revient à l'écran pendant l'effacement. C'est le seul changement de comportement.
- **Échelle des barres.** La spec dit les deux règles que le code applique déjà : aucune barre sous 4 px, et 110 px pour 1,0 quand tous les différentiels dessinés sont sous 1,0. Un test garde chacune.
- **Fragment d'adresse.** La spec ne parle plus de « la page affichée » en général. Elle nomme les quatre usages corrigés : onglet courant, préchargement, accueil dans la rangée du haut, entrée de page. Elle gagne deux scénarios de retour par l'historique, seul moment où le défaut se voyait. Un test garde « Golf » sans lien sur l'accueil.
- **Connexion sans réponse.** La spec dit ce que devient le champ quand le réseau tombe pendant un second envoi : le refus précédent revient. Un test joue ce parcours avec le vrai formulaire d'Inertia, car celui qui existe simule les erreurs et ne verrait pas la régression.
- **Moment du défaut.** `CHANGELOG.md` et la carte du skill `verify-golf-handicaps` situent le défaut du fragment à l'ouverture de la page. Il n'apparaissait qu'au retour par l'historique : les deux textes sont corrigés.
- **Preuves à l'écran.** La carte du skill gagne « Premier round d'un joueur » et « Session fermée entre-temps », que la passe navigateur rejoue.
- **Lisibilité.** Le ternaire imbriqué de `differential-bars.test.tsx` disparaît, sans effet sur le test.

Non-objectifs :

- le bandeau « Hors ligne », qui ne retrouve pas l'heure de la copie sur l'adresse absolue que rend l'historique : le défaut reste, et la spec cesse d'affirmer le contraire ;
- annoncer la panne de réseau sur `/login`, qui n'affiche aucun message éphémère ;
- réécrire `openspec/changes/archive/2026-12-28-fix-tabs-login-and-bar-scale/` : un changement archivé raconte l'état de sa date. Le fait corrigé est dans `design.md`, sous « Context » ;
- changer la hauteur d'une barre, la durée d'une animation ou un texte affiché.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `app-shell` : « Fragment d'adresse ignoré » est bornée à ses quatre usages et gagne deux scénarios.
- `handicap-index` : « Échelle du graphique des différentiels » dit les deux planchers ; « Joueur relu à chaque changement d'onglet » gagne le scénario de l'index changé, puis d'un autre joueur choisi.
- `loading-feedback` : « Attente de l'ouverture de session » gagne le scénario de l'envoi sans réponse.

## Impact

- **Code** : `resources/js/lib/motion.ts`. Commentaires seuls dans `resources/js/components/handicaps/differential-bars.tsx`.
- **Tests** : `tests/motion.test.tsx`, `components/handicaps/differential-bars.test.tsx`, `layouts/app-layout.test.tsx` et un fichier nouveau, `tests/pages/login-visit.test.tsx`, sous `resources/js/`.
- **Documentation** : `DESIGN.md`, `CHANGELOG.md`, `access.md` et `handicaps.md` de la carte du skill.
- **Serveur** : aucune route, migration, requête ni dépendance.
- **Accès et confidentialité** : rien ne change. La relecture d'un joueur exige toujours la session du code d'accès, et aucune donnée de plus n'est envoyée.
- **Dépendances** : `fix-tabs-login-and-bar-scale`, fusionné et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées et ne touchent aucune des exigences modifiées ici.
- **Retour arrière** : annuler les commits.
