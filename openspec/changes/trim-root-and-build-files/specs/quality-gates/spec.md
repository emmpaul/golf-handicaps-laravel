# Spec Delta

## ADDED Requirements

### Requirement: Types contrôlés par une seule commande
`make lint` SHALL être le seul contrôle des types TypeScript que le dépôt propose. Il MUST couvrir tout le code TypeScript écrit dans le projet, primitives de `resources/js/components/ui` comprises ; seul le code généré par Wayfinder en est écarté. Il MUST échouer quand un module emploie un nom qu'il n'importe pas, ne déclare pas et que le navigateur ne fournit pas, même si ce nom existe dans le service worker.

#### Scenario: Fonction du service worker employée sans import
- **GIVEN** `public/sw.js` déclare `cacheKey`, et un test l'importe
- **WHEN** un module de `resources/js` appelle `cacheKey(request)` sans import ni déclaration, et qu'on lance `make lint`
- **THEN** la cible échoue en nommant le fichier et `cacheKey`

#### Scenario: Erreur de type
- **WHEN** une fonction de `resources/js` déclarée `string` rend un nombre et qu'on lance `make lint`
- **THEN** la cible échoue en nommant le fichier et la ligne

#### Scenario: Erreur de type dans une primitive
- **WHEN** une fonction de `resources/js/components/ui` déclarée `string` rend un nombre et qu'on lance `make lint`
- **THEN** la cible échoue en nommant le fichier et la ligne

#### Scenario: Aucun second contrôle des types
- **GIVEN** un arbre propre où `make lint` passe
- **WHEN** on liste les scripts de `package.json` et de `composer.json`
- **THEN** aucun ne lance un autre contrôle des types, qui pourrait donner un autre verdict
