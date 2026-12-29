# Design

## Context

Voir `proposal.md` pour le besoin. Faits vérifiés le 2026-12-29 :

| Point de l'issue #127 | État |
| --- | --- |
| `drive`, port pris | À faire (D1). |
| Skill, ouverture (repris dans trois points) | À faire (D3). La première phrase est déjà juste ; celle d'après ne vise que « navigateur » ✓. |
| Skill, « Cleanup » (repris dans trois points) | Déjà réglé par 49b1d50 : « Fini quand `drive doctor` marque « navigateur » ✗ avec « Aucun navigateur n'écoute » ». Il manque le scénario. |
| Spec `ai-pipeline`, Chrome du mainteneur | À faire dans la spec. `closeLeftover()` compare le PID à celui du lancement : le code se comporte déjà ainsi, tant que `chrome.pid` désigne le Chrome vivant. D2 le garantit. |
| `state.ts`, brouillon et `rmSync` forcé | Déjà dans le code. Il manque le scénario, le test, et le cas du dossier absent (D4). |
| Preuve de la tâche 2.5 | Sans objet : tâche archivée. |

Les correctifs ont été essayés dans une copie jetable :

| Essai | Avant | Après |
| --- | --- | --- |
| `drive snapshot` face à un 404, une connexion coupée, une réponse qui n'est pas HTTP | « Aucun navigateur n'écoute … : make browser » | « Un autre programme tient le port … » |
| Même commande, serveur muet | même message | même nouveau message, après 10 s |
| Port libre ; 200 sans être un navigateur | « Aucun navigateur n'écoute » ; « refuse le pilotage » | inchangés |
| `make browser` sur un port tenu par un 404 | échec après 15 s, `bind() failed` dans `chrome.log`, Chrome toujours en vie | échec après 15 s, Chrome fermé, plus de `chrome.pid` |
| Puis `make browser` sur un autre `CDP_PORT` | échec après 15 s : le premier Chrome tient encore le profil, et son PID est perdu | répond en 0,5 s |
| Chrome de `make browser` vivant sur un port, puis `make browser` sur un autre | échec après 15 s, PID écrasé : `make browser-stop` ne ferme plus le premier | refus immédiat qui nomme le PID ; `chrome.pid` inchangé, le premier répond toujours |
| Même Chrome suspendu par `kill -STOP`, puis `make browser` sur son port ou un autre | même échec | même refus |
| `kill <pid>` sur ce Chrome suspendu, le geste de `make browser-stop` | toujours en vie après 5 s | `kill -KILL` le termine, et `make browser` répond ensuite avec le même profil |
| `chrome.pid` d'un processus disparu, puis `make browser` | répond | répond |
| Verrou dans un dossier en lecture seule | message du verrou si le dossier existe, erreur brute de `mkdir` sinon | message du verrou dans les deux cas |

## Goals / Non-Goals

**Goals :**

- Suivre le geste d'un message, puis celui de la commande qu'il indique, suffit à sortir de la panne.
- Aucune consigne ne mène un agent à fermer un Chrome qu'il n'a pas lancé.

**Non-Goals :**

- Un test automatique de `make browser` : il demanderait un vrai Chrome. La preuve se fait à la main (tâche 1.4).

## Decisions

### D1. `drive` : seule une connexion refusée veut dire que rien n'écoute

Après l'échec de `connectOverCDP`, `connect()` interroge `/json/version`, délai de 5 s comme aujourd'hui, et distingue :

| Réponse | Message |
| --- | --- |
| `fetch` échoue, et le `code` de sa `cause` est `ECONNREFUSED` | l'actuel, « Aucun navigateur n'écoute sur <adresse> : make browser » |
| tout autre échec de `fetch`, ou un code HTTP d'erreur | « Un autre programme tient le port de <adresse> : choisir un autre CDP_PORT, le même pour make browser et drive » |
| réponse sans code d'erreur | l'actuel, « Un navigateur répond sur … mais refuse le pilotage … » |

L'issue ne cite que la réponse en erreur. Un programme muet ou qui coupe la connexion tient le port tout autant, et `make browser` y échoue de même : il prend donc le même message, sans créer un quatrième cas.

Un Chrome de `make browser` figé tombe aussi dans ce cas : `drive` ne peut pas le distinguer d'un programme muet. L'autre `CDP_PORT` ne suffit pas alors, puisque ce Chrome tient le profil. Il mène à `make browser`, qui refuse, nomme ce Chrome et donne le geste qui corrige (D2).

`get()` rend `null` pour tout échec et sert encore à `doctor` pour l'application : elle ne change pas. La distinction vit dans une petite fonction à côté de `connect()`. `doctor` passe déjà par `connect()` et reprend le message sans autre changement.

- *Lire « ECONNREFUSED » dans le message de Playwright* : son texte peut changer d'une version à l'autre.

### D2. `make browser` n'a qu'un Chrome et n'en perd jamais le PID

Le profil et `chrome.pid` sont communs à tous les ports. Trois règles en découlent.

**Refuser un second Chrome.** Quand l'adresse demandée ne répond pas, et avant de rien lancer ni écrire, la recette lit `chrome.pid`. S'il désigne un processus Chrome vivant, avec le même test `ps … | grep -qiE 'chrom'` que `browser-stop`, elle sort en erreur avec « Un Chrome de make browser tourne déjà (PID <pid>), sur un autre port ou sans répondre : make browser-stop s'il est à toi ». `chrome.pid` ne change pas : `browser-stop` et `closeLeftover()` retrouvent ce Chrome. Un `chrome.pid` absent, ou celui d'un processus disparu, ne bloque rien.

