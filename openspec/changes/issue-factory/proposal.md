# Proposition : factory d'issues

## Why

Le mainteneur lance `make pipeline` pour une issue, attend la pull request, la fusionne, ferme l'issue, puis recommence avec la suivante. L'audit suivi par l'issue #85 en laisse une douzaine. Il veut allumer une commande qui traite les issues une par une et fusionne elle-même quand la revue passe, sans lui poser de question.

Aujourd'hui, trois choses l'empêchent : le pipeline s'arrête sur chaque question, sa pull request ne ferme pas l'issue, et sa revue laisse passer un bogue `medium` en « point mineur » (la pull request #101 a été fusionnée avec une régression ainsi classée).

Ce changement dépend de `ai-pipeline`, archivé le 2026-12-24.

## What Changes

- `make factory` traite les issues ouvertes qui portent l'étiquette `factory` et dont l'auteur est le mainteneur, du plus petit numéro au plus grand, une à la fois. Pour chacune : partir d'`origin/main` à jour, mener le pipeline, attendre la CI, fusionner, passer à la suivante. Elle finit quand la file est vide.
- **La factory fusionne sans relecture humaine**, si la pull request est prête (aucun problème bloquant, fichier non relu ou tâche ouverte), si la CI est verte et si son dernier commit est celui que le pipeline a relu. Sinon, elle s'arrête et avise le mainteneur.
- `make pipeline ISSUE=<n>` part du titre et du corps d'une issue. La pull request la ferme à la fusion.
- Sous la factory, le pipeline ne pose aucune question : la réponse recommandée s'applique, à l'intake comme en cours de route. La pull request liste ces décisions. Une session sans recommandation à donner arrête tout. Lancé à la main, le pipeline pose ses questions comme avant.
- La revue bloque aussi un bogue ou une faille de gravité `medium`, dans les deux modes.
- Avant la fusion, les points mineurs partent dans une issue de suivi, sans l'étiquette `factory` : le mainteneur décide quoi en faire.
- L'étiquette `factory` vaut accord du mainteneur pour ce que l'issue propose, retraits de dépendances compris.

Non-objectifs :

- publier une version ou déployer : `/release` et Dokploy restent au mainteneur ;
- mener deux issues en parallèle, tourner en CI, sur un serveur ou comme service ;
- lire les commentaires d'une issue, ou une issue d'un autre auteur ;
- lire les dépendances entre issues : l'ordre des numéros suffit pour la file actuelle ;
- continuer après un échec : la suite peut dépendre de l'issue arrêtée ;
- porter le skill `factory` du projet `budget`, qui a son propre format de spec et son orchestrateur ;
- mener ce changement-ci par le pipeline : il en modifie les prompts, qu'une exécution relit sur le disque à chaque étape. Il s'applique à la main.

## Capabilities

### New Capabilities

- `issue-factory` : ce que garantit la commande qui enchaîne les issues (choix, fusion automatique, suivi des points mineurs, arrêts, reprise).

### Modified Capabilities

- `ai-pipeline` : départ par une issue, exécution sans mainteneur, recommandation jointe à chaque question, bogues `medium` bloquants, lien entre la pull request et l'issue.

## Impact

- **Code** : `.sandcastle/` (boucle, accès à GitHub, état, rapports, prompts) et la cible `factory` du Makefile. Aucun effet sur les domaines PHP, les routes, la base, les pages ou l'image de production. L'accès à l'application par le code partagé ne change pas.
- **Dépendances** : aucune nouvelle. `gh` et `git` servent déjà ; l'avis de bureau utilise `notify-send` s'il est présent.
- **GitHub** : aucune modification de la protection de `main`, qui exige déjà la CI et une branche à jour, sans approbation. Une étiquette `factory` à créer.
- **Staging et production** : une fusion publie l'image `main`, comme aujourd'hui. La production attend toujours un tag de version. `/release` devient le premier moment où un humain relit.
- **Sécurité** : le dépôt est public et les sessions ont les droits du mainteneur sur son poste. Seul un texte dont il est l'auteur entre dans une session, et poser une étiquette demande un droit sur le dépôt.
- **Confidentialité** : l'issue de suivi est publique. Elle reprend les points déjà écrits pour la pull request, soumis à la même règle : aucun nom de joueur, score ou capture.
- **Coût** : plusieurs sessions Opus par issue, sans plafond. Les bogues `medium` ajoutent des rondes de correction, trois au plus comme aujourd'hui.
- **Documentation** : ADR 0021 (remplace en partie l'ADR 0017), `ARCHITECTURE.md`, `.ai/guidelines/`, `CHANGELOG.md`.
- **Retour arrière** : retirer l'étiquette ou presser Ctrl+C arrête la factory. Annuler les commits retire la commande. Une fusion s'annule par un `git revert` dans une pull request.
