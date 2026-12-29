# Spec Delta

## MODIFIED Requirements

### Requirement: Navigateur jetable
`make browser` SHALL lancer sur l'hôte un Chrome sans interface, avec un profil propre sous `reports/browser/`, exposé sur le port de débogage `CDP_PORT` (9333 par défaut), et afficher `BU_CDP_URL=http://127.0.0.1:9333`. Si ce navigateur répond déjà, il affiche l'URL sans en lancer un second. S'il échoue, il MUST NOT laisser tourner le Chrome qu'il a lancé.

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

#### Scenario: Port tenu par un autre programme
- **GIVEN** un programme qui n'est pas un navigateur tient le port 9333 et répond en erreur
- **WHEN** on lance `make browser`, puis `CDP_PORT=9444 make browser`
- **THEN** la première commande échoue après 15 s et ferme le Chrome qu'elle a lancé, et la seconde affiche `BU_CDP_URL=http://127.0.0.1:9444`

## ADDED Requirements

### Requirement: Un seul navigateur jetable à la fois
Un seul Chrome de `make browser` tourne à la fois, tous ports confondus : si le sien vit déjà sans répondre sur l'adresse demandée, la commande SHALL échouer en le nommant, sans rien lancer ni en perdre la trace.

#### Scenario: Navigateur déjà lancé sur un autre port
- **GIVEN** `CDP_PORT=9444 make browser` a été lancé
- **WHEN** on lance `make browser`
- **THEN** la commande échoue en nommant le Chrome déjà lancé et indique `make browser-stop`, ce Chrome répond toujours sur 9444, et `make browser-stop` le ferme

#### Scenario: Navigateur figé
- **GIVEN** le Chrome de `make browser` ne répond plus
- **WHEN** on relance `make browser`, puis `make browser-stop`, puis `make browser`
- **THEN** la première commande échoue en nommant ce Chrome, la deuxième le ferme, et la troisième affiche `BU_CDP_URL=http://127.0.0.1:9333`

### Requirement: Fermeture du navigateur jetable
`make browser-stop` SHALL fermer le navigateur lancé par `make browser`, même figé et quel que soit son port, et rien d'autre.

#### Scenario: Fermeture du navigateur seul
- **GIVEN** `make dev` et `make browser` tournent
- **WHEN** on lance `make browser-stop`
- **THEN** plus rien ne répond sur le port 9333, Vite répond toujours et `public/hot` existe

#### Scenario: Aucun navigateur à fermer
- **WHEN** on lance `make browser-stop` sans navigateur lancé
- **THEN** la commande sort en code 0
