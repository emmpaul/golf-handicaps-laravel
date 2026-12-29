# Proposition : fiabiliser les outils d'agent et retirer leurs restes

## Why

Trois bogues du pipeline et de la passe navigateur font perdre du temps au mainteneur (issue GitHub 98, audit du 25 décembre 2026) :

- **BUG-4** : pour savoir si Chrome est disponible, le pipeline lance `make browser` puis `make dev-stop`. Le `make dev` du mainteneur s'arrête, `public/hot` disparaît et le Chrome qu'il avait ouvert se ferme, sans un mot dans le terminal.
- **BUG-1** : `drive` répond « Aucun navigateur n'écoute … : make browser » même quand un navigateur répond mais refuse le pilotage. `make browser` ne relance alors rien, `drive doctor` marque « navigateur » ✓, et la commande suivante échoue avec le même message.
- **BUG-6** : un verrou libéré au moment où une autre exécution le prend donne une erreur `ENOENT … rename` brute, alors que la place est libre. Sur un disque sans liens physiques, cette erreur sort à chaque lancement.

Les constats ont été revérifiés sur le commit 19a1601, puis les correctifs et le ménage essayés dans une copie jetable (design, « Context »).

## What Changes

- **Vérification du navigateur** : elle ne touche plus à Vite ni à un Chrome ouvert avant le lancement du pipeline. Elle ferme celui qu'elle a ouvert, ou qu'une session a laissé. Le pipeline ferme aussi ce dernier à la fin de l'exécution, arrêt et Ctrl+C compris : la reprise trouve la place libre.
- **`make browser-stop`**, nouvelle cible : ferme le Chrome de `make browser` et rien d'autre. `make dev-stop` l'appelle et garde son effet.
- **`drive`** : quand un navigateur répond mais refuse le pilotage, le message le dit, donne la cause et indique `make browser-stop`, puis `make browser`. `drive doctor` essaie la même connexion et marque « navigateur » ✗ dans ce cas.
- **Verrou** : une place libérée entre-temps se prend. Un verrou que le disque refuse de poser donne un message qui le dit, avec la cause.
- **Tests** : `make test-frontend` lance aussi ceux de `.ai/skills`, où `drive.ts` reçoit son premier test.
- **Ménage**, sans effet sur le comportement, environ 17 lignes : L45-1, L45-2, L45-3, L47-1, L47-2, L47-3, L44-2, L44-3 et L01-13.

Trois constats de ménage de l'issue ne sont pas suivis :

- **L46-1** : `Stop` n'est plus vide. Depuis `issue-factory`, elle porte la suite à faire (`next`), que `runPipeline` lit.
- **L44-1** : `world.state()` n'est plus à usage unique. Sept assertions de `pipeline.test.ts` s'en servent.
- **L45-4** : l'issue le réserve au cas où l'on retouche ces helpers, ce que ce changement ne fait pas.

Non-objectifs :

- piloter l'application pendant que `make dev` tourne : la passe navigateur demande les assets compilés, et `drive doctor` indique toujours `make dev-stop` dans ce cas ;
- partager un Chrome entre le mainteneur et une session : la règle « une seule vérification à la fois » reste ;
- faire marcher le verrou sur un disque sans liens physiques ;
- changer le nettoyage du skill, qui garde `make dev-stop`.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `ai-pipeline` : le verrou libéré ou impossible à poser ; nouvelle exigence sur ce que la vérification du navigateur et la fin de l'exécution laissent ouvert.
- `browser-verification` : nouvelle exigence, un échec de connexion dit si le navigateur est absent ou s'il refuse le pilotage.
- `local-development-environment` : « Navigateur jetable » gagne `make browser-stop`.
- `quality-gates` : `make test-frontend` couvre `.ai/skills`.

## Impact

- **Code** : `.sandcastle/`, `Makefile`, `vite.config.ts`, `drive.ts` et `SKILL.md` du skill `verify-golf-handicaps`, `tests/Feature/MakefileHelpTest.php`, `CHANGELOG.md`.
- **Application** : aucune page, route, table ni dépendance ne change. Rien ne part en production.
- **Accès et confidentialité** : rien ne change. La cause ajoutée au message de `drive` passe par le masquage du code d'accès, comme toute sa sortie.
- **Dépendances** : aucune. Les quatre changements encore ouverts ont toutes leurs tâches cochées. `issue-factory` modifie aussi `ai-pipeline`, mais pas les mêmes exigences : l'ordre d'archivage est libre.
- **Retour arrière** : annuler la pull request. Aucune donnée ni aucun fichier d'état ne change de forme.
