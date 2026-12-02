# StudyRoom - Labs 5, 6 et 7

Une API Express pour réserver une salle d'étude, structurée selon l'architecture **MVC (Model - Controller - Routes)** avec persistance **MongoDB Atlas** via **Mongoose**.

Le Lab 7 remplace le stockage en mémoire des Labs 5 et 6 par une base MongoDB réelle, des schémas Mongoose enrichis (validations, middlewares, query helpers, index) et une suite séparée de tests unitaires et d'intégration.

## Prérequis et configuration

- Node.js `>= 22.14`
- Un cluster **MongoDB Atlas** (ou une instance MongoDB accessible via `MONGO_URI`)
- `mongosh` installé localement pour inspecter la base de données (optionnel)

Installer les dépendances puis créer le fichier `.env` à partir du modèle fourni :

```sh
npm ci
cp .env.example .env
```

Renseigner les variables dans `.env` (ce fichier est ignoré par Git et ne doit jamais être commité) :

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/studyroom?retryWrites=true&w=majority
PORT=3000
```

## Démarrer l'API

```sh
npm start
```

Ou en mode développement avec rechargement automatique :

```sh
npm run dev
```

Au démarrage, le serveur se connecte à MongoDB et affiche dans la console :

```text
Connected to MongoDB: <db-name>
API running at http://localhost:<port>
```

Par défaut, l'API écoute sur `http://localhost:3000`. Pour utiliser un autre port ponctuellement :

```sh
PORT=3001 npm run dev
```

## Interface campus et réservations de groupe

