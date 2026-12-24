# Proposition : un seul module pour les écritures par `fetch`

## Why

Deux écritures partent par `fetch`, hors des visites Inertia : la sauvegarde automatique d'une correction et la file des photos. Chacune relit elle-même le jeton de sécurité, traduit les réponses et doit penser à oublier les pages préchargées. Trois défauts en viennent (issue GitHub 79) :

- **Une correction peut en écraser une autre.** L'utilisateur corrige une case, revient à la liste en moins d'une seconde, puis rouvre l'import dans les 30 s. La correction est enregistrée, mais l'éditeur peut repartir de l'ancienne carte, et la modification suivante remplace alors la première.
- **Un import peut manquer dans la liste.** Une photo gardée part depuis l'accueil, et l'écran Importer s'ouvre sur une copie d'avant l'envoi.
- **La sauvegarde s'arrête pour de bon sur un jeton périmé (419).** Les modifications suivantes ne sont plus enregistrées, alors que l'envoi des photos renouvelle déjà le jeton.

Les deux premiers sont contraires à la spec `app-shell`, « Données à jour après une écriture ». Sur le troisième, le mainteneur a tranché : la sauvegarde renouvelle le jeton et renvoie la correction.

Les changements dont celui-ci dépend sont archivés : `scorecard-ai-import`, `offline-pwa`, `optimize-performance` et `single-write-outcome`.

## What Changes

- Une correction acceptée fait oublier les pages préchargées, même si l'écran est déjà quitté.
- Une photo gardée acceptée les fait oublier aussi, quel que soit l'écran affiché.
- Sauvegarde automatique, sur un 419 : le jeton est renouvelé et la correction renvoyée une fois, sans rien demander, même si l'utilisateur vient de quitter l'écran. Sur un second 419, l'écran affiche « Modifications non enregistrées » et, tant qu'il reste ouvert, réessaie 5 s plus tard.
- Un seul module porte le jeton, les en-têtes, le renouvellement après un 419, la traduction de la réponse en une issue et l'oubli des pages préchargées. Les deux envois l'emploient.

Non-objectifs :

- changer la file des photos : statuts, un essai de plus après un 419, 60 s au plus par requête, verrou entre onglets (ADR 0016) ;
- faire passer ces envois par `lib/single-write.ts` (ADR 0018) ;
- renouveler le jeton pour une écriture par visite Inertia ;
- renvoyer une correction refusée quand l'onglet est fermé : plus aucun code ne tourne pour le faire ;
- prévenir les autres onglets ou appareils : la règle de fraîcheur des pages préchargées les couvre déjà.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `scorecard-import` : deux exigences nouvelles, « Correction renvoyée après un jeton périmé » et « Jeton encore périmé au second envoi ».
- `app-shell` : « Données à jour après une écriture » couvre l'écran déjà quitté et la photo gardée, avec un scénario pour chacun.

## Impact

- Front seulement, sous `resources/js` : un module `lib/fetch-write.ts`, `lib/photo-queue.ts` et `components/round-editor/autosave.ts`.
- Tests : les cas d'en-têtes, de 419 et d'oubli passent sur le module, comme l'issue le demande. Le design (D5) nomme ceux qui changent de fichier.
- Documentation : ADR 0020, `ARCHITECTURE.md`, `CHANGELOG.md` et la carte du skill `verify-golf-handicaps`.
- Aucune route, aucune migration, aucune dépendance.
- Accès et confidentialité : rien ne s'ouvre. Une session fermée répond toujours 401, sans renouvellement ni renvoi. Le jeton ne va qu'au serveur de l'application et n'est ni affiché ni journalisé.
- Changements ouverts : `virtual-match` et `isolate-demo-round-draws` sont terminés et touchent d'autres capacités. Aucun conflit.
- Retour arrière : annuler les commits. Aucune donnée n'est écrite autrement.
