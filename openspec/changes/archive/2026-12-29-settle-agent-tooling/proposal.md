# Proposition : régler les points mineurs de la pull request #126

## Why

La pull request #126 (changement archivé `harden-agent-tooling`) a laissé huit points mineurs, repris par l'issue #127. Relus dans le dépôt, une partie est déjà réglée ou n'a plus d'objet. Il reste :

- `drive` dit « Aucun navigateur n'écoute : make browser » quand un autre programme tient le port 9333. `make browser` ne peut pas prendre ce port : il échoue après 15 s, et l'agent tourne en rond ;
- `make browser` n'a qu'un profil et qu'un `chrome.pid` pour tous les ports. Si son Chrome vit déjà sur un autre port, ou est figé, le relancer écrase ce PID et échoue après 15 s : `make browser-stop` et le pipeline ne savent plus le fermer. Conseiller un autre `CDP_PORT` rend ce cas plus fréquent ;
- le skill `verify-golf-handicaps` ne dit pas quoi faire si un navigateur refuse le pilotage avant que la session ait rien lancé. Le message lui indique `make browser-stop`, qui peut fermer le Chrome du mainteneur ou d'un autre agent ;
- la spec `ai-pipeline` n'annonce pas que le Chrome ouvert par le mainteneur pendant l'exécution est fermé lui aussi ;
- aucun scénario ni test ne couvre le verrou sur un disque en lecture seule. Si le dossier des exécutions n'existe pas encore, l'erreur sort toujours brute.

## What Changes

- **`drive`** : un troisième message, quand le port est tenu par un programme qui ne répond pas comme un navigateur. Il indique de choisir un autre `CDP_PORT`. `drive doctor` le reprend.
- **`make browser`** : s'il échoue après 15 s, il ferme le Chrome qu'il vient de lancer. Sans cela, ce Chrome garde le profil, et le relancer sur un autre `CDP_PORT` échoue aussi (design, « Context »).
- **`make browser`, Chrome déjà lancé** : si le sien vit déjà sans répondre sur l'adresse demandée, il refuse aussitôt, nomme son PID et ne touche à rien.
- **`make browser-stop`** : il attend la fin du Chrome, et le force à s'arrêter après 5 s. Un Chrome figé survit au signal actuel, alors que `chrome.pid` est supprimé.
- **Skill, ouverture** : la place est prise si un navigateur répond déjà, qu'il se laisse piloter ou non. La session s'arrête sans lancer `make browser-stop`. Si un autre programme tient le port, elle en choisit un autre. Si `make browser` annonce alors un Chrome qu'elle n'a pas lancé, elle s'arrête aussi.
- **Spec `ai-pipeline`** : tout navigateur lancé par `make browser` depuis le lancement est fermé, quels qu'en soient l'auteur et le port. Le code du pipeline ne change pas : il ferme le Chrome que désigne `chrome.pid`, et le refus de `make browser` empêche maintenant de perdre ce PID.
- **Verrou** : la création du dossier passe par le même message que la pose. Un test couvre le disque en lecture seule.
- **`CHANGELOG.md`** : une ligne par changement.

Points de l'issue sans modification à faire (design, D5) :

- la phrase de fin de « Cleanup », réglée par le commit 49b1d50 ;
- l'écriture du brouillon et le `rmSync` forcé dans `placeLock`, déjà dans le code fusionné ;
- la preuve de la tâche 2.5 de `harden-agent-tooling`, archivée : `.sandcastle/browser.ts` est maintenant suivi par git, et `git grep -n "dev-stop" .sandcastle` ne renvoie rien.

Non-objectifs :

- distinguer le Chrome du mainteneur de celui d'une session pendant l'exécution ;
- choisir un port libre à la place de l'utilisateur ;
- changer la réponse de `make browser` quand un programme qui n'est pas un navigateur répond avec succès sur `/json/version` : `drive` dit alors déjà « refuse le pilotage » et nomme l'autre `CDP_PORT` ;
- réécrire les tâches archivées.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `browser-verification` : l'échec de connexion distingue trois cas ; le mode d'emploi couvre un navigateur qui refuse le pilotage et un port pris.
- `ai-pipeline` : le navigateur fermé quels qu'en soient l'auteur et le port ; le verrou sur un disque en lecture seule.
- `local-development-environment` : `make browser` ne laisse pas de Chrome derrière un échec et refuse d'en lancer un second ; `make browser-stop` ferme aussi un Chrome figé.

## Impact

- **Code** : `drive.ts`, `drive.test.ts` et `SKILL.md` du skill `verify-golf-handicaps`, `Makefile`, `.sandcastle/state.ts`, `.sandcastle/state.test.ts`, un commentaire de `.sandcastle/browser.ts`, `CHANGELOG.md`.
- **Application** : aucune page, route, table ni dépendance ne change. Rien ne part en production.
- **Accès et confidentialité** : rien ne change. Le nouveau message ne cite que l'adresse locale du port, et passe par le masquage du code d'accès comme toute la sortie de `drive`.
- **Changements dont celui-ci dépend** : `harden-agent-tooling`, terminé et archivé. Les quatre changements ouverts (`virtual-match`, `issue-factory`, `lost-writes-and-hidden-menu`, `isolate-demo-round-draws`) ont toutes leurs tâches cochées. `issue-factory` modifie aussi `ai-pipeline`, mais pas les mêmes exigences.
- **Retour arrière** : annuler la pull request. Aucune donnée ni aucun fichier d'état ne change de forme.
