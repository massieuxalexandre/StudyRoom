# StudyRoom - Stack MERN (Labs 5, 6, 7 et 8)

Application web complète de réservation de salles d'étude construite sur la pile **MERN** (**MongoDB Atlas**, **Express**, **React**, **Node.js**) :

- **Backend (`backend/`)** : API REST Express structurée en **MVC (Model - Controller - Routes)** avec persistance **MongoDB Atlas** via **Mongoose**, gestion des réservations individuelles et de groupe avec code partagé, inscription étudiante `@edu.devinci.fr` et suite de tests unitaires et d'intégration.
- **Frontend (`frontend/`)** : application **React + Vite** (`react-router-dom`, `prop-types`, hooks personnalisés) avec interface en anglais dans le style **De Vinci Learning** (bleu foncé `#1E3A8A`) et sélecteur de vue **Student / Admin**.

## Architecture du dépôt

- `backend/src/index.js` : point d'entrée backend, connexion MongoDB, synchronisation des index et démarrage Express.
- `backend/src/app.js` : configuration Express, montage des routeurs MVC, fallback `404` et middleware d'erreurs.
- `backend/src/db/mongo.js` : connexion Mongoose à MongoDB Atlas (`connectToDb`, `getDb`, `closeDb`).
- `backend/src/models/` : schémas et modèles Mongoose (`room.model.js`, `student.model.js`, `reservation.model.js`).
- `backend/src/controllers/` : contrôleurs métier et système (`room.controller.js`, `student.controller.js`, `reservation.controller.js`, `availability.controller.js`, `system.controller.js`).
- `backend/src/routes/` : routeurs Express (`room.routes.js`, `student.routes.js`, `reservation.routes.js`, `system.routes.js`).
- `backend/src/utils/` : validation (`validation.js`), gestionnaire d'erreurs (`errorHandler.js`) et helpers applicatifs (`appInfo.js`, `status.js`).
- `backend/test/unit/` et `backend/test/integration/` : tests unitaires et d'intégration avec `backend/test/helpers/mongoTestDb.js`.
- `frontend/vite.config.js` : configuration Vite et proxy `/api` vers `http://localhost:3000`.
- `frontend/src/context/RoleContext.jsx` : gestion du mode `Student` ou `Admin` et de l'étudiant connecté.
- `frontend/src/hooks/` : hooks personnalisés (`useRooms.js`, `useStudents.js`, `useReservations.js`, `useAvailability.js`, `useCrudResource.js`, `useValidatedForm.js`).
- `frontend/src/components/` : composants réutilisables avec validation `PropTypes` (`Header.jsx`, `Layout.jsx`, `StudentAccessPanel.jsx`, `RoomForm.jsx`, `RoomList.jsx`, `StudentForm.jsx`, `StudentList.jsx`, `ReservationForm.jsx`, `ReservationList.jsx`, `JoinReservationForm.jsx`, `GroupCodeBadge.jsx`, `ResourceList.jsx`, `PageHeader.jsx`, `AlertBanner.jsx`, `ConfirmDialog.jsx`, `EmptyState.jsx`).
- `frontend/src/pages/` : pages routées (`DashboardPage.jsx`, `RoomsPage.jsx`, `StudentsPage.jsx`, `ReservationsPage.jsx`, `AvailabilityPage.jsx`, `NotFoundPage.jsx`).
- `frontend/src/utils/` : client HTTP (`apiClient.js`) et validation des formulaires (`formValidation.js`).
- `.github/workflows/ci.yml` : pipeline CI GitHub Actions (`backend` et `frontend`).
- `postman/` : collections Postman et fichiers YAML des Labs 5, 6 et 7.

## Prérequis et configuration

- Node.js `>= 22.14`
- Un cluster **MongoDB Atlas** (ou une instance MongoDB accessible via `MONGO_URI`)
- `mongosh` installé localement pour inspecter la base de données (optionnel)

