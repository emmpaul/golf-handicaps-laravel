# Spec Delta

## MODIFIED Requirements

### Requirement: Navigateur jetable
`make browser` SHALL lancer sur l'hôte un Chrome sans interface, avec un profil propre sous `reports/browser/`, exposé sur le port de débogage `CDP_PORT` (9333 par défaut), et afficher `BU_CDP_URL=http://127.0.0.1:9333`. Si ce navigateur répond déjà, il affiche l'URL sans en lancer un second. `make browser-stop` SHALL fermer ce navigateur, et rien d'autre.

#### Scenario: Premier lancement
- **WHEN** on lance `make browser` sur un hôte qui a Chrome
- **THEN** la sortie se termine par `BU_CDP_URL=http://127.0.0.1:9333` et `http://127.0.0.1:9333/json/version` répond

#### Scenario: Navigateur déjà lancé
- **GIVEN** `make browser` a déjà été lancé
- **WHEN** on le relance
- **THEN** il affiche la même URL et un seul processus Chrome écoute sur 9333

#### Scenario: Chrome absent
- **WHEN** aucun binaire Chrome ou Chromium n'est trouvé
- **THEN** la commande échoue avec un message qui demande de régler `CHROME`

#### Scenario: Fermeture du navigateur seul
- **GIVEN** `make dev` et `make browser` tournent
- **WHEN** on lance `make browser-stop`
- **THEN** plus rien ne répond sur le port 9333, Vite répond toujours et `public/hot` existe

#### Scenario: Aucun navigateur à fermer
- **WHEN** on lance `make browser-stop` sans navigateur lancé
- **THEN** la commande sort en code 0
