# Design

## Context

Le besoin et le périmètre sont dans `proposal.md`. Les correctifs et le ménage ont été essayés dans une copie jetable partie de 19a1601 :

| Fait | Preuve |
| --- | --- |
| BUG-1 existe pour trois pannes : WebSocket refusé (403), muet (5 s), adresse absente | faux serveur : `drive snapshot` dit « Aucun navigateur n'écoute », `make browser` sort en 0, `drive doctor` marque ✓ |
| BUG-6 a deux causes, un seul symptôme | un verrou libéré avant le renommage et un `link()` refusé (`EPERM`) lèvent tous deux `ENOENT … rename` |
| BUG-4 est dans `host.ts`, que les faux ports remplacent | `fake-world.ts` rend `world.browser` à la place de `isBrowserAvailable()` |
| Les correctifs tiennent | 246 tests verts sous `.sandcastle` et `.ai/skills` ; avec l'ancien code, les deux tests du verrou et celui de `drive` sont rouges |
| La vérification laisse le poste tel quel | vrai Chrome sur le port 9444 : ouvert avant, il le reste, et `public/hot` aussi ; fermé avant, il l'est de nouveau après |
| `drive doctor` ne modifie pas le navigateur | une seule page ouverte avant et après deux diagnostics |
| Le ménage ne change rien | mêmes 238 tests verts, types et jscpd sans erreur, 12 lignes ajoutées et 29 retirées |

L'issue compte sur les tests de `pipeline.ts` pour BUG-4 et BUG-6. Ils ne les atteignent pas : BUG-6 se prouve dans `state.test.ts`, et BUG-4 demande de sortir la vérification de `host.ts` (D1).

## Goals / Non-Goals

**Goals :**

- Chaque bogue a un test rouge avant son correctif.
- Un message d'erreur n'indique que des gestes qui peuvent le corriger.

**Non-Goals :**

- Tester `host.ts` en entier : seule la décision d'ouvrir et de fermer le navigateur en sort.
- Une ADR : aucune décision d'architecture n'est prise. L'ADR 0017 reste vraie.

## Decisions

### D1. Le PID lu au lancement dit à qui est le Chrome

`make browser` écrit `reports/browser/chrome.pid` seulement quand il lance un Chrome. Un nouveau module, `.sandcastle/browser.ts`, exporte `createBrowserProbe({ make, readPid })` :

- à sa création, avec l'hôte du pipeline, il retient le contenu du fichier (ou `null`) ;
- à chaque vérification, il lance `make browser`, relit le fichier, et lance `make browser-stop` si le contenu a changé depuis le lancement ;
- il rend le `ok` de `make browser`.

`host.ts` garde les accès réels : `isBrowserAvailable: createBrowserProbe({ make, readPid })`, où `readPid` lit le fichier ou rend `null`. Les deux ports se déclarent en propriétés (`make: (…) => …`), sinon le lint typé signale `unbound-method`.

| Au lancement | À la vérification | Effet |
| --- | --- | --- |
| Chrome 100 ouvert | 100 | reste ouvert |
| rien, ou un fichier périmé | Chrome 200, ouvert par la vérification | fermé |
| rien | Chrome 300, laissé par une session | fermé |
| Chrome lancé sans `make browser` | pas de fichier | reste ouvert |

- *Comparer juste avant et juste après `make browser`* : un Chrome laissé par une session arrêtée resterait ouvert. La session suivante verrait « navigateur » ✓ dans `drive doctor` et s'arrêterait, comme le skill le demande. Aujourd'hui `make dev-stop` le ferme en passant ; il ne faut pas perdre cela.
- *Interroger `/json/version` avant de lancer* : même défaut, et le port serait écrit à un endroit de plus.
- *Chercher seulement si un binaire Chrome existe* : un Chrome installé peut ne pas démarrer, et la recherche du binaire est déjà dans le Makefile.

### D2. `make browser-stop`, que `make dev-stop` appelle

Le bloc de `dev-stop` qui lit `chrome.pid`, vérifie que ce PID est bien un Chrome et le tue devient la recette de `browser-stop`. `dev-stop` finit par `@$(MAKE) --no-print-directory browser-stop` : son effet ne change pas. La cible ne passe pas par Sail, donc elle marche conteneurs arrêtés.

