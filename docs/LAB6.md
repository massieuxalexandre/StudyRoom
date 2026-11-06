# Lab 6 — CRUD StudyRoom

## Périmètre

Le lab 6 demande de choisir les entités principales du projet, exposer leurs cinq opérations CRUD, tester chaque entité avec Vitest/Supertest et suivre le workflow branche → commit → push → pull request → CI.

Cette implémentation part du lab 5 fusionné sur `main`, qui utilise des tableaux JavaScript en mémoire. Les trois entités déjà présentes sont retenues :

| Entité | Champs gérés | Route de collection |
|---|---|---|
| Salle | `id`, `name`, `capacity` | `/api/rooms` |
| Étudiant | `id`, `name`, `email` | `/api/students` |
| Réservation | `id`, `roomId`, `studentId`, `date`, `timeSlot` | `/api/reservations` |

Chacune expose `GET /`, `GET /:id`, `POST /`, `PUT /:id` et `DELETE /:id` à partir de sa route de collection. La disponibilité est une vue calculée des réservations et garde sa route `GET /api/rooms/:roomId/availability?date=YYYY-MM-DD`.

## Critères d'acceptation

1. Une création retourne `201`, un identifiant et l'URL de la ressource dans `Location`.
2. Une ressource créée ou modifiée est retrouvée par son ID et dans la liste.
3. Le `PUT` remplace tous les champs métier, valide les données avant toute écriture et conserve l'ID.
4. Une suppression retourne `204` sans corps ; les lectures ou nouvelles suppressions de cet ID retournent ensuite `404`.
5. Un identifiant mal formé retourne `400` ; un identifiant valide absent retourne `404`.
6. Les IDs ne sont pas réutilisés durant la vie du processus, même après une suppression.
7. Un email étudiant est normalisé et unique ; un doublon retourne `409` sans modification.
8. Une réservation référence une salle et un étudiant existants ; toute référence absente retourne `404`.
9. Une salle/date/créneau ne peut avoir qu'une réservation. Un conflit retourne `409`.
10. Modifier une réservation libère l'ancien créneau seulement après validation du nouveau. Une modification échouée conserve l'état précédent. Deux déplacements concurrents vers le même créneau ne peuvent pas réussir tous les deux.
11. Une salle ou un étudiant référencé par une réservation ne peut pas être supprimé (`409`). L'annulation préalable permet sa suppression.
12. Les erreurs ont le format JSON commun `{ "error": true, "message": "…" }`.

## Validation et rendu

```sh
npm ci
npm run lint
npm test -- --coverage
npm run test:postman
```

La collection Postman couvre les CRUD et nettoie les ressources créées. Son export JSON et sa version Local View sont générés depuis `scripts/generate-postman.js` avec `npm run postman:generate`.

La CI GitHub existante vérifie le lint et les tests avec couverture sur les branches `feature/**` et les PR. Les tâches Jira et leurs clés doivent être associées au travail par le groupe ; aucune tâche Atlassian n'est créée ou modifiée par ce code.
