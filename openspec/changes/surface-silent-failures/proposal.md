# Proposition : montrer les échecs que l'écran passe sous silence

## Why

Quand le stockage du téléphone ou le réseau échoue au mauvais moment, l'application se tait ou accuse la mauvaise requête (issue GitHub 86). Trois exemples :

- Le serveur a reçu la photo, mais le téléphone n'arrive pas à effacer sa copie : l'écran revient aux tuiles sans un mot, et la liste des imports ne bouge pas.
- « Retirer » échoue : rien ne change à l'écran, et rien ne le dit.
- Le rafraîchissement d'une liste échoue pendant l'enregistrement d'un round : « Hors ligne : rien n'a été envoyé. » s'affiche, alors que le round peut encore être enregistré.

`lost-writes-and-hidden-menu` (PR 84) a réglé les pertes de données. Restent ces échecs muets et des états qui ne se remettent pas à zéro.

## What Changes

Écran Importer :

- Une photo reçue par le serveur donne son message habituel et recharge la liste des imports, même si le téléphone n'arrive pas à effacer sa copie. La copie reste « En attente d'envoi » jusqu'au prochain envoi, qui l'efface sans créer de second import.
- Photos en attente illisibles : message « Photos en attente illisibles sur ce téléphone. Recharge la page. », une seule fois.
- « Retirer » sans effet : message « Photo non retirée. Réessaie. », et la photo reste dans la liste.
- Un onglet fermé pendant un envoi ne laisse plus « Envoi d'1 photo… » affiché ni « Retirer » désactivé dans les autres onglets.
- Tant qu'un onglet envoie une photo, « Retirer » reste désactivé sur elle partout : aussi dans un onglet ouvert après le début de l'envoi, et quand un autre onglet garde ou retire une photo.
- Une photo que le navigateur n'arrive pas à dessiner donne « Format de photo non lisible, exporte-la en JPEG » au lieu de partir vide.

Ailleurs :

- « Hors ligne : rien n'a été envoyé. » ne s'affiche que pour une écriture qui échoue, jamais pour une lecture qui échoue en même temps.
- Une correction d'import renvoyée après un échec ne part plus en double quand l'application passe en arrière-plan ou se ferme. L'envoi se poursuit après la fermeture : la correction n'est pas perdue.

Sans effet visible : une erreur du stockage garde sa cause, et la table de suivi des envois oublie chaque photo dès que son sort est connu.

Non-objectifs :

- les autres constats de l'issue 94, dont les fonctions de message en double ;
- changer les délais, le rythme des réessais, le verrou des envois ou le moment où une photo repart ;
- un message pour une lecture qui échoue faute de réseau ;
- le serveur, qui reconnaît déjà une photo reçue deux fois.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `scorecard-import` : cinq exigences nouvelles (photo reçue mais pas effacée, photos en attente illisibles, photo non retirée, onglet fermé pendant un envoi, photo impossible à préparer) et une sixième sur la correction renvoyée une seule fois. « Envoi au retour du réseau » et « Photo refusée à l'envoi » disent ce qui arrive quand l'effacement échoue.
- `offline-mode` : une exigence nouvelle, « Message hors ligne réservé aux écritures ».

## Impact

- Front seulement : `photo-queue.ts`, `photo-sync.ts`, `offline.ts`, `pending-photos.tsx`, `decode-photo.ts`, `autosave.ts` et leurs tests.
- Documentation : `ARCHITECTURE.md`, `DESIGN.md`, `CHANGELOG.md` et la carte du skill `verify-golf-handicaps`.
- Aucune route, aucune migration, aucune dépendance.
- Accès et confidentialité : rien ne change. Les photos restent sur le téléphone comme avant, et les messages ne contiennent ni nom ni score.
- Dépendances : `offline-pwa` et `single-fetch-write` sont archivés. `lost-writes-and-hidden-menu` est fusionné et terminé, pas encore archivé ; ses exigences ne sont pas touchées ici.
- Issues 86 et 94 : BUG-50 (table `settled` jamais vidée en entier) est réglé ici, et le constat L19-1, qui demandait de retirer la table, est écarté. Une photo reçue peut maintenant rester dans la file : sans la table, l'écran la dirait gardée. L'union `UploadFate` reste.
- Retour arrière : annuler les commits. Le format des photos gardées ne change pas.