Configurer d'abord les variables d'environnement du backend depuis `backend/` :

```sh
cd backend
npm ci
cp .env.example .env
```

Renseigner `backend/.env` (ce fichier est ignoré par Git et ne doit jamais être commité) :

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/studyroom?retryWrites=true&w=majority
PORT=3000
```

Installer également les dépendances du frontend depuis `frontend/` :

```sh
cd frontend
npm ci
```

## Démarrage local (2 terminaux)

### Terminal 1 : Backend API (port `3000`)

```sh
cd backend
npm start
```

Ou en mode développement avec rechargement automatique :

```sh
cd backend
npm run dev
```

Logs attendus au démarrage :

```text
Connected to MongoDB: studyroom
API running at http://localhost:3000
```

### Terminal 2 : Frontend React (port `5173`)

```sh
cd frontend
npm run dev
```

Ouvrir ensuite `http://localhost:5173/` dans le navigateur. En développement, le proxy défini dans `frontend/vite.config.js` redirige automatiquement les appels `/api/*` vers `http://localhost:3000`.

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
db.students.find().pretty()
db.reservations.find().pretty()
```

## Modèle de données et règles métier

| Entité | Collection | Champs métier principaux |
|---|---|---|
| Salle (`Room`) | `rooms` | `name` : texte de 1 à 120 caractères ; `capacity` : entier de 1 à 1000 |
| Étudiant (`Student`) | `students` | `name` et `email` : textes de 1 à 120 caractères ; email valide normalisé en minuscules |
| Réservation (`Reservation`) | `reservations` | `roomId`, `studentId`, `date` (`YYYY-MM-DD`), `timeSlot`, `isGroup` (booléen, défaut `false`), `groupCode` (code généré automatiquement ou `null`) |

Chaque document reçoit un identifiant MongoDB `_id` (`ObjectId` de 24 caractères hexadécimaux), immuable lors d'une modification. Les trois schémas Mongoose activent `timestamps: true` (`createdAt`, `updatedAt`) :

- **`Room`** (`backend/src/models/room.model.js`) : nettoie `name` avant sauvegarde (`pre('save')`), expose les query helpers `byMinCapacity` et `byName`, et bloque la suppression (`pre('findOneAndDelete')` avec statut `409`) s'il reste une réservation liée.
- **`Student`** (`backend/src/models/student.model.js`) : nettoie `name`, normalise `email` en minuscules (`pre('save')`), expose `byEmail`, et bloque la suppression (`pre('findOneAndDelete')` avec statut `409`) s'il reste une réservation liée.
- **`Reservation`** (`backend/src/models/reservation.model.js`) : référence `Room` et `Student` via `ObjectId`, expose `forRoomAndDate` et `forStudent`, et applique les règles suivantes en `pre('save')` :
  - Vérifie l'existence de la salle et de l'étudiant (`404` sinon).
  - Maintient un index unique `{ roomId: 1, date: 1, timeSlot: 1, studentId: 1 }` empêchant un même étudiant de réserver deux fois le même créneau.
  - Maintient un index unique partiel `{ roomId: 1, date: 1, timeSlot: 1 }` (`partialFilterExpression: { isGroup: false }`) pour les réservations individuelles.
  - Pour une réservation de groupe (`isGroup: true`), génère automatiquement un `groupCode` unique (6 caractères alphanumériques) et autorise d'autres étudiants à rejoindre ce créneau avec le bon code tant que le nombre de participants reste inférieur ou égal à `room.capacity`.

## Endpoints de l'API Backend

### Routes métier

| Action | Salles | Étudiants | Réservations |
|---|---|---|---|
| Lister | `GET /api/rooms` | `GET /api/students` | `GET /api/reservations` |
| Lire un objet | `GET /api/rooms/:id` | `GET /api/students/:id` | `GET /api/reservations/:id` |
| Créer | `POST /api/rooms` | `POST /api/students` | `POST /api/reservations` |
| Modifier | `PUT /api/rooms/:id` | `PUT /api/students/:id` | `PUT /api/reservations/:id` |
| Supprimer | `DELETE /api/rooms/:id` | `DELETE /api/students/:id` | `DELETE /api/reservations/:id` |
| Disponibilités | `GET /api/rooms/:roomId/availability?date=YYYY-MM-DD` | | |
| Inscription / connexion `@edu.devinci.fr` | | `POST /api/students/register` | |
| Rejoindre un groupe par code | | | `POST /api/reservations/join` |

### Routes techniques

- `GET /` : état de l'API (`{ ok: true, message: 'StudyRoom API' }`)
- `GET /api` : alias de `GET /` pour vérification via le proxy Vite (`{ ok: true, message: 'StudyRoom API' }`)
- `GET /health` : vérification de santé (`200 OK`)
- `GET /version` : version du package (`backend/package.json`)
- `GET /info` : informations applicatives et runtime Node.js
- `GET /boom` : déclenche volontairement une erreur `500` pour tester le middleware d'erreur

### Exemples de payloads spécifiques

Connexion / inscription étudiante sans mot de passe (`POST /api/students/register`, domaine `@edu.devinci.fr` exigé) :

```json
{
  "name": "Alice Martin",
  "email": "alice.martin@edu.devinci.fr"
}
```

Création d'une réservation de groupe (`POST /api/reservations` avec `isGroup: true`, génère `groupCode`) :

```json
{
  "roomId": "674c1a2b3c4d5e6f7a8b9c01",
  "studentId": "674c1a2b3c4d5e6f7a8b9c02",
  "date": "2027-01-15",
  "timeSlot": "09:00",
  "isGroup": true
}
```

Adhésion à une réservation de groupe via code (`POST /api/reservations/join`, avec contrôle d'unicité par étudiant et de capacité maximale de la salle) :

```json
{
  "studentId": "674c1a2b3c4d5e6f7a8b9c03",
  "groupCode": "AB3K7P"
}
```

Les créneaux durent une heure et commencent à `09:00`, `10:00`, `11:00`, `14:00`, `15:00` ou `16:00`. `GET /api/rooms/:roomId/availability?date=YYYY-MM-DD` retourne chaque créneau avec son statut (`available`, et pour un créneau de groupe occupé : `isGroup: true` et `participantCount`).

## Réponses HTTP

| Code | Signification |
|---|---|
| `200` | Lecture, modification ou connexion étudiante existante réussie |
| `201` | Création réussie, document retourné avec son `_id` |
| `204` | Suppression réussie, sans corps de réponse |
| `400` | Identifiant `ObjectId` invalide, champ manquant ou données invalides |
| `404` | Document absent, référence absente ou `groupCode` introuvable |
| `409` | Créneau déjà occupé, capacité atteinte, étudiant déjà inscrit sur le créneau ou suppression d'un document encore référencé |
| `500` | Erreur interne, avec message générique |

Les erreurs ont la forme `{ "error": true, "message": "..." }`. Une requête refusée ne modifie pas la base de données.

## Fonctionnalités Frontend (`frontend/src/`)

L'interface React est intégralement en anglais et suit la direction artistique **De Vinci Learning** (surface blanche/gris clair, bordures nettes `1px`, accent bleu foncé `#1E3A8A`, bascule d'affichage Carte / Liste).

