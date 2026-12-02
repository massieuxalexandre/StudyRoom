# StudyRoom

Application web MERN (**MongoDB Atlas**, **Express**, **React**, **Node.js**) de réservation de salles d'étude.

- **Mode `Student`** : connexion sans mot de passe avec vérification `@edu.devinci.fr`, consultation des salles et disponibilités (`09:00` à `16:00`), création de réservations solo ou de groupe avec code d'invitation généré automatiquement, et adhésion à un créneau via un code.
- **Mode `Admin`** : gestion CRUD complète des salles, des étudiants et des réservations.

## Structure du projet

- `backend/` : API REST Express + Mongoose (`MongoDB Atlas`), validation et suite de tests Vitest / Supertest (`mongodb-memory-server`).
- `frontend/` : interface React + Vite (en anglais), proxy `/api` vers `http://localhost:3000`.
- `postman/` : collections Postman pour tester l'API.
- `.github/workflows/ci.yml` : pipeline CI GitHub Actions (`backend` et `frontend`).

## Prérequis

- **Node.js** `>= 22.14`
- Une base **MongoDB** (MongoDB Atlas ou instance locale)

## Installation et lancement local

### 1. Configurer et démarrer le backend (Terminal 1)

```sh
cd backend
npm ci
cp .env.example .env
```

Renseigner `backend/.env` avec votre URI MongoDB et le port `3000` (ce fichier est ignoré par Git) :

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/studyroom?retryWrites=true&w=majority
PORT=3000
```

Lancer l'API :

```sh
npm start
```

Logs attendus : `Connected to MongoDB: studyroom` puis `API running at http://localhost:3000`.

### 2. Démarrer le frontend (Terminal 2)

```sh
cd frontend
npm ci
npm run dev
```

Ouvrir **`http://localhost:5173/`** dans le navigateur (les appels `/api/*` sont automatiquement redirigés vers le backend via `frontend/vite.config.js`).

## Tester l'application

- **Parcours Étudiant** : se connecter avec un nom et une adresse finissant par `@edu.devinci.fr`, consulter `Rooms` et `Availability`, créer une réservation dans `Reservations` (avec option `Reserve for a group` pour obtenir un code) ou cliquer sur `Join with a code` pour rejoindre un créneau avec un code existant.
- **Parcours Admin** : utiliser le sélecteur `View: Student | Admin` en haut à droite pour ajouter, modifier ou supprimer des salles (`Rooms`), des étudiants (`Students`) et des réservations (`Reservations`).

## Tests automatisés et qualité

Les tests backend utilisent `mongodb-memory-server` en mémoire et fonctionnent sans configuration MongoDB ni `.env`.

```sh
# Backend
cd backend
npm run lint
npm test -- --coverage
```

```sh
# Frontend
cd frontend
npm run lint
npm run build
```
