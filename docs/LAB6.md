# Lab 6 — Comprendre le CRUD de StudyRoom

## 1. Ce que demande le sujet

Le sujet `SED_Lab_6.pdf` demande de compléter les API du Lab 5 avec cinq opérations pour chaque entité, puis de les tester avec Vitest et Supertest. L’exemple de l’hôpital sert de modèle ; ici on utilise les **salles**, les **étudiants** et les **réservations** de StudyRoom.

CRUD veut dire :

| Lettre | Action | Requête |
|---|---|---|
| C — Create | Ajouter un objet | `POST` |
| R — Read | Lire la liste ou un objet | `GET` |
| U — Update | Modifier un objet | `PUT` |
| D — Delete | Supprimer un objet | `DELETE` |

Le Lab 5 savait déjà lister et créer les objets, et annuler une réservation. Le Lab 6 ajoute la lecture par identifiant, la modification de chaque entité et la suppression des salles et étudiants. Les données restent en mémoire : il n’y a pas de base de données à installer.

## 2. Le travail préparé dans Jira

Epic : **[DLNJP-12 — Lab 6, CRUD StudyRoom](https://edu-team-p2ai6sy1.atlassian.net/browse/DLNJP-12)**.

| Story | Travail | Fichier principal |
|---|---|---|
| [DLNJP-13](https://edu-team-p2ai6sy1.atlassian.net/browse/DLNJP-13) | CRUD des salles | `src/routes/auto/rooms.route.js` |
| [DLNJP-14](https://edu-team-p2ai6sy1.atlassian.net/browse/DLNJP-14) | CRUD des étudiants | `src/routes/auto/students.route.js` |
| [DLNJP-15](https://edu-team-p2ai6sy1.atlassian.net/browse/DLNJP-15) | CRUD et conflits des réservations | `src/routes/auto/reservations.route.js` |
| [DLNJP-16](https://edu-team-p2ai6sy1.atlassian.net/browse/DLNJP-16) | Tests et erreurs cohérentes | `test/rooms.test.js`, `test/students.test.js`, `test/reservations.test.js` |
| [DLNJP-17](https://edu-team-p2ai6sy1.atlassian.net/browse/DLNJP-17) | Documentation, Postman et livraison | `README.md`, ce guide et la collection Lab 6 |

Chaque story a ses critères d’acceptation. La branche `feature/DLNJP-12-lab6-crud` et les commits portent les clés Jira. La CI doit réussir sur la PR avant sa fusion.

## 3. Comprendre une route en quatre étapes

Ouvrir `src/routes/auto/rooms.route.js`. Le `PUT /api/rooms/:id` suit ce chemin :

1. `validateId` vérifie que `:id` est un entier positif.
2. `validateRoom` vérifie les champs `name` et `capacity`.
3. `find` cherche la salle dans le tableau. Si elle n’existe pas : `404`.
4. Le code change son nom et sa capacité, puis renvoie l’objet avec le même `id`.

`PUT` attend tous les champs métier. Envoyer seulement `capacity` est donc refusé avec `400`. Les champs inconnus sont ignorés : envoyer un autre `id` dans le JSON ne change pas l’identifiant.

Pour supprimer, le code cherche l’index de l’objet avec `findIndex`, puis utilise `splice` pour le retirer du tableau. Il renvoie `204`, sans JSON.

## 4. Les règles propres aux réservations

- Une réservation doit désigner une salle et un étudiant existants.
- La date doit exister dans le calendrier ; `2027-02-30` est refusé.
- Le créneau doit appartenir à la liste des six heures autorisées.
- Deux réservations ne peuvent pas occuper la même salle, à la même date et à la même heure : `409`.
- Pour modifier une réservation, le contrôle ignore cette réservation elle-même : garder son créneau est permis.
- Tous les contrôles sont faits avant de modifier les données. Un refus laisse l’ancienne réservation intacte.
- On annule les réservations avant de supprimer une salle ou un étudiant. Sinon : `409`.

Les disponibilités sont recalculées à partir du tableau des réservations. Il n’y a donc pas un second tableau de créneaux à maintenir à jour.

## 5. Démonstration courte

Dans un premier terminal :

```sh
npm ci
npm run dev
```

Dans un second terminal, ou dans Postman, essayer les requêtes suivantes. Sur un serveur qui vient de démarrer, les premiers identifiants valent `1`. Sinon, remplacer `1` par les identifiants retournés par les créations.

**Créer une salle** → `201` :

```sh
curl -i -X POST http://localhost:3000/api/rooms \
  -H 'Content-Type: application/json' \
  -d '{"name":"Salle A101","capacity":6}'
```

**Lire cette salle** → `200` :

```sh
curl -i http://localhost:3000/api/rooms/1
```

**Modifier sa capacité** → `200`, même `id` :

```sh
curl -i -X PUT http://localhost:3000/api/rooms/1 \
  -H 'Content-Type: application/json' \
  -d '{"name":"Salle A101","capacity":8}'
```

**Créer un étudiant**, puis **réserver** → `201` :

```sh
curl -i -X POST http://localhost:3000/api/students \
  -H 'Content-Type: application/json' \
  -d '{"name":"Alice","email":"alice@example.com"}'

curl -i -X POST http://localhost:3000/api/reservations \
  -H 'Content-Type: application/json' \
  -d '{"roomId":1,"studentId":1,"date":"2027-01-15","timeSlot":"09:00"}'
```

**Déplacer la réservation à 10 h** → `200` :

```sh
curl -i -X PUT http://localhost:3000/api/reservations/1 \
  -H 'Content-Type: application/json' \
  -d '{"roomId":1,"studentId":1,"date":"2027-01-15","timeSlot":"10:00"}'

curl -i 'http://localhost:3000/api/rooms/1/availability?date=2027-01-15'
```

Le créneau de 9 h est libre et celui de 10 h est occupé.

**Annuler, supprimer la salle et l’étudiant** → trois réponses `204` :

```sh
curl -i -X DELETE http://localhost:3000/api/reservations/1
curl -i -X DELETE http://localhost:3000/api/rooms/1
curl -i -X DELETE http://localhost:3000/api/students/1
```

Sur un autre port, remplacer `3000` dans les URL. Par exemple : `PORT=3001 npm run dev`.

## 6. Vérifier le travail

```sh
npm run lint
npm test -- --coverage
```

Les tests vérifient les opérations réussies, les champs manquants, les identifiants invalides, les objets absents, les conflits et les disponibilités après modification. Les scénarios du Lab 5 sont conservés. Le middleware d’erreurs global garde le même format JSON et masque les détails des erreurs internes.

Pour la démonstration complète, importer `postman/StudyRoom-Lab6.postman_collection.json` et cliquer sur **Run collection**. La collection utilise les identifiants retournés par les créations, contrôle les réponses, puis nettoie ses propres objets. Elle ne nécessite pas d’identifiants codés en dur.

Les six étapes de CI existantes restent adaptées au Lab 6 : checkout, configuration Node, `npm ci`, lint, tests avec couverture, dépôt du rapport de couverture. La PR permet de relire les changements avant de les fusionner.
