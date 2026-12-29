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
- Première page prise en main par le service worker : `controller` non nul ne prouve rien dans un profil déjà utilisé, et `make dev-stop` garde le profil de `make browser`. Partir de rien, par un script jetable comme ci-dessus mais sans `setBypassServiceWorker`, car `drive` n'a pas de commande pour cela. Sur `/offline.html`, qui n'enregistre pas de service worker, appeler `unregister()` sur chaque enregistrement et `caches.delete()` sur chaque cache, puis fermer tous les onglets de l'application, un onglet vide restant ouvert. Ouvrir `/login` une seule fois : sans recharger ni naviguer, `navigator.serviceWorker.controller` devient non nul en moins de 5 s, et `registration.active.scriptURL` finit par `/sw.js`. Si `clients.claim()` manque, `active` est là mais `controller` reste nul.
- Sans réseau, une pilule « Hors ligne » flotte au-dessus de la barre d'onglets, ou de la barre « Enregistrer » dans l'éditeur, sans rien déplacer ; page défilée jusqu'en bas, elle peut couvrir la ligne de version.
- La rangée des imports à vérifier et les liens texte s'estompent pendant l'appui. `drive click` ne le montre pas : il relâche aussitôt.
- Groupe vide : sous « INDEX », « Aucun joueur. » puis le lien « Ajouter un joueur », qui ouvre `/players`. `make demo` ne le montre pas, il crée trois joueurs.
- Onglet touché sur une adresse avec fragment : ouvrir `/rounds#x` depuis une autre page, par exemple `/players` (depuis `/rounds`, le navigateur ajoute seulement le fragment, sans recharger), toucher l'onglet « Joueurs », puis « précédent ». Page défilée, l'onglet « Rounds » remonte en haut par un défilement doux, sans requête vers `/rounds`, et l'adresse reste `/rounds#x`. Le retour par l'historique est nécessaire : à l'ouverture directe, l'onglet défile de toute façon et ne prouve rien.
- Retour par l'historique sur un fragment tapé : sur `/rounds`, ajouter `#x` par `location.hash`, puis « précédent » et « suivant ». L'onglet « Rounds » garde `aria-current` et son libellé, `main` reste à l'opacité 1, et l'onglet touché remonte la page sans requête. `drive` ne fait ni l'historique, ni le compte des requêtes : passer par le script jetable décrit plus haut.
- Accueil rendu par l'historique : sur `/`, ajouter `#x` par `location.hash`, puis « précédent » et « suivant ». À `/#x`, « Golf » reste un texte sans lien.
- Champ du code pendant un second envoi : après « Code incorrect », envoyer un autre code faux et retenir la réponse avec `page.route`. Pendant « Connexion… », le champ n'a ni `aria-invalid`, ni `aria-describedby`, ni bordure ambre ; à la réponse, « Code incorrect » et les deux attributs reviennent. Si le réseau est coupé avant la réponse (`context.setOffline(true)`, puis laisser partir la requête retenue), « Connexion… » disparaît, « Code incorrect », les deux attributs et la bordure ambre reviennent, la saisie reste et « Entrer » est actif ; la console porte l'erreur `net::ERR_INTERNET_DISCONNECTED` attendue. Premier envoi coupé de la même façon, sur `/login` rechargé : « Connexion… » disparaît sans aucun message, le champ n'a aucune des deux marques et « Entrer » est actif. Le limiteur compte 10 essais par minute.