**Fermer le Chrome d'un lancement raté.** Après son message d'échec des 15 s, la recette lance `$(MAKE) --no-print-directory browser-stop`, puis sort en erreur comme avant. À ce moment, `chrome.pid` contient le PID que cette recette vient d'écrire : elle ne peut fermer aucun autre Chrome.

**Fermer pour de bon.** Après son `kill`, `browser-stop` attend la fin du processus, 5 s au plus, puis envoie `kill -KILL` s'il vit encore, avec le même test `ps` avant chaque signal. Il supprime `chrome.pid` ensuite. Sans cela, le geste indiqué pour un Chrome figé perdrait son PID sans le fermer. Un Chrome sain finit en moins d'une demi-seconde.

- *Écrire « make browser-stop, puis un autre CDP_PORT » dans le message de `drive`* : le geste serait inutile quand `make browser` n'a pas été lancé, et risqué quand `chrome.pid` désigne le Chrome d'un autre agent sur un autre port. L'issue demande d'ailleurs un seul geste, l'autre `CDP_PORT`.
- *Un profil par port* : l'orphelin resterait en vie, son PID perdu.
- *Reprendre le Chrome déjà lancé en affichant son adresse* : la commande annoncerait un autre port que celui demandé, et piloterait peut-être le Chrome d'un autre agent.

La sonde du pipeline suit sans changer. Après un lancement raté, `closeLeftover()` ne trouve plus de `chrome.pid` et ne lance rien. Après un refus, elle trouve le PID du Chrome en place : elle le ferme s'il a été lancé pendant l'exécution, et le laisse s'il était là avant.

### D3. Le skill

Dans le paragraphe d'ouverture, la phrase « Si « navigateur » est déjà ✓ sans que tu l'aies lancé, un autre agent pilote l'application : s'arrêter et le dire. » devient :

> Si un navigateur répond déjà sans que tu l'aies lancé, que « navigateur » soit ✓ ou ✗ avec « refuse le pilotage », la place est prise : s'arrêter et le dire, sans lancer `make browser-stop`. Si « un autre programme tient le port », mettre le même `CDP_PORT=<port libre>` devant `make browser` et chaque commande `drive`, puis relancer `drive doctor`. Si `make browser` annonce un Chrome que tu n'as pas lancé, la place est prise aussi : lancer `make data-restore` si tu as lancé `make data-save`, puis s'arrêter et le dire, sans lancer `make browser-stop` ni `make dev-stop`, qui le fermeraient.

Ce dernier cas n'apparaît qu'à l'étape 5 de « Launch », après la mise à l'abri des données : la session rend donc les siennes. « Cleanup » ne convient pas, puisque `make dev-stop` appelle `browser-stop`.

Le reste du fichier ne change pas. `make browser-stop`, puis `make browser` reste le geste pour un navigateur que la session a lancé elle-même.

### D4. Verrou : la création du dossier passe par le même message

`mkdirSync` quitte `acquireLock` et devient la première ligne du `try` de `placeLock`, sur `dirname(file)`. L'écriture du brouillon et le `rmSync(draft, { force: true })` du `finally` y sont déjà. `force` ignore un brouillon ou un dossier absent, donc la cause n'est pas masquée.

Le test remplace `writeFileSync`, puis `mkdirSync`, par un appel qui lève `EROFS`, comme celui de `linkSync` le fait déjà : `chmod` n'arrête pas un test lancé en root. Le premier cas est vert dès le départ, puisque le code est juste ; sa mutation le prouve. Le second est rouge.

### D5. Les tâches archivées restent telles quelles

L'issue propose de corriger les tâches 1.2, 2.5 et 3.4 et le design D4 de `harden-agent-tooling`, archivés depuis. Personne ne les suivra plus. `settle-dead-react-trim` (D3) a tranché de même.

### D6. Pas d'ADR

Aucune décision d'architecture. L'ADR 0017 reste vraie.

## Risks / Trade-offs

- [Le Chrome d'un autre agent est figé et ne répond plus sur `/json/version`] → `drive` le prend pour un autre programme et fait choisir un autre port. `make data-save` refuse si l'autre agent a une sauvegarde en attente. Sinon `make browser` refuse sur tout port, nomme ce Chrome, et la session rend ses données et s'arrête (D3). Dans le pipeline, le verrou interdit déjà une seconde exécution.
- [Une session du pipeline laisse son Chrome ouvert sur un autre port que 9333, ou figé] → la vérification suivante le ferme, mais annonce le navigateur indisponible cette fois-là, puisque `make browser` a refusé. Avant ce changement, elle l'annonçait déjà indisponible, après 15 s, et perdait ce Chrome. La vérification d'après retrouve la place libre.
- [Un Chrome met plus de 15 s à démarrer] → il est maintenant fermé au lieu de rester en vie. La commande avait déjà échoué ; la relancer suffit.
- [Oublier `CDP_PORT` sur une commande `drive`] → elle interroge 9333 et redit que le port est pris : aucun autre Chrome n'est piloté.
- [Le mainteneur perd le Chrome qu'il ouvre pendant une exécution] → c'est voulu, faute de pouvoir le distinguer ; la spec le dit maintenant.
