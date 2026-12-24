# Accès et accueil

## Sub-features

- Code d'accès partagé, demandé sur `/login` à toute visite sans session.
- Accueil `/` : joueurs classés par index, dernier round et son classement net, import à vérifier.
- Barre d'onglets : Rounds, Handicaps, Parcours, Joueurs, et le bouton Importer.
- Déconnexion depuis l'accueil.

## How to get to it (user POV)

Le joueur ouvre l'application, tape le code du groupe et arrive sur l'accueil. Le lien « Golf », en haut des pages d'onglet, y ramène.

## Driving it

```bash
drive login
drive open /
drive click link "Rounds" --in navigation --named "Sections"
drive click link "Golf"
drive click button "Se déconnecter"
drive login
```

État qui prouve :

- après `login`, l'adresse est `/` et la zone « Index » liste Gab, Sean et Manu, dans cet ordre ;
- après « Se déconnecter », l'adresse est `/login`, et `drive open /rounds` y ramène aussi.

## Gotchas

- `drive login` lit le code dans `.env`. Ne pas remplir « Code d'accès » avec `fill` : le code se retrouverait dans les arguments de la commande.
- Un mauvais code répété déclenche le limiteur de tentatives ; attendre le délai affiché.
- « Se déconnecter » n'existe que sur l'accueil.
- Échec connu : le mode hors ligne ne se pilote pas avec `drive`, qui n'a pas de commande pour couper le réseau. Un script `playwright-core` jetable sous `reports/`, branché sur le Chrome de `make browser` par `connectOverCDP`, le fait : `Network.enable` puis `Network.setBypassServiceWorker` avec `bypass: true` sur une session CDP de la page, car le service worker relaie les écritures ; ensuite `context.setOffline(true)`, et `false` pour rétablir. Toucher alors un bouton d'envoi affiche « Hors ligne : rien n'a été envoyé. » et garde la saisie. La console porte une erreur `net::ERR_INTERNET_DISCONNECTED` par écriture coupée : elle est attendue. Le même contournement permet à `page.route` de retarder une réponse.
- Sans réseau, une pilule « Hors ligne » flotte au-dessus de la barre d'onglets, ou de la barre « Enregistrer » dans l'éditeur, sans rien déplacer ; page défilée jusqu'en bas, elle peut couvrir la ligne de version.
- La rangée des imports à vérifier et les liens texte s'estompent pendant l'appui. `drive click` ne le montre pas : il relâche aussitôt.
- Groupe vide : sous « INDEX », « Aucun joueur. » puis le lien « Ajouter un joueur », qui ouvre `/players`. `make demo` ne le montre pas, il crée trois joueurs.
