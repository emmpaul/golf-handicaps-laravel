# Proposition : une écriture à la fois, une seule issue

## Why

Dans l'éditeur de round, le nom d'un nouveau joueur se perd hors ligne. L'utilisateur choisit « Nouveau joueur… », tape « Julien » et touche « Créer » sans réseau : le message « Hors ligne : rien n'a été envoyé. » s'affiche, mais le formulaire se ferme et le nom disparaît. C'est contraire à la spec `offline-mode`, « Écritures hors ligne refusées » : « Le formulaire MUST garder ce qui a été saisi » (issue GitHub 70).

La cause : chaque écran traduit à sa façon les rappels d'une visite Inertia, et aucun ne couvre toutes les fins possibles (acceptée, refusée sous un champ, refusée par un message passager, interrompue, coupée par le réseau). L'éditeur prend l'absence de refus pour une réussite.

Un second risque vient du même endroit. Inertia interrompt une visite en cours quand une autre part. Toucher « Créer » pendant « Enregistrement du round… » peut donc couper le premier envoi alors que le serveur l'a peut-être déjà enregistré. La page Parcours s'en protège par « Une écriture à la fois » ; l'éditeur, la page Joueurs et l'écran Importer ne le font pas.

Les changements dont celui-ci dépend sont archivés : `players-and-rounds`, `scorecard-ai-import`, `offline-pwa`, `redesign-courses-page` et `unify-round-editor-state`.

## What Changes

- Éditeur de round : le formulaire d'un nouveau joueur ne se ferme que si le joueur est créé. Sans réponse du serveur, il reste ouvert avec le nom saisi.
- Éditeur de round : pendant l'enregistrement du round ou la création d'un joueur, « Enregistrer », « Enregistrer quand même » et tous les boutons « Créer » sont désactivés. Les cases et les champs restent modifiables.
- Page Joueurs : pendant un envoi, tous les boutons d'envoi sont désactivés. Les champs restent modifiables, « Modifier » et « Fermer » restent actifs, et l'attente ne s'affiche qu'à côté du formulaire envoyé.
- Écran Importer : pendant une relance ou une suppression, « Relancer la lecture » et « Supprimer » sont désactivés sur tous les imports. Sur les autres imports, « Vérifier », « Ouvrir l'écran de correction vide » et « Voir le round » restent actifs, comme l'envoi de photos.
- Un seul module traduit les rappels d'Inertia en une issue et tient l'attente. Les cinq modules de l'issue et les formulaires de la page Joueurs l'emploient ; chaque écran garde son texte d'attente et sa réaction.

Non-objectifs :

- changer la règle ou l'aspect de la page Parcours et de la suppression d'un round, qui passent au module sans changer de comportement ;
- toucher à la page de connexion et à « Se déconnecter », qui n'ont chacune qu'un envoi ;
- empêcher de quitter une page pendant un envoi : les liens et les onglets restent actifs ;
- renvoyer plus tard une écriture qui a échoué, ou rendre les écritures idempotentes côté serveur ;
- écrire une attente pour le retrait d'un alias, qui n'en a pas aujourd'hui ;
- toucher à la file des photos et à la sauvegarde automatique d'une correction : elles n'utilisent pas les visites Inertia et ne s'interrompent donc pas.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `rounds` : exigence nouvelle, « Une écriture à la fois dans l'éditeur ».
- `players` : exigence nouvelle, « Une écriture à la fois sur la page Joueurs ».
- `scorecard-import` : exigence nouvelle, « Une relance ou une suppression à la fois ».
- `loading-feedback` : « Attentes des joueurs et des rounds », « Attentes de la suppression d'un import » et « Attente de la relance d'une lecture » disent quels boutons l'attente désactive. La dernière affirmait que les autres imports restent utilisables.
- `offline-mode` : « Écritures hors ligne refusées » gagne le scénario du nouveau joueur de l'éditeur.

## Impact

- Front seulement, sous `resources/js` : un module `lib/single-write.ts`, `components/round-editor/`, `components/players/`, `pages/players/`, `components/import/`, `components/courses/`, `pages/courses/` et `components/rounds/delete-round.tsx`.
- Tests : un adaptateur commun, `tests/writes.ts`, joue les fins d'une visite à la place des rappels rejoués à la main dans cinq fichiers. Une assertion existante s'inverse, sur décision du mainteneur : dans `import-index.test.tsx`, « Relancer la lecture » d'un autre import devient désactivé pendant une relance.
- Documentation : ADR 0018, `ARCHITECTURE.md`, `DESIGN.md`, `CHANGELOG.md` et la carte du skill `verify-golf-handicaps`.
- Aucune route, aucune migration, aucune dépendance.
- Accès et confidentialité : rien ne change. Les pages restent derrière la session du code d'accès, et un nom non envoyé ne sort pas de l'onglet.
- Changements ouverts : `virtual-match` modifie d'autres exigences de `rounds`, et `isolate-demo-round-draws` une autre capacité. Aucun conflit.
- Retour arrière : annuler les commits. Aucune donnée n'est écrite autrement.
