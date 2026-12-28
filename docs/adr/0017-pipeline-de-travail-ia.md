# 0017. Pipeline de travail IA

## Statut

Remplacée en partie par 0021 (fusion sans relecture sous `make factory`, bogues `medium` bloquants). Acceptée le 2026-12-23 (changement OpenSpec `ai-pipeline`). Remplace en partie l'ADR 0003 (deux pull requests par changement) et l'ADR 0005 (passe `browser-use`).

## Contexte

Mener un changement de l'idée à la pull request demandait de lancer chaque étape à la main, souvent dans une longue session dont le contexte se remplit. Une session qui a tout écrit relit mal son propre travail et annonce volontiers une étape finie qui ne l'est pas.

Trois faits du poste cadrent la décision :

- Sail a besoin du socket Docker. Une isolation qui le monte se contourne, puisqu'un conteneur peut monter n'importe quel dossier ; une isolation qui l'écarte empêche `make check`.
- `make demo`, dont la passe navigateur a besoin, efface la base de développement et les photos.
- `browser-use` n'était pas installé, et rien ne disait à un agent neuf comment atteindre et prouver une page.

## Alternatives

- **Sandcastle avec `bwrap()` ou `docker()`** : Sail inutilisable sans le socket, isolation trompeuse avec lui, et une seconde image à tenir pour `docker()`.
- **Permissions `bypassPermissions`** : aucun garde-fou sur l'hôte.
- **Une seule longue session** : c'est ce que le pipeline remplace.
- **Un script shell** : verdicts JSON, boucles bornées et reprise y seraient difficiles à tester.
- **Open Code Review en mode natif** : plus complet, mais il demande une clé d'API facturée à part. Son skill de délégation parle à une session générique, pas à ce projet.
- **Garder l'archivage dans une seconde pull request** : les specs principales décrivent alors un autre comportement que le code entre les deux fusions.

## Décision

- **`make pipeline IDEA="…"` ou `CHANGE=<nom>`** lance `.sandcastle/main.ts` sur l'hôte : intake, proposition, council de trois relectures à l'unanimité, apply, conformité, revue, archivage, pull request. La même commande reprend après un arrêt.
- **Sandcastle sans isolation** (`noSandbox()`, stratégie `head`), avec le mode de permission `auto` de Claude Code. L'agent a les droits de l'utilisateur. Seul `agent.ts` importe Sandcastle ; un test le vérifie.
- **Une session neuve par étape et par section de `tasks.md`**, sans skill ni serveur MCP personnels. Les relectures n'ont aucun outil d'écriture, et le script compare l'état de git avant et après.
- **Le script vérifie, l'agent juge.** Cases cochées, commits, plan figé, `make check`, scénarios couverts et fichiers relus se contrôlent par du code. Chaque boucle a une limite.
- **Open Code Review en mode délégation** : `ocr` donne la liste des fichiers et leurs règles, sans appeler de modèle ; des sessions Claude lisent. Les tests, les prompts et les consignes de `.ai/` en font partie.
- **Une seule pull request** pour un changement mené par le pipeline, de la proposition à l'archivage. Un changement fait à la main garde ses deux pull requests (ADR 0003).
- **Le skill `verify-golf-handicaps` remplace `browser-use`** : lancer, diagnostiquer, piloter par rôle et nom accessibles, garder des preuves, nettoyer. Un test compare sa carte des fonctionnalités aux pages de l'application. Aucun parcours n'est versionné sous forme de test.
- **`make data-save` et `make data-restore`** mettent la base et les photos à l'abri. Le pipeline restaure à la fin de chaque exécution, échec et Ctrl+C compris.

## Conséquences

- Le checkout est occupé pendant l'exécution : une seule à la fois, et aucune édition à la main.
- Une session peut lire et écrire tout ce que l'utilisateur peut lire et écrire. Le risque est accepté ; la pull request reste relue par le mainteneur.
- `make check` complet après chaque section est lent, mais une section rouge ne contamine pas la suivante.
- Sandcastle quitte le processus dès le premier Ctrl+C. `main.ts` retire ses écouteurs de signaux pour que la restauration des données ait lieu ; à relire à chaque mise à jour de Sandcastle.
- Un `kill -9` laisse la session en cours et la sauvegarde des données derrière lui : le lancement suivant refuse et indique `make data-restore`.
- Les journaux de `reports/pipeline/` peuvent contenir des noms et des scores. Ils restent hors de git.
