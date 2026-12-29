# Design

## Context

Voir `proposal.md` pour le besoin. Faits vérifiés le 2026-12-29 :

| Point de l'issue #127 | État |
| --- | --- |
| `drive`, port pris | À faire (D1). |
| Skill, ouverture (repris dans trois points) | À faire (D3). La première phrase est déjà juste ; celle d'après ne vise que « navigateur » ✓. |
| Skill, « Cleanup » (repris dans trois points) | Déjà réglé par 49b1d50 : « Fini quand `drive doctor` marque « navigateur » ✗ avec « Aucun navigateur n'écoute » ». Il manque le scénario. |
| Spec `ai-pipeline`, Chrome du mainteneur | À faire dans la spec. `closeLeftover()` compare le PID à celui du lancement : le code se comporte déjà ainsi. |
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
| Verrou dans un dossier en lecture seule | message du verrou si le dossier existe, erreur brute de `mkdir` sinon | message du verrou dans les deux cas |

## Goals / Non-Goals

**Goals :**

- Suivre le geste d'un message suffit à sortir de la panne.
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

`get()` rend `null` pour tout échec et sert encore à `doctor` pour l'application : elle ne change pas. La distinction vit dans une petite fonction à côté de `connect()`. `doctor` passe déjà par `connect()` et reprend le message sans autre changement.

- *Lire « ECONNREFUSED » dans le message de Playwright* : son texte peut changer d'une version à l'autre.

### D2. `make browser` ferme le Chrome d'un lancement raté

Après son message d'échec des 15 s, la recette lance `$(MAKE) --no-print-directory browser-stop`, puis sort en erreur comme avant. À ce moment, `chrome.pid` contient le PID que cette recette vient d'écrire : elle ne peut fermer aucun autre Chrome.

- *Écrire « make browser-stop, puis un autre CDP_PORT » dans le message de `drive`* : le geste serait inutile quand `make browser` n'a pas été lancé, et risqué quand `chrome.pid` désigne le Chrome d'un autre agent sur un autre port. L'issue demande d'ailleurs un seul geste, l'autre `CDP_PORT`.
- *Un profil par port* : l'orphelin resterait en vie, son PID perdu.

La sonde du pipeline n'en souffre pas : après un échec, `closeLeftover()` ne trouve plus de `chrome.pid` et ne lance rien.

### D3. Le skill

Dans le paragraphe d'ouverture, la phrase « Si « navigateur » est déjà ✓ sans que tu l'aies lancé, un autre agent pilote l'application : s'arrêter et le dire. » devient :

> Si un navigateur répond déjà sans que tu l'aies lancé, que « navigateur » soit ✓ ou ✗ avec « refuse le pilotage », la place est prise : s'arrêter et le dire, sans lancer `make browser-stop`. Si « un autre programme tient le port », mettre le même `CDP_PORT=<port libre>` devant `make browser` et chaque commande `drive`, puis relancer `drive doctor`.

Le reste du fichier ne change pas. `make browser-stop`, puis `make browser` reste le geste pour un navigateur que la session a lancé elle-même.

### D4. Verrou : la création du dossier passe par le même message

`mkdirSync` quitte `acquireLock` et devient la première ligne du `try` de `placeLock`, sur `dirname(file)`. L'écriture du brouillon et le `rmSync(draft, { force: true })` du `finally` y sont déjà. `force` ignore un brouillon ou un dossier absent, donc la cause n'est pas masquée.

Le test remplace `writeFileSync`, puis `mkdirSync`, par un appel qui lève `EROFS`, comme celui de `linkSync` le fait déjà : `chmod` n'arrête pas un test lancé en root. Le premier cas est vert dès le départ, puisque le code est juste ; sa mutation le prouve. Le second est rouge.

### D5. Les tâches archivées restent telles quelles

L'issue propose de corriger les tâches 1.2, 2.5 et 3.4 et le design D4 de `harden-agent-tooling`, archivés depuis. Personne ne les suivra plus. `settle-dead-react-trim` (D3) a tranché de même.

### D6. Pas d'ADR

Aucune décision d'architecture. L'ADR 0017 reste vraie.

## Risks / Trade-offs

- [Le Chrome d'un autre agent est figé et ne répond plus sur `/json/version`] → il est pris pour un autre programme, et la session passe sur un autre port. `make data-save` refuse alors si l'autre agent a une sauvegarde en attente, et le skill fait s'arrêter la session là. Dans le pipeline, le verrou interdit déjà une seconde exécution.
- [Un Chrome met plus de 15 s à démarrer] → il est maintenant fermé au lieu de rester en vie. La commande avait déjà échoué ; la relancer suffit.
- [Oublier `CDP_PORT` sur une commande `drive`] → elle interroge 9333 et redit que le port est pris : aucun autre Chrome n'est piloté.
- [Le mainteneur perd le Chrome qu'il ouvre pendant une exécution] → c'est voulu, faute de pouvoir le distinguer ; la spec le dit maintenant.