- *Tuer le PID depuis `host.ts`* : la garde contre un PID repris par un autre programme existerait en double, et `drive` n'aurait pas de geste à indiquer.

### D3. `drive` : une seule connexion, deux messages

`connect()` appelle `connectOverCDP` avec le délai actuel de 5 s. En cas d'échec, elle interroge `/json/version` et suit le critère de `make browser`, une réponse sans code d'erreur :

- pas de réponse : le message actuel, « Aucun navigateur n'écoute sur … : make browser » ;
- réponse : « Un navigateur répond sur … mais refuse le pilotage : make browser-stop, puis make browser. S'il refuse encore, un autre programme tient le port : choisir un autre CDP_PORT. (<première ligne de l'erreur de Playwright>) ».

`doctor` appelle aussi `connect()`, se détache aussitôt et reprend le message comme détail du point « navigateur ». Sans cela, il dirait encore ✓ devant un navigateur impossible à piloter. Dans `SKILL.md`, « la place est libre » se lit donc à « Aucun navigateur n'écoute », et plus au seul ✗.

- *Garder `/json/version` dans `doctor`* : le diagnostic et la commande suivante se contrediraient, ce qui est la moitié du bogue.

### D4. Verrou : `ENOENT` veut dire libre, seul `EEXIST` veut dire pris

- `placeLock` ne rend `false` que pour `EEXIST`. Toute autre erreur devient « Le verrou <chemin> ne peut pas être posé : <erreur du système> ».
- Le renommage du verrou mort sort dans une fonction qui dit si la place est libre. `ENOENT` rend vrai : le tenant vient de partir, ou un autre lancement a déjà écarté le verrou mort. `placeLock` tranche ensuite, et un seul lancement réussit. Le perdant garde le message « Une autre exécution vient de démarrer. »
- La remise en place d'un verrou vivant déplacé par erreur ne change pas.

Se passer de `link()` sur un disque qui le refuse voudrait dire écrire le verrou en deux temps. Une autre exécution pourrait le lire à moitié écrit et le croire mort : le message suffit.

### D5. Les tests

- **Vérification du navigateur** : `.sandcastle/browser.test.ts`, avec un faux `make` et un faux PID. La liste des cibles lancées est la preuve : `dev-stop` n'y est jamais.
- **Verrou** : `state.test.ts`. Le tenant est libéré dans `isAlive`, que `acquireLock` appelle entre la lecture et le renommage : c'est le même appel qui échoue, sans dépendre du hasard. Le refus du disque passe par `vi.mock('node:fs')`, où seul `linkSync` est remplaçable.
- **`drive`** : `drive.test.ts`, à côté du script, le lance dans un processus face à un faux serveur HTTP. Aucun navigateur ne tourne : ce n'est pas un test E2E. Vitest doit alors lire `.ai/skills/**/*.test.ts`. Le test prend environ une demi-seconde. Le cas muet, qui attend 5 s, et `doctor`, qui interroge l'application, se vérifient à la main.

### D6. Ménage : trois constats écartés

L46-1 et L44-1 décrivent le code d'avant `issue-factory`. `Stop` porte `next`, et `world.state()` a sept usages. L45-4 pose sa propre condition, retoucher `reviewed()` ou `defaults.review` : elle n'est pas remplie.

`parseSections` garde l'exigence d'un titre après le numéro : seul le groupe qui le capture part, avec le champ `title`.

## Risks / Trade-offs

- [Le mainteneur laisse son Chrome ouvert, et une session doit faire la passe navigateur] → Le skill la fait s'arrêter en disant que la place est prise. Le pipeline affiche la question ; `make browser-stop`, puis la commande de reprise suffisent. C'est voulu : avant, ce Chrome disparaissait sans un mot.
- [Le mainteneur a `make dev` actif pendant la passe navigateur] → `drive doctor` demande encore `make dev-stop`, parce que la preuve se fait sur les assets compilés. Le geste vient alors de la session et figure dans son journal.
- [Le mainteneur ouvre un Chrome par `make browser` pendant l'exécution] → La vérification suivante le ferme, faute de pouvoir le distinguer de celui d'une session. L'ADR 0017 dit déjà le checkout occupé pendant ce temps.
- [Le pipeline qui mène ce changement tourne avec l'ancien code en mémoire] → Il appelle encore `make dev-stop`, qui garde son effet. Le correctif vaut au lancement suivant.
