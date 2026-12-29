---
name: verify-golf-handicaps
description: Lance l'application Golf Handicaps, la pilote comme un joueur dans un vrai navigateur et garde les preuves. À utiliser pour la passe navigateur d'un changement, pour prouver un scénario à l'écran ou pour capturer une page.
---

# Vérifier Golf Handicaps à l'écran

Toutes les commandes partent de la racine du dépôt. `drive` abrège `node .ai/skills/verify-golf-handicaps/scripts/drive.ts` : écrire la commande entière.

Il n'y a qu'un port 80 et qu'une base : une seule vérification à la fois. Avant de commencer, lancer `drive doctor` : la place est libre quand il marque « navigateur » ✗ avec « Aucun navigateur n'écoute ». Si un navigateur répond déjà sans que tu l'aies lancé, que « navigateur » soit ✓ ou ✗ avec « refuse le pilotage », la place est prise : s'arrêter et le dire, sans lancer `make browser-stop`. Si « un autre programme tient le port », mettre le même `CDP_PORT=<port libre>` devant `make browser` et chaque commande `drive`, puis relancer `drive doctor`. Si `make browser` annonce un Chrome que tu n'as pas lancé, la place est prise aussi : lancer `make data-restore` si tu as lancé `make data-save`, puis s'arrêter et le dire, sans lancer `make browser-stop` ni `make dev-stop`, qui le fermeraient.

## Launch

1. `make up` démarre les conteneurs.
2. `make data-save` met à l'abri la base et les photos, que `make demo` efface. Si la commande refuse parce qu'une sauvegarde attend, s'arrêter et le dire : elle appartient à quelqu'un d'autre. Sauter cette étape seulement si ta consigne dit que les données sont déjà à l'abri.
3. `make demo` écrit le jeu de démonstration.
4. `make build` compile les assets, ceux qui partent en production.
5. `make browser` lance un Chrome headless jetable.

Fini quand `drive doctor` sort en code 0.

## Doctor

`drive doctor` vérifie l'application, la version servie, les assets, le code d'accès et le navigateur, sans rien modifier. Chaque point en échec donne la commande qui le corrige. Le relancer dès qu'une page se comporte de façon inattendue. Seule exception : pendant que `make dev` tourne, suivre « Dev server ».

## Drive

1. `drive login` ouvre la session. Il lit le code dans `.env` et ne l'affiche jamais ; ne jamais lire ni taper ce code soi-même.
2. Ouvrir `features/README.md`, puis le fichier de la fonctionnalité à prouver : il donne le parcours, l'état attendu et les pièges.
3. Suivre le parcours de l'utilisateur, une commande par geste. Chacune affiche l'adresse, les erreurs de console et les repères de la page.

Un élément se désigne par son rôle et son nom exact, copiés de la sortie précédente. « Introuvable » : lire les repères avec `drive snapshot`. « Ambigu » : ajouter la zone, par exemple `--in listitem --heading "Gab"`.

La page fait 390 × 844, la taille d'un téléphone. `drive viewport 1280 900` la change jusqu'à l'arrêt du navigateur.

## Dev server

Seulement pour un scénario qui demande `make dev` ou `public/hot`. Toute autre passe se fait sur les assets compilés.

1. Suivre « Launch » jusqu'à `drive doctor` en code 0.
2. Lancer `make dev` en arrière-plan et attendre que Vite réponde : `curl -fs -o /dev/null "$(cat public/hot)/@vite/client"` sort en code 0.
3. Faire le parcours, et les commandes que le scénario demande, `make dev` tournant toujours. À la fin du parcours, relancer la commande `curl` de l'étape 2. Si elle échoue, ou si `drive doctor` ne marque plus « assets compilés » ✗, Vite s'est arrêté : reprendre à l'étape 2 et refaire le parcours.
4. Finir par « Cleanup » : `make dev-stop` y arrête Vite et le navigateur.

Entre 2 et 4, `drive doctor` marque « assets compilés » ✗ et sort en code 1. C'est attendu : ne pas lancer `make dev-stop`, qui fermerait aussi le navigateur. Tout autre ✗ se corrige avant de continuer.

## Evidence

Une preuve montre le geste et l'état qui en résulte :

1. `drive screenshot <changement>/<nom>` avant et après le geste ; une seule capture pour une page qu'on ne fait que lire. La capture et son relevé vont dans `reports/captures/<changement>/`. Ajouter `--full` dès que la preuve dépasse l'écran : sans lui, la barre d'onglets recouvre le bas de l'image. Capturer sans `--full` pour prouver ce que le joueur voit sans défiler.
2. Lire chaque capture avant de conclure.
3. Dans le compte rendu : le scénario, la commande, l'état vu et les erreurs de console de chaque étape. Une erreur de console est un résultat, même si la page paraît juste.

Ces fichiers contiennent des noms et des scores : ils restent sous `reports/`, jamais dans un commit ni une pull request.

## Cleanup

1. `make dev-stop` arrête le Chrome lancé par `make browser`, jamais un autre Chrome. Il arrête aussi Vite, s'il tournait.
2. `make data-restore` rend la base et les photos. Sauter cette étape seulement si `make data-save` a été sauté.

Fini quand `drive doctor` marque « navigateur » ✗ avec « Aucun navigateur n'écoute », que `reports/data-backup/pending` n'existe plus et que les captures sont toujours là. Nettoyer aussi après un échec.

## Helpers

`drive` sans argument affiche toutes les commandes. Le script est dans `scripts/drive.ts` ; il parle au port `CDP_PORT` (9333), comme `make browser`.
