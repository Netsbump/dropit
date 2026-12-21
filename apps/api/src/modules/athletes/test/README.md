# Tests du bounded context `athletes`

Cette documentation décrit l'organisation et l'intention des tests. Elle reste volontairement indépendante des noms de classes, méthodes et fonctions du code source.

## Objectif

Les tests doivent exploiter la séparation hexagonale du bounded context :

- tester le domaine sans framework ni base de données ;
- tester l'application avec des ports sortants simulés ;
- tester les adapters à leurs frontières techniques ;
- réserver les tests d'intégration au wiring et à la persistance.

Un test vérifie un comportement observable, pas l'implémentation privée qui le produit.

## Flux général

```mermaid
flowchart TD
  Spec[Spec comportementale] --> Fixture[Fixture / factory de scénario]
  Spec --> SUT[Code testé]
  SUT --> Ports[Ports applicatifs]
  Ports --> Doubles[Fakes / spies en mémoire]
  SUT --> Assertions[Résultat, erreur ou interaction observable]

  Integration[Spec d'intégration] --> Composition[Composition réelle]
  Composition --> Adapter[Adapters]
  Adapter --> Persistence[Persistance ou service externe]
```

## Niveaux de tests

| Niveau | Dépendances autorisées | Doubles utilisés | Responsabilité |
| --- | --- | --- | --- |
| Domaine | Aucune dépendance technique | Aucun ou très peu | Invariants, factories, transitions et erreurs métier |
| Application | Ports et modèles applicatifs | Fakes et spies en mémoire | Orchestration, autorisations, isolation organisationnelle et propagation des erreurs |
| Adapter | Contrat du port et technologie ciblée | Contrats externes simulés si nécessaire | Traduction entre le cœur applicatif et l'infrastructure |
| Intégration | Composition réelle, éventuellement base de données | Minimum nécessaire | Wiring Nest, configuration, requêtes et persistance |

Les règles métier ne doivent pas être testées uniquement dans les tests d'intégration. Les tests les plus nombreux et les plus rapides se trouvent dans le domaine et l'application.

## Fixtures et factories

Les fixtures fournissent les données de départ des scénarios. Elles doivent :

- produire par défaut un objet ou une entrée valide ;
- utiliser des identifiants déterministes et valides ;
- créer une nouvelle instance à chaque appel lorsqu'un objet peut être modifié ;
- accepter des surcharges limitées au comportement testé ;
- rester dépourvues d'assertions et de logique propre au scénario ;
- éviter toute dépendance à NestJS, MikroORM, PostgreSQL ou à un service externe.

Une fixture décrit un **état de départ**. Elle ne doit pas masquer l'action effectuée par le test ni reproduire le code de production.

Les fakes implémentent les ports nécessaires au scénario. Ils enregistrent ou retournent des valeurs contrôlées afin que le test puisse vérifier le résultat et les interactions pertinentes, sans démarrer l'infrastructure réelle.

## Organisation des specs

Les fichiers `*.spec.ts` sont placés près de la couche qu'ils testent :

- `domain/` pour les invariants et objets métier ;
- `application/` pour les use cases et policies ;
- `http/` pour les mappers et la traduction des erreurs ;
- `infrastructure/` pour les adapters, mappers de persistence et comportements de repository.

Chaque spec suit de préférence le cycle **Arrange / Act / Assert** :

1. préparer une fixture et les doubles nécessaires ;
2. exécuter une seule intention métier ;
3. vérifier le résultat, l'erreur ou l'interaction observable.

Les tests doivent éviter de vérifier des détails privés, l'ordre d'appels sans valeur métier ou des structures internes susceptibles d'évoluer.

## Quand écrire un test d'intégration

Un test d'intégration est pertinent lorsqu'il vérifie une frontière que les tests unitaires ne peuvent pas garantir :

- branchement réel des providers et tokens ;
- mapping ORM et chargement des relations ;
- comportement d'une requête de lecture ou de pagination ;
- persistance, contraintes et transaction ;
- traduction HTTP complète avec guards et filter.

Il ne doit pas devenir un substitut aux tests du domaine ou de l'application. Les tests d'intégration restent ciblés, peu nombreux et indépendants autant que possible.
