# StudyRoom

MERN web application (**MongoDB Atlas**, **Express**, **React**, **Node.js**) for booking study rooms.

- **Student view**: passwordless sign-in with `@edu.devinci.fr` email validation, browsing rooms and slot availability (`09:00` to `16:00`), creating solo or group bookings with an auto-generated invite code, and joining an existing group slot using a code.
- **Admin view**: full CRUD management for rooms, students, and reservations.

## Project Structure

- `backend/`: Express + Mongoose REST API (`MongoDB Atlas`), validation, and Vitest / Supertest test suite (`mongodb-memory-server`).
- `frontend/`: React + Vite web app with `/api` proxy to `http://localhost:3000`.
- `postman/`: Postman collections for API testing.
- `.github/workflows/ci.yml`: GitHub Actions CI pipeline (`backend` and `frontend`).

## Prerequisites

- **Node.js** `>= 22.14`
- A **MongoDB** database (MongoDB Atlas or a local instance)

## Setup and Local Run

### 1. Configure and start the backend (Terminal 1)

```sh
cd backend
npm ci
cp .env.example .env
```

Fill in `backend/.env` with your MongoDB URI and port `3000` (ignored by Git):

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/studyroom?retryWrites=true&w=majority
PORT=3000
```

Start the API:

```sh
npm start
```

Expected output: `Connected to MongoDB: studyroom` then `API running at http://localhost:3000`.

### 2. Start the frontend (Terminal 2)

```sh
cd frontend
npm ci
npm run dev
```

Open **`http://localhost:5173/`** in your browser (`/api/*` requests are proxied to the backend via `frontend/vite.config.js`).

## How to Test the App

- **Student flow**: sign in with a full name and an `@edu.devinci.fr` email, browse `Rooms` and `Availability`, create a booking in `Reservations` (enable `Reserve for a group` to generate an invite code), or click `Join with a code` to join an existing group slot.
- **Admin flow**: use the top-right `View: Student | Admin` switch to create, edit, or delete rooms (`Rooms`), students (`Students`), and reservations (`Reservations`).

## Automated Tests and Linting

Backend tests run in memory with `mongodb-memory-server` and work without MongoDB credentials or a `.env` file.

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