- **Sélecteur de rôle (`RoleContext.jsx`, `Header.jsx`)** : bascule `View: Student | Admin` persistée dans le navigateur.
- **Mode `Student`** :
  - Connexion / inscription sans mot de passe avec contrôle `@edu.devinci.fr` via `StudentAccessPanel.jsx` (`POST /api/students/register`).
  - Tableau de bord `Home` (`DashboardPage.jsx`) avec accès rapide aux fonctionnalités.
  - Catalogue des salles en lecture seule (`RoomsPage.jsx`) avec accès direct aux disponibilités.
  - Consultation des créneaux par salle et par date (`AvailabilityPage.jsx`), réservation rapide (individuelle ou groupe) et adhésion rapide à un groupe existant.
  - Gestion de ses propres réservations (`ReservationsPage.jsx`) avec création de réservation individuelle ou de groupe (`ReservationForm.jsx`, badge `GroupCodeBadge.jsx`) et adhésion par code (`JoinReservationForm.jsx`).
- **Mode `Admin`** :
  - CRUD complet sur les salles (`RoomsPage.jsx`), les étudiants (`StudentsPage.jsx`), les réservations (`ReservationsPage.jsx`) et consultation des disponibilités (`AvailabilityPage.jsx`).
- **Qualité React** : validation `PropTypes` sur l'ensemble des composants et séparation de la logique réseau/formulaire dans des hooks dédiés (`useRooms`, `useStudents`, `useReservations`, `useAvailability`, `useCrudResource`, `useValidatedForm`).

