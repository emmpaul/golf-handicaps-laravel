# Spec Delta

## ADDED Requirements

### Requirement: Vérification avec le serveur de développement
Le mode d'emploi SHALL donner l'ordre à suivre pour prouver un scénario qui demande `make dev` : le lancement complet et son diagnostic en code 0 d'abord, `make dev` ensuite. Il MUST dire que l'échec du point « assets compilés » est alors attendu, et que `make dev` tourne jusqu'au nettoyage.

#### Scenario: Scénario à prouver pendant le développement
- **GIVEN** un scénario demande que `make dev` tourne et que `public/hot` existe
- **WHEN** un agent sans autre contexte suit le mode d'emploi
- **THEN** le diagnostic sort en code 0 avant le lancement de `make dev`, et le parcours se fait pendant que `public/hot` existe et que le navigateur répond

#### Scenario: Diagnostic relancé pendant le développement
- **GIVEN** l'agent a lancé `make dev` après un diagnostic en code 0
- **WHEN** il relance le diagnostic, qui sort en code non nul avec « assets compilés » pour seul échec
- **THEN** le mode d'emploi lui dit de poursuivre le parcours sans lancer `make dev-stop`

#### Scenario: Autre point en échec pendant le développement
- **GIVEN** `make dev` tourne
- **WHEN** le diagnostic marque aussi « navigateur » en échec
- **THEN** le mode d'emploi demande de corriger ce point avant de poursuivre

#### Scenario: Nettoyage après le développement
- **WHEN** l'agent suit le nettoyage du mode d'emploi, une fois le parcours fini
- **THEN** le Vite et le navigateur qu'il a lancés sont arrêtés, et `public/hot` n'existe plus
