# Proposition : pipeline de travail IA

## Why

Mener un changement de l'idée à la pull request demande aujourd'hui de lancer chaque étape à la main (proposition, relecture, apply, vérification, revue, archivage), souvent dans une longue session dont le contexte se remplit. Le mainteneur veut une seule commande qui enchaîne ces étapes, avec une session neuve et courte pour chacune.

Aucune entrée de `ROADMAP.md` ne couvre ce besoin : ce changement ajoute l'entrée 27 `ai-pipeline` (25 et 26 sont réservées à `virtual-match` et `revealed-content-and-press-feedback`). Il ne dépend que du squelette et du Makefile, archivés.

## What Changes

- `make pipeline IDEA="…"` part d'une idée grossière, `make pipeline CHANGE=<nom>` d'un changement OpenSpec existant. Le déroulement :
    1. **intake** : lit le dépôt et pose au plus 5 questions dans le terminal, seulement pour une idée ;
    2. **proposition** : écrit le changement OpenSpec, seulement pour une idée ;
    3. **council** : trois relectures indépendantes (besoin et specs, architecture, exécution), à l'unanimité, avec trois révisions automatiques au plus ;
    4. **apply** : une session neuve par section `## N` de `tasks.md`, contrôlée par le script avant la suivante ;
    5. **conformité** : chaque scénario et chaque tâche a sa preuve ;
    6. **revue de code** : tout le diff, fichier par fichier, avec [Open Code Review](https://github.com/alibaba/open-code-review) en mode délégation, puis correction des problèmes bloquants ;
    7. **archivage** dans la même branche, si toutes les tâches sont cochées ;
    8. **pull request** unique, de la proposition à l'archivage.
- Le pipeline travaille dans le checkout principal, avec Sail, sans worktree. Un arrêt garde le travail en place, et `make pipeline CHANGE=<nom>` reprend où il s'est arrêté.
- Les prompts sont écrits pour ce projet et versionnés. Les sessions ne chargent aucun skill personnel ni serveur MCP personnel.
- Un skill de projet `verify-golf-handicaps` remplace `browser-use` pour la passe navigateur : lancer l'application, la diagnostiquer, la piloter, garder des preuves, nettoyer. Une carte des fonctionnalités dit comment atteindre et prouver chacune.
- `make data-save` et `make data-restore` mettent à l'abri la base de développement et les photos. Le pipeline s'en sert, parce que `make demo` efface les deux.
- Les règles du dépôt changent : un changement mené par le pipeline donne une seule pull request au lieu de deux.

Non-objectifs :

- fusionner la pull request, publier une version ou déployer ;
- isoler l'agent de la machine : il tourne avec les droits de l'utilisateur (voir Impact) ;
- mener deux changements en parallèle, tourner en CI ou sur un serveur ;
- prendre en charge un autre agent que Claude Code ;
- le mode natif d'Open Code Review, qui demande une clé d'API à part, et ses skills ;
- versionner des tests navigateur ou E2E ;
- mener ce changement-ci par le pipeline : il s'applique à la main.

## Capabilities

### New Capabilities

- `ai-pipeline` : ce que garantit la commande qui mène un changement OpenSpec de l'idée à la pull request (étapes, verdicts, limites, arrêts, reprise, protection des données locales).
- `browser-verification` : comment un agent lance, pilote et prouve l'application réelle, et ce que couvre la carte des fonctionnalités.

### Modified Capabilities

- `local-development-environment` : deux exigences ajoutées, la sauvegarde et la restauration des données locales.
- `quality-gates` : `make test-frontend` et `make duplicates` couvrent aussi le code du pipeline.

## Impact

- **Code** : nouveau dossier `.sandcastle/` (script TypeScript et prompts), nouveau skill sous `.ai/skills/`, cibles `pipeline`, `data-save` et `data-restore` du Makefile, réglages de lint, de types, de tests et de duplication. Aucun effet sur les domaines PHP, les routes, la base ou l'image de production.
- **Dépendances de développement** : `@ai-hero/sandcastle` 0.20.0, `@alibaba-group/open-code-review` 1.15.1, `zod` 4.6.7 et `playwright-core` 1.66.1, versions exactes. Sur l'hôte : Node 22.18 ou plus récent, `claude`, `gh` et Chrome ou Chromium.
- **Sécurité** : l'agent tourne sur l'hôte sans isolation, avec le mode de permission `auto` de Claude Code. Il peut lire et écrire tout ce que l'utilisateur peut lire et écrire. Accepté par le mainteneur : Sail a besoin du socket Docker, qui annulerait toute isolation.
- **Confidentialité** : les sauvegardes, journaux et captures peuvent contenir des noms et des scores. Ils restent sous `reports/`, ignoré par git. Rien de tel n'entre dans un commit ni dans une pull request. L'accès à l'application par le code partagé ne change pas.
- **Envoi à des tiers** : en mode délégation, Open Code Review travaille en local et n'appelle aucun modèle. Le code n'est lu que par les sessions Claude.
- **Coût** : plusieurs sessions Opus par changement, sur l'abonnement du mainteneur, sans plafond de dépense.
- **Documentation** : ADR 0017, `ARCHITECTURE.md`, `ROADMAP.md`, consignes d'agent, `openspec/config.yaml`, `CHANGELOG.md`.
- **Retour arrière** : annuler les commits suffit. Aucune donnée de l'application n'est migrée.