Ouvrez [l’interface StudyRoom](http://localhost:3000/etudes/) après avoir démarré le serveur. Pour réserver ou rejoindre un créneau, connectez-vous avec une adresse de la forme `prenom.nom@edu.devinci.fr`. Lors de la première connexion avec une adresse inconnue, choisissez votre école (EMLV ou ESILV) et votre année (1re à 5e). Le compte local est créé et la session s’ouvre automatiquement. Le mot de passe initial est `1234`.

Lors de la création d’une réservation, cochez **Autoriser d’autres étudiants à rejoindre** et choisissez un code à quatre chiffres. Les étudiants invités trouvent le créneau dans **Réservations**, cliquent sur **Rejoindre** et saisissent le code. L’organisateur occupe une place et chaque étudiant invité rejoint la même réservation dans la limite de la capacité de la salle. Seul l’organisateur peut modifier ou annuler la réservation.

Pour l’API, `POST /api/auth/login` ouvre la session pour un compte connu. Avec une adresse valide inconnue, il renvoie `202` et indique que l’inscription est nécessaire. `POST /api/auth/register` reçoit `email`, `school` et `studyYear` et ouvre la session après création. `GET /api/auth/session` consulte la session et `DELETE /api/auth/session` déconnecte le compte. `POST /api/reservations` accepte le champ facultatif `joinCode` (une chaîne de quatre chiffres, par exemple `"0042"`). `POST /api/reservations/:id/join` attend le `joinCode`. L’API identifie l’étudiant à partir de la session.

Les réponses exposent `joinable` et `participantIds`. Le code est stocké sous forme d’empreinte et il est fixé à la création. Cinq tentatives incorrectes dans une fenêtre de cinq minutes suspendent temporairement l’accès à cette réservation.

## Inspecter la base avec `mongosh`

Une fois connecté au cluster MongoDB Atlas avec `mongosh` :

```sh
mongosh "<MONGO_URI>"
```

Commandes utiles dans le shell `mongosh` :

```js
show dbs
use studyroom
show collections
db.rooms.find().pretty()
db.rooms.countDocuments()
```

## Les trois entités

| Entité | Collection | Champs métier à envoyer pour POST et PUT |
|---|---|---|
| Salle (`Room`) | `rooms` | `name` : texte de 1 à 120 caractères ; `capacity` : entier de 1 à 1000 |
| Étudiant (`Student`) | `students` | `name` et `email` : textes de 1 à 120 caractères ; email valide |
| Réservation (`Reservation`) | `reservations` | `roomId`, `studentId`, `date` au format `YYYY-MM-DD`, `timeSlot` |

Chaque document reçoit un identifiant MongoDB `_id` (`ObjectId` de 24 caractères hexadécimaux) au lieu de l'ancien `id` numérique du Lab 6. Cet identifiant reste inchangé lors d'une modification et les champs supplémentaires du corps JSON sont ignorés.

Les trois schémas Mongoose activent `timestamps: true` (`createdAt`, `updatedAt`) :

- **`Room`** (`src/models/room.model.js`) : nettoie `name` avant sauvegarde (`pre('save')`), expose les query helpers `byMinCapacity` et `byName`, et empêche la suppression (`pre('findOneAndDelete')`) s'il reste une réservation liée.
- **`Student`** (`src/models/student.model.js`) : nettoie `name`, normalise `email` en minuscules (`pre('save')`), expose `byEmail`, et empêche la suppression (`pre('findOneAndDelete')`) s'il reste une réservation liée.
- **`Reservation`** (`src/models/reservation.model.js`) : référence `Room` et `Student` via `ObjectId`, vérifie l'existence des entités liées et l'absence de conflit avant sauvegarde (`pre('save')`), définit un index unique `{ roomId: 1, date: 1, timeSlot: 1 }`, et expose `forRoomAndDate` et `forStudent`.

## Les 17 routes métier et 5 routes techniques

### 15 routes CRUD, 1 route de disponibilité et 1 route d’invitation

| Action | Salles | Étudiants | Réservations |
|---|---|---|---|
| Lister | `GET /api/rooms` | `GET /api/students` | `GET /api/reservations` |
| Lire un objet | `GET /api/rooms/:id` | `GET /api/students/:id` | `GET /api/reservations/:id` |
| Créer | `POST /api/rooms` | `POST /api/students` | `POST /api/reservations` |
| Modifier | `PUT /api/rooms/:id` | `PUT /api/students/:id` | `PUT /api/reservations/:id` |
| Supprimer | `DELETE /api/rooms/:id` | `DELETE /api/students/:id` | `DELETE /api/reservations/:id` |
| Disponibilités | `GET /api/rooms/:roomId/availability?date=YYYY-MM-DD` | | |
| Rejoindre | | | `POST /api/reservations/:id/join` |

### 5 routes techniques

- `GET /` : état de l'API (`{ ok: true, message: 'StudyRoom API' }`)
- `GET /health` : vérification de santé (`200 OK`)
- `GET /version` : version du package (`package.json`)
- `GET /info` : informations applicatives et runtime Node.js
- `GET /boom` : déclenche volontairement une erreur `500` pour tester le middleware d'erreur

`PUT` attend tous les champs métier de l'entité. Exemple pour modifier une salle :

```json
{ "name": "Salle A101", "capacity": 8 }
```

## Réserver une salle

Créer d'abord une salle et un étudiant, puis utiliser leurs identifiants `_id` (24 caractères hexadécimaux) retournés par l'API :

```json
{
  "roomId": "674c1a2b3c4d5e6f7a8b9c01",
  "studentId": "674c1a2b3c4d5e6f7a8b9c02",
  "date": "2027-01-15",
  "timeSlot": "09:00"
}
```

Les créneaux durent une heure et commencent à `09:00`, `10:00`, `11:00`, `14:00`, `15:00` ou `16:00`. Une salle ne peut avoir qu'une réservation pour une même date et un même créneau. Une réservation peut être modifiée tout en conservant son propre créneau.

`GET /api/rooms/:roomId/availability?date=YYYY-MM-DD` calcule les disponibilités à partir des réservations enregistrées en base. Déplacer ou annuler une réservation libère l'ancien créneau.

Avant de supprimer une salle ou un étudiant, annuler les réservations qui le référencent. Sinon, le middleware Mongoose `pre('findOneAndDelete')` refuse la suppression avec un statut `409`. Il n'y a pas de suppression en cascade.

## Réponses HTTP

| Code | Signification |
|---|---|
| `200` | Lecture ou modification réussie |
| `201` | Création réussie, document retourné avec son `_id` |
| `204` | Suppression réussie, sans corps de réponse |
| `400` | Identifiant `ObjectId` invalide, champ manquant ou données invalides |
| `403` | Code d’invitation incorrect ou réservation fermée aux inscriptions |
| `404` | Document absent ou référence à une salle / un étudiant absent |
| `409` | Créneau déjà occupé, salle complète ou conflit avec une réservation existante |
| `429` | Limite de tentatives de code atteinte |
| `500` | Erreur interne, avec message générique |

Les erreurs ont la forme `{ "error": true, "message": "..." }`. Une validation refusée ne modifie pas la base de données.

## Tests, couverture et CI

```sh
npm run lint
npm test -- --coverage
```

La suite de tests est découpée en deux niveaux :

- **Tests unitaires** (`test/unit/`) : `appInfo.test.js`, `errorHandler.test.js`, `status.test.js` et `validation.test.js` testent les fonctions pures et utilitaires en isolation, sans base de données ni appels HTTP.
- **Tests d'intégration** (`test/integration/`) : `roomsApi.test.js`, `studentsApi.test.js`, `reservationsApi.test.js`, `availabilityApi.test.js`, `systemAndDb.test.js`, `health.test.js`, `version.test.js`, `info.test.js` et `boom.test.js` exécutent de vraies requêtes HTTP via **Supertest** sur Express, les contrôleurs et les modèles **Mongoose** connectés à une base temporaire **mongodb-memory-server** (`test/helpers/mongoTestDb.js`), vidée via `deleteMany({})` avant chaque test.

La configuration Vitest (`vitest.config.js`) et la CI GitHub Actions (`.github/workflows/ci.yml`) imposent les seuils suivants :

- **80 %** minimum pour les lignes, les fonctions et les instructions (`statements`)
- **70 %** minimum pour les branches

Le rapport de couverture HTML local est généré dans `coverage/index.html`.

## Postman

Démarrer le serveur puis importer **`postman/StudyRoom-Lab7.postman_collection.json`** dans Postman. Exécuter la collection dans l'ordre : elle crée ses propres documents, récupère les `_id` MongoDB générés, vérifie le CRUD, les disponibilités et les cas d'erreur (`400`, `404`, `409`), puis supprime ses objets de test.

La variable `baseUrl` vaut `http://localhost:3000` (à adapter si le serveur utilise un autre port). Avec le CLI Postman :

```sh
postman collection run postman/StudyRoom-Lab7.postman_collection.json --no-report-events
```

Les collections et fichiers YAML des Labs 5 et 6 restent conservés dans `postman/` (`StudyRoom-Lab6.postman_collection.json`, `StudyRoom.postman_collection.json` et `postman/collections/`).

## Architecture MVC (où lire le code ?)

- `src/index.js` : point d'entrée, connexion à MongoDB puis démarrage du serveur Express.
- `src/app.js` : configuration Express, montage des routeurs MVC, fallback `404` et middleware d'erreurs.
- `src/db/mongo.js` : connexion Mongoose à MongoDB Atlas (`connectToDb`, `getDb`, `closeDb`).
- `src/models/` : modèles Mongoose `Room` (`room.model.js`), `Student` (`student.model.js`) et `Reservation` (`reservation.model.js`).
- `src/controllers/` : contrôleurs métier et système (`room.controller.js`, `student.controller.js`, `reservation.controller.js`, `availability.controller.js`, `system.controller.js`).
- `src/routes/` : routeurs Express (`room.routes.js`, `student.routes.js`, `reservation.routes.js`, `system.routes.js`).
- `src/utils/` : validation (`validation.js`), gestionnaire d'erreurs (`errorHandler.js`) et helpers applicatifs (`appInfo.js`, `status.js`).
- `test/unit/` et `test/integration/` : tests unitaires et d'intégration avec `test/helpers/mongoTestDb.js`.

La documentation du Lab 6 reste disponible dans `docs/LAB6.md` et `docs/PRESENTATION-LAB6.md`. Les exercices JavaScript du Lab 5 restent à la racine (`js-practice.js`, `main.js`).
