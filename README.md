# StudyRoom — Labs 5 et 6

Une API Express pour réserver une salle d’étude. Le Lab 6 complète le **CRUD** : créer, lire, modifier et supprimer les salles, les étudiants et les réservations.

Les données sont de simples tableaux JavaScript dans `src/data.js`. Elles disparaissent au redémarrage. Le projet se lance avec Node.js, sans base de données ni Docker.

## Démarrer

Prérequis : Node.js >= 22.14.

```sh
npm ci
npm run dev
```

L’API écoute sur `http://localhost:3000`. Si ce port est déjà occupé :

```sh
PORT=3001 npm run dev
```

Pour une explication pas à pas, lire **[le guide du Lab 6](docs/LAB6.md)**.

Pour préparer l’oral de 10 minutes, lire **[le plan de présentation](docs/PRESENTATION-LAB6.md)**. Après avoir lancé le serveur sur le port 3001, exécuter `npm run demo:lab6` dans un second terminal. La démo vérifie ses réponses et nettoie uniquement les objets qu’elle a créés.

## Les trois entités

| Entité | Champs à envoyer pour POST et PUT |
|---|---|
| Salle (`rooms`) | `name` : texte de 1 à 120 caractères ; `capacity` : entier de 1 à 1000 |
| Étudiant (`students`) | `name` et `email` : textes de 1 à 120 caractères ; email valide |
| Réservation (`reservations`) | `roomId`, `studentId`, `date` au format `YYYY-MM-DD`, `timeSlot` |

Chaque objet reçoit un `id` numérique créé par le serveur. Cet identifiant ne change pas lors d’une modification et n’est pas réutilisé après une suppression, pendant la vie du serveur. Les champs supplémentaires du corps JSON sont ignorés.

Les noms sont nettoyés des espaces en début/fin et les emails sont normalisés en minuscules. Les identifiants de référence d’une réservation acceptent un entier positif ou sa représentation en texte.

## Les 15 routes CRUD

| Action | Salles | Étudiants | Réservations |
|---|---|---|---|
| Lister | `GET /api/rooms` | `GET /api/students` | `GET /api/reservations` |
| Lire un objet | `GET /api/rooms/:id` | `GET /api/students/:id` | `GET /api/reservations/:id` |
| Créer | `POST /api/rooms` | `POST /api/students` | `POST /api/reservations` |
| Modifier | `PUT /api/rooms/:id` | `PUT /api/students/:id` | `PUT /api/reservations/:id` |
| Supprimer | `DELETE /api/rooms/:id` | `DELETE /api/students/:id` | `DELETE /api/reservations/:id` |

`PUT` reçoit **tous les champs métier** de l’entité. Exemple pour modifier une salle :

```json
{ "name": "Salle A101", "capacity": 8 }
```

## Réserver une salle

Créer d’abord une salle et un étudiant, puis utiliser leurs identifiants retournés par l’API :

```json
{ "roomId": 1, "studentId": 1, "date": "2027-01-15", "timeSlot": "09:00" }
```

Les créneaux durent une heure et commencent à `09:00`, `10:00`, `11:00`, `14:00`, `15:00` ou `16:00`. Une salle ne peut avoir qu’une réservation pour une même date et un même créneau. Une réservation peut être modifiée pour conserver son propre créneau.

`GET /api/rooms/:roomId/availability?date=YYYY-MM-DD` calcule les disponibilités. Déplacer une réservation libère l’ancien créneau ; l’annuler libère son créneau.

Avant de supprimer une salle ou un étudiant, annuler les réservations qui le référencent. Sinon, l’API refuse la suppression avec `409`, pour garder des données cohérentes. Il n’y a pas de suppression en cascade.

## Réponses HTTP

| Code | Signification |
|---|---|
| `200` | Lecture ou modification réussie |
| `201` | Création réussie, objet retourné avec son `id` |
| `204` | Suppression réussie, sans corps de réponse |
| `400` | Identifiant invalide, champ manquant ou données invalides |
| `404` | Objet absent ou référence à une salle/un étudiant absent |
| `409` | Créneau déjà occupé ou suppression d’un objet encore référencé |
| `500` | Erreur interne, avec message générique |

Les erreurs ont la forme `{ "error": true, "message": "…" }`. Une validation refusée ne modifie pas les données. Les routes techniques des labs précédents sont conservées : `/`, `/health`, `/version`, `/info` et `/boom` (erreur 500 volontaire).

## Tests et CI

```sh
npm run lint
npm test -- --coverage
```

Les fichiers `test/rooms.test.js`, `test/students.test.js` et `test/reservations.test.js` vérifient le CRUD, les validations et les conflits. `test/studyroom.test.js` conserve les scénarios du Lab 5. Les tests n’appellent aucun service externe.

La CI existante exécute l’installation, le lint et tous les tests avec couverture. Elle impose au moins 80 % des lignes, instructions et fonctions, et 70 % des branches. Le rapport HTML local est `coverage/index.html`.

## Postman

Démarrer le serveur puis importer **`postman/StudyRoom-Lab6.postman_collection.json`** dans Postman. Exécuter la collection dans l’ordre : elle crée ses propres objets, vérifie le CRUD et les erreurs, puis supprime ses objets. Les identifiants et la date sont renseignés automatiquement.

La variable `baseUrl` vaut `http://localhost:3000`. L’adapter si le serveur utilise un autre port. Avec le CLI Postman installé :

```sh
postman collection run postman/StudyRoom-Lab6.postman_collection.json --no-report-events
```

La collection et les fichiers YAML du Lab 5 sont conservés dans `postman/`.

## Où lire le code ?

- `src/routes/auto/` : routes Express, une entité par fichier.
- `src/data.js` : les trois tableaux partagés en mémoire.
- `src/utils/validation.js` : validation des identifiants, dates et créneaux autorisés.
- `src/utils/errorHandler.js` : middleware d’erreurs JSON.
- `test/` : tests HTTP et tests unitaires.
- `docs/LAB6.md` : explications, démonstration et suivi Jira.

Les exercices JavaScript du Lab 5 restent à la racine : `node js-practice.js` et `node main.js`.
