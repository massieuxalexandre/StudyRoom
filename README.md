# StudyRoom — Lab 5

API REST de réservation de salles d'étude avec Node.js et Express. Comme dans les exemples du lab 5, les données sont stockées dans des tableaux JavaScript. Elles sont effacées à chaque redémarrage du serveur.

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
| GET | `/api/students` | Lister les étudiants |
| POST | `/api/students` | Ajouter un étudiant |
| GET | `/api/reservations` | Lister les réservations |
| POST | `/api/reservations` | Réserver un créneau |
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

Réponses : `200` pour les lectures, `201` pour les créations, `204` pour une annulation, `400` pour des données invalides, `404` pour une ressource absente et `409` pour un créneau déjà réservé. Les erreurs retournent `{ "error": true, "message": "…" }`.

Les routes du lab 4 sont conservées : `/`, `/health`, `/version`, `/info` et `/boom` (erreur 500 volontaire).

## Tests et CI

```sh
npm run lint
npm test -- --coverage
```

La CI exécute ces vérifications sur le code de l'API. `vitest.config.js` configure la couverture et impose au moins 80 % des lignes, instructions et fonctions. Le rapport se trouve dans `coverage/index.html`. Les tests utilisent uniquement les tableaux en mémoire, sans téléchargement ni lancement de base de données.

## Postman

Démarrer l'API, importer `postman/StudyRoom.postman_collection.json` dans Postman et exécuter la collection dans l'ordre. Elle crée une salle et un étudiant, réserve un créneau, vérifie le conflit puis annule. Les identifiants et la date du lendemain sont renseignés automatiquement.

Le dossier `/postman/` et l'export de la collection sont demandés page 10, section 4.6 du lab 5. Le nom est adapté au projet StudyRoom.

## Organisation et rendu

Les quatre modules métier sont dans `src/routes/auto/` : `rooms`, `students`, `reservations` et `availability`. Les tableaux partagés sont dans `src/data.js` et les tests métier dans `test/studyroom.test.js`.

Les exercices JavaScript de la section 2 (`src/js-practice.js`, `src/hospitalData.js`, `src/main.js`) sont gérés séparément par l'équipe. Ils sont exclus du lint et de la couverture de l'API. Ils se lancent avec `node src/js-practice.js` et `node src/main.js`.

Chaque étudiant doit implémenter et tester une route. Conserver le suivi Jira, les branches et commits liés aux tâches, les PR et la CI du lab précédent. Le dépôt doit être public et son URL ajoutée au fichier « SED Groups ».