## Qualité, tests et CI

### Commandes Backend (depuis `backend/`)

```sh
cd backend
npm run lint
npm test -- --coverage
```

La suite backend comprend **13 fichiers de tests** et **69 tests** répartis en deux niveaux :

- **Tests unitaires (`backend/test/unit/`)** : `appInfo.test.js`, `errorHandler.test.js`, `status.test.js` et `validation.test.js` testent les fonctions pures et utilitaires en isolation, sans base de données ni appels HTTP.
- **Tests d'intégration (`backend/test/integration/`)** : `availabilityApi.test.js`, `boom.test.js`, `health.test.js`, `info.test.js`, `reservationsApi.test.js`, `roomsApi.test.js`, `studentsApi.test.js`, `systemAndDb.test.js` et `version.test.js` exécutent des requêtes HTTP via **Supertest** sur Express, les contrôleurs et les modèles **Mongoose** connectés à **mongodb-memory-server** (`backend/test/helpers/mongoTestDb.js`).

Seuils de couverture configurés dans `backend/vitest.config.js` :

- **80 %** minimum pour les lignes, les fonctions et les instructions (`statements`)
- **70 %** minimum pour les branches

Le rapport HTML local est généré dans `backend/coverage/index.html`.

### Commandes Frontend (depuis `frontend/`)

```sh
cd frontend
npm run lint
npm run build
```

- `npm run lint` exécute `oxlint`.
- `npm run build` génère le bundle de production via `vite build` dans `frontend/dist/`.

### Pipeline GitHub Actions (`.github/workflows/ci.yml`)

La CI s'exécute sur `push` (`main`, `lab_5`, `feature/**`) et `pull_request` avec deux jobs indépendants :

1. **`backend` (`Backend Lint & Tests`)** : `npm ci`, `npm run lint`, `npm test -- --coverage` dans `backend/`, puis upload de l'artefact `backend-coverage`.
2. **`frontend` (`Frontend Lint & Build`)** : `npm ci`, `npm run lint`, `npm run build` dans `frontend/`.

## Postman

Démarrer le serveur backend (`cd backend && npm start`) puis importer **`postman/StudyRoom-Lab7.postman_collection.json`** dans Postman. La variable `baseUrl` vaut `http://localhost:3000`. Avec le CLI Postman depuis la racine du dépôt :

```sh
postman collection run postman/StudyRoom-Lab7.postman_collection.json --no-report-events
```

Les collections et fichiers YAML des Labs 5 et 6 restent conservés dans `postman/` (`StudyRoom-Lab6.postman_collection.json`, `StudyRoom.postman_collection.json` et `postman/collections/`).

## Archives des Labs précédents

La documentation du Lab 6 reste disponible dans `docs/LAB6.md` et `docs/PRESENTATION-LAB6.md` (avec le script `scripts/demo-lab6.js`). Les exercices JavaScript du Lab 5 restent à la racine (`js-practice.js`, `main.js`, `hospitalData.js`).
