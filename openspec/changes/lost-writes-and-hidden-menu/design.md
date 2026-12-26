# Design : photos et corrections perdues, liste cachée par la barre d'onglets

## Context

Voir `proposal.md` pour le besoin.

- Le disque `photos` a `throw` et `report` à `false` : `put()` rend `false` sans lever ni journaliser. `LegacyPhotos` lit ce retour, `CreateImport` l'ignore.
- `photo-queue.ts` garde la photo sur un 5xx et l'efface sur un 422 (ADR 0016). Une `DomainException` donne un 422.
- `autosave.ts` compare la carte à la dernière acceptée avant de regarder si un envoi est en cours.
- `photo-queue.ts` garde pour toujours la promesse de connexion, même rejetée.
- `popover.tsx` porte `z-50`, la barre d'onglets `--z-sticky-nav` (300). `--z-dropdown` (100) n'est lu par personne.

## Goals / Non-Goals

**Goals :** ne jamais annoncer comme gardé ce qui ne l'est pas, et réessayer sans recharger l'application.

**Non-Goals :** changer le délai, les réessais ou le verrou de ces envois.

## Decisions

### D1. Une photo non écrite est une erreur 500

`CreateImport` lève une `RuntimeException` quand `put()` rend `false`, après avoir effacé ce qui a pu être écrit. Laravel la journalise et répond 500 : le téléphone garde la photo et la renvoie plus tard.

Écarté : une `DomainException`, qui répond 422 et fait effacer la photo ; `throw => true` sur le disque, qui change aussi les effacements après commit de `DeleteRound` et `DeleteImport`.

### D2. Pendant un envoi, la valeur du serveur est inconnue

`send()` regarde d'abord l'envoi en cours : toute modification attend sa fin, et la comparaison se fait ensuite avec la carte acceptée. Après un échec, `saved` devient `null` : la carte a pu arriver sans que la réponse revienne, donc même un retour à l'ancienne valeur repart. L'écran quitté pendant l'envoi part de la même façon.

### D3. La connexion à la base locale se rouvre

Une ouverture ratée oublie sa promesse, et le prochain appel rouvre. Une connexion fermée se voit quand `transaction()` lève : `transact()` rouvre alors une fois et recommence. La transaction n'a pas commencé, donc rien n'est écrit deux fois.

Écarté : écouter `onclose` en plus, qui n'apporte rien puisque `transaction()` lève toujours sur une connexion fermée.

### D4. `--z-dropdown` entre la barre et la feuille

`--z-dropdown` passe de 100 à 350, entre `--z-sticky-nav` (300) et `--z-modal` (400), et le popover le lit. Le calendrier de l'éditeur emploie le même composant ; aucune barre d'onglets n'est affichée sur cet écran.

Écarté : réserver la hauteur de la barre par `collisionPadding`, ce qui rétrécit la liste et dépend de la zone sûre.

## Risks / Trade-offs

- Un disque plein longtemps fait renvoyer la même photo à chaque ouverture. C'est voulu : elle n'est pas perdue, et le journal du serveur le dit.
- Un retour à la valeur de départ après un échec coûte un envoi, parfois inutile.
