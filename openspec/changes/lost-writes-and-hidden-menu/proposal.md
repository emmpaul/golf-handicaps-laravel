# Proposition : photos et corrections perdues, liste cachée par la barre d'onglets

## Why

Un audit du code a trouvé quatre défauts. Les trois premiers perdent ou bloquent une saisie sans que le joueur le sache.

- **Photo perdue.** Si le serveur ne réussit pas à écrire la photo d'une carte (disque plein, dossier non inscriptible), il crée quand même l'import et répond que tout va bien. Le téléphone efface alors sa copie : la photo n'existe plus nulle part.
- **Correction perdue.** Sur un import, l'utilisateur remplace 7 par 6, puis remet 7 pendant l'envoi du 6. Le 7 n'est jamais envoyé. L'écran affiche « Enregistré », mais le serveur garde 6.
- **File des photos bloquée.** Si le navigateur ferme la base locale du téléphone, ou si son ouverture échoue une fois, chaque nouvel essai échoue jusqu'au rechargement de l'application : « Photo non gardée sur le téléphone. Réessaie. »
- **Liste cachée.** Sur la page Partie virtuelle, le bas de la liste « + Ajouter » peut passer sous la barre d'onglets. Les derniers choix ne se lisent pas et ne se touchent pas.

Les changements dont celui-ci dépend sont archivés : `scorecard-ai-import`, `offline-pwa`, `single-fetch-write`.

## What Changes

- Une photo que le serveur ne peut pas écrire est une erreur du serveur : aucun import n'est créé et le téléphone garde la photo.
- Un retour à la dernière valeur enregistrée est envoyé quand un envoi est en cours, ou quand le dernier a échoué.
- La file des photos rouvre la base locale après une fermeture ou une ouverture ratée.
- Une liste ouverte par un bouton passe au-dessus de la barre d'onglets.

Non-objectifs :

- les autres constats de l'audit : bogues de gravité faible et code à retirer ;
- le retrait de `golf:import-sqlite` ;
- un message propre à un disque plein : la photo reste « En attente d'envoi », comme après toute erreur du serveur ;
- les imports déjà créés sans photo.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `scorecard-import` : trois exigences nouvelles, « Photo non écrite par le serveur », « Retour à la valeur enregistrée » et « Base locale rouverte ».
- `app-shell` : une exigence nouvelle, « Liste au-dessus de la barre d'onglets ».

## Impact

- Serveur : `CreateImport`. Front : `autosave.ts`, `photo-queue.ts`, `popover.tsx` et l'ordre des z-index de `tokens.css`.
- Documentation : `ARCHITECTURE.md`, `CHANGELOG.md` et la carte du skill `verify-golf-handicaps`.
- Aucune route, aucune migration, aucune dépendance.
- Accès et confidentialité : rien ne change. Le journal reçoit le chemin de la photo non écrite, un UUID, sans nom ni score.
- Changements ouverts : `virtual-match` et `isolate-demo-round-draws` sont terminés. Le premier décrit la liste « + Ajouter » ; son comportement ne change pas.
- Retour arrière : annuler les commits. Aucune donnée n'est écrite autrement.
