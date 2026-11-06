# StudyRoom — Lab 6

API REST de réservation de salles d'étude avec Node.js et Express. Le lab 6 complète le CRUD des trois entités retenues dans la version du lab 5 validée par le groupe : salles, étudiants et réservations. Les données sont stockées dans des tableaux JavaScript et sont effacées à chaque redémarrage du serveur.

## Démarrer

Prérequis : Node.js >= 22.14.

```sh
npm ci
npm run dev
```

L'API écoute sur http://localhost:3000. Aucun serveur de base de données, Docker ou fichier `.env` n'est nécessaire.

## Routes

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/rooms` | Lister les salles |
| POST | `/api/rooms` | Ajouter une salle |
| GET | `/api/rooms/:id` | Consulter une salle |
| PUT | `/api/rooms/:id` | Remplacer le nom et la capacité d'une salle |
| DELETE | `/api/rooms/:id` | Supprimer une salle sans réservation |
| GET | `/api/students` | Lister les étudiants |
| POST | `/api/students` | Ajouter un étudiant |
| GET | `/api/students/:id` | Consulter un étudiant |
| PUT | `/api/students/:id` | Remplacer le nom et l'email d'un étudiant |
| DELETE | `/api/students/:id` | Supprimer un étudiant sans réservation |
| GET | `/api/reservations` | Lister les réservations |
| POST | `/api/reservations` | Réserver un créneau |
| GET | `/api/reservations/:id` | Consulter une réservation |
| PUT | `/api/reservations/:id` | Modifier la salle, l'étudiant, la date et le créneau |
| DELETE | `/api/reservations/:id` | Annuler une réservation |
| GET | `/api/rooms/:roomId/availability?date=YYYY-MM-DD` | Consulter les disponibilités |

Créer d'abord une salle :

```json
{ "name": "Salle A101", "capacity": 6 }
```

Puis un étudiant :

```json
{ "name": "Alice", "email": "alice@example.com" }
```

Utiliser leurs identifiants `id` retournés par l'API pour réserver :

```json
{ "roomId": 1, "studentId": 1, "date": "2027-01-15", "timeSlot": "09:00" }
```

Les créneaux durent une heure et commencent à `09:00`, `10:00`, `11:00`, `14:00`, `15:00` ou `16:00`. Une même salle ne peut être réservée deux fois pour la même date et le même créneau. L'annulation supprime la réservation et libère le créneau.

Un `PUT` demande tous les champs de la ressource, dans le même format que le `POST`. L'identifiant est conservé ; les champs inconnus et un éventuel `id` dans le corps sont ignorés. Les emails sont normalisés en minuscules et doivent être uniques. Les identifiants ne sont pas réutilisés après une suppression, durant la vie du processus.

Exemple : pour déplacer la réservation `7` à 10h, envoyer un `PUT /api/reservations/7` :

```json
{ "roomId": 1, "studentId": 1, "date": "2027-01-15", "timeSlot": "10:00" }
```

Le serveur vérifie toutes les données et les références avant modification. En cas de conflit ou d'erreur, la réservation et son ancien créneau restent inchangés. En cas de succès, l'ancien créneau est libéré et le nouveau devient occupé. Réenvoyer le même `PUT` ne crée pas de conflit avec sa propre réservation.

Supprimer une salle ou un étudiant ayant encore des réservations renvoie `409`. Annuler ces réservations avant de supprimer la ressource. La consultation des disponibilités est une vue calculée, et non une quatrième entité à modifier séparément.

Réponses : `200` pour les lectures et modifications, `201` pour les créations (avec en-tête `Location`), `204` pour une suppression, `400` pour des données invalides, `404` pour une ressource absente et `409` pour un conflit de réservation, un email dupliqué ou une suppression bloquée. Les erreurs retournent `{ "error": true, "message": "…" }` via le gestionnaire centralisé.

Les routes du lab 4 sont conservées : `/`, `/health`, `/version`, `/info` et `/boom` (erreur 500 volontaire).

## Tests et CI

```sh
npm run lint
npm test -- --coverage
```

La CI exécute ces vérifications sur le code de l'API. `vitest.config.js` configure la couverture et impose au moins 80 % des lignes, instructions et fonctions. Le rapport se trouve dans `coverage/index.html`. Les tests utilisent uniquement les tableaux en mémoire, sans téléchargement ni lancement de base de données.

Les tests du lab 6 sont dans `test/crud.test.js` : CRUD des trois entités, persistance d'une modification, validation, identifiants immuables, absence de réutilisation des IDs, protection des références et déplacements concurrents de réservations. Les tests du lab 5 restent dans `test/studyroom.test.js`.

## Postman

Démarrer l'API, importer `postman/StudyRoom.postman_collection.json` (Lab 6, format 2.1) dans Postman et exécuter les 37 requêtes dans l'ordre. La collection couvre les trois CRUD, le déplacement d'une réservation, les conflits, les erreurs et les disponibilités. Les identifiants, un email unique et la date du lendemain sont renseignés automatiquement. Le scénario supprime les ressources qu'il crée.

La même collection est disponible dans Postman Local View sous `postman/collections/StudyRoom API - Lab 6/`. La collection locale du lab 5 reste disponible dans son propre dossier. Pour régénérer les fichiers du lab 6 : `npm run postman:generate`.

Pour vérifier la collection en ligne de commande : `npm run test:postman`. Cette commande démarre sa propre API sur un port temporaire, avec ses propres tableaux vides, puis exécute Newman 6.2.3 (téléchargé via npm au premier lancement).

Le dossier `/postman/` et l'export de la collection sont demandés page 10, section 4.6 du lab 5. Le nom est adapté au projet StudyRoom.

## Organisation et rendu

Les quatre modules métier sont dans `src/routes/auto/` : `rooms`, `students`, `reservations` et `availability`. Les tableaux partagés sont dans `src/data.js`. La validation commune et les erreurs métier sont dans `src/utils/validation.js`.

Les exercices JavaScript de la section 2 (`src/js-practice.js`, `src/hospitalData.js`, `src/main.js`) sont gérés séparément par l'équipe. Ils sont exclus du lint et de la couverture de l'API. Ils se lancent avec `node src/js-practice.js` et `node src/main.js`.

Chaque étudiant doit implémenter et tester une route. Conserver le suivi Jira, les branches et commits liés aux tâches, les PR et la CI du lab précédent. Le dépôt doit être public et son URL ajoutée au fichier « SED Groups ».

Le périmètre et les critères d'acceptation du lab 6 sont détaillés dans `docs/LAB6.md`. Cette version poursuit l'API pédagogique en mémoire du groupe ; l'authentification et la base persistante du SDD ne font pas partie de ce changement.
