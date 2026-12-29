# Design

## Context

Voir `proposal.md` pour le besoin. L'issue #129 a été écrite avant l'apply de `correct-outdated-docs` : elle vise les artefacts de ce changement, archivés depuis. État vérifié dans le dépôt le 2026-12-29, sur le commit d36df36 :

- `docs/deployment.md:410` porte la note de l'ancien design D2, mot pour mot ;
- `openspec/specs/deployment/spec.md:156` porte l'exigence, avec le lieu et sans le résultat ;
- « Retour arrière du mode worker », même page, détaille l'essai du 2026-10-29 : `web` sain, `/up` et `/login` en 200, `/api/version` en `0.2.0`. Cet essai a donc réussi, mais la note ne le dit pas.

## Goals / Non-Goals

**Goals :** qu'un opérateur qui suit la note à la lettre respecte l'exigence, sans laisser de phrase fausse dans la section.

**Non-Goals :** imposer un tableau ou un modèle d'essai à remplir.

## Decisions

### D1. Le texte de la note

Le paragraphe de `docs/deployment.md:410` devient :

> Aucun essai du retour à l'image précédente n'a été consigné sur le serveur. Seul le retour du mode worker à l'image `v0.2.0` a été essayé, avec succès, sur la stack locale le 2026-10-29 (« Retour arrière du mode worker »). Un essai fait plus tard se note ici, réussi ou non, avec sa date, ses versions, son lieu et son résultat. Le premier noté retire « Seul » de la deuxième phrase ; le premier fait sur le serveur remplace aussi la première.

Il réunit les trois corrections de l'issue, avec deux écarts :

- « avec succès » s'ajoute à l'essai du 2026-10-29, puisque l'exigence demande désormais le résultat de chaque essai consigné ;
- « Seul » part dès le premier essai noté, et pas seulement s'il a lieu sur le serveur : un essai local de `v0.5.0` à `v0.4.0` rendrait déjà la phrase fausse.

### D2. Ce qui compte comme réussi ne se redéfinit pas

« Retour arrière » demande déjà de vérifier que `/api/version` répond l'ancienne `version`. Les scénarios s'appuient sur ce contrôle, sans critère nouveau.

### D3. Une seule phrase de l'archive se corrige

Le projet corrige une archive quand une de ses phrases était inexacte à sa date (`settle-dead-php-trim`, D3). Dans `openspec/changes/archive/2026-12-29-correct-outdated-docs/` :

- `proposal.md`, « Modified Capabilities » : le résumé de l'exigence oubliait le lieu, que le delta demandait. « avec la date et les versions, ou » devient « avec la date, les versions et le lieu, ou » ;
- `proposal.md`, « What Changes », et `design.md`, D2 : rien ne change, contrairement à ce que propose l'issue. Ces phrases décrivent la note telle qu'elle a été écrite, sans le lieu ;
- le delta et `tasks.md` : rien ne change, ils ont été appliqués tels quels.

### D4. Ni test, ni ADR, ni passe navigateur

Un test qui chercherait ces phrases recopierait le texte sans rien prouver du code. Aucune décision d'architecture n'est prise et aucune page ne change.

## Risks / Trade-offs

- [La consigne de la note reste écrite après le premier essai, alors qu'elle ne sert plus] → sans danger : elle parle du « premier », et l'opérateur peut la retirer en notant son essai.
