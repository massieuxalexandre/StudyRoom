# StudyRoom — Réservation de salles d'étude

Backend du projet StudyRoom, construit à partir du socle DevOps du lab 4 et des BRD/SRS/SDD du groupe. Node.js + Express + MySQL, tests Vitest/Supertest, collection Postman et GitHub Actions.

## Démarrer sous PowerShell

Prérequis : Node.js >= 22.14 et Docker Desktop démarré (conteneurs Linux).

```powershell
npm ci
Copy-Item .env.example .env
docker compose up -d --wait
npm run db:init
npm run db:seed
npm run dev
```

Si `.env` existe déjà, conserver sa configuration. Sans `.env`, les valeurs locales par défaut fonctionnent avec le Compose fourni. L'API écoute sur http://localhost:3000 ; MySQL est accessible uniquement sur l'interface locale, port 3307. Les données persistent dans le volume Docker `studyroom_mysql`. `docker compose stop` arrête la base en conservant les données.

Si PowerShell bloque `npm.ps1`, utiliser `npm.cmd` à la place de `npm`.

Pour une base MySQL existante, créer une base `studyroom` et configurer les variables `DB_*` de `.env`. `db:init` crée les tables, sans effacer de données. `db:seed` ajoute des données de démonstration sans réinitialiser les comptes existants.

## Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | admin@studyroom.local | AdminDemo123! |
| Étudiante Alice | alice@studyroom.local | StudentDemo123! |
| Étudiant Bob | bob@studyroom.local | StudentDemo123! |

Ces comptes et les identifiants MySQL du Compose sont réservés au développement local. Le seed crée une école, un bâtiment, deux salles et trois créneaux par salle pour le lendemain, en UTC. Relancer `npm run db:seed` pour ajouter les créneaux du lendemain si nécessaire.

## API

Toutes les routes métier, sauf la connexion, demandent `Authorization: Bearer <token>`. Le token est retourné à la connexion ; sa durée de validité par défaut est de 24 heures. La déconnexion le révoque immédiatement.

| Méthode | Route | Accès et comportement |
|---|---|---|
| POST | `/api/auth/login` | `{ "email": "…", "password": "…" }` ; retourne token, expiration et utilisateur |
| POST | `/api/auth/logout` | Déconnexion de la session courante |
| GET | `/api/schools` | Liste des écoles |
| GET | `/api/schools/:schoolId/buildings` | Bâtiments d'une école |
| GET | `/api/rooms?buildingId=1` | Liste des salles ; filtre bâtiment facultatif |
| GET | `/api/rooms/:roomId` | Détail d'une salle |
| POST | `/api/rooms` | Administrateur : créer une salle |
| PUT | `/api/rooms/:roomId` | Administrateur : remplacer les informations d'une salle |
| DELETE | `/api/rooms/:roomId` | Administrateur : supprimer une salle sans historique de réservation |
| GET | `/api/rooms/:roomId/availability?date=YYYY-MM-DD` | Créneaux et disponibilité effective ; filtre date facultatif |
| PUT | `/api/rooms/:roomId/availability` | Administrateur : ajouter ou modifier des créneaux |
| POST | `/api/reservations` | Étudiant : `{ "timeSlotId": 1 }` |
| GET | `/api/reservations` | Étudiant : ses réservations ; administrateur : toutes les réservations |
| DELETE | `/api/reservations/:reservationId` | Étudiant : annuler sa propre réservation |

Les routes techniques du lab 4 sont conservées : `/`, `/health`, `/version`, `/info`, `/boom`. `/health` vérifie que le serveur HTTP répond ; `/boom` produit volontairement une erreur 500.

Créer ou modifier une salle :

```json
{ "name": "Salle A201", "capacity": 8, "floor": 2, "buildingId": 1 }
```

Ajouter un créneau :

```json
{
  "timeSlots": [
    { "date": "2027-01-15", "startTime": "14:00", "endTime": "15:00", "available": true }
  ]
}
```

Pour modifier un créneau, fournir aussi son `timeSlotId`. Le PUT applique les créneaux fournis en un seul lot transactionnel ; il conserve les autres créneaux. Les heures de saisie utilisent `HH:mm`, les réponses MySQL `HH:mm:ss`. Les dates/heures sont interprétées en UTC. Les créneaux ne doivent pas se chevaucher dans une même salle.

Réponses : `200` pour consultation/modification, `201` pour création, `204` pour suppression/déconnexion, `400` pour entrée invalide, `401` pour session absente ou invalide, `403` pour accès interdit, `404` pour ressource absente, `409` pour conflit. Les erreurs utilisent `{ "error": true, "message": "…" }` ; les détails internes des erreurs 500 restent masqués.

## Règles métier et choix d'implémentation

- Les utilisateurs sont stockés dans une table `users`, avec le rôle `student` ou `admin`, correspondant aux deux types d'utilisateurs du SDD. Les mots de passe sont hachés avec scrypt et un sel aléatoire. Seul le hachage SHA-256 des tokens de session est conservé en base.
- L'identité de l'étudiant vient de sa session ; envoyer un autre `studentId` ne permet pas de réserver en son nom.
- Une réservation active rend son créneau indisponible. L'annulation conserve la réservation avec le statut `cancelled`, libère le créneau et peut être répétée sans effet supplémentaire.
- Les réservations, annulations et changements de disponibilités sont transactionnels. Un verrou sur la salle sérialise les changements ; une contrainte unique MySQL interdit plusieurs réservations actives pour un créneau.
- Un créneau réservé ne peut pas être modifié. Après annulation, sa disponibilité peut changer, mais ses dates/heures restent conservées pour préserver l'historique. Une salle ayant un historique de réservation ne peut pas être supprimée (`409`). Les créneaux passés ne peuvent pas être réservés.
- Les administrateurs consultent les réservations, mais leur annulation reste réservée à l'étudiant propriétaire, conformément aux droits décrits dans le SDD.

## Tests et CI

```powershell
docker compose up -d --wait
npm run lint
npm test -- --coverage
```

Les tests métier utilisent une vraie base MySQL séparée, `studyroom_test`, créée automatiquement au premier démarrage du Compose. Ils effacent uniquement leurs données de test. Ils ne doivent pas être lancés simultanément contre cette même base. Avec un MySQL externe, créer cette base et donner les droits à l'utilisateur configuré ; `TEST_DB_NAME` permet de choisir une autre base dont le nom se termine par `_test`.

La suite couvre les droits, les entrées invalides, le parcours réservation/annulation et deux réservations concurrentes. Seuils de couverture : lignes/fonctions/instructions >= 80 %, branches >= 70 %. Le point d'entrée HTTP `src/index.js` est exclu de la couverture, car les tests importent l'application sans ouvrir son port.

Le workflow `.github/workflows/ci.yml` démarre MySQL, installe les dépendances, vérifie ESLint, exécute les tests avec couverture et publie le rapport. Le rapport local se trouve dans `coverage/index.html`.

## Postman

Importer `postman/StudyRoom.postman_collection.json` (format 2.1). Après initialisation et seed de la base, lancer le serveur puis exécuter toute la collection dans l'ordre. Les tokens, identifiants et la date du lendemain sont gérés automatiquement. Le scénario teste aussi les refus d'accès, la double réservation, l'annulation et la révocation des sessions. Il conserve une salle avec une réservation annulée pour démontrer la protection de l'historique.

`postman/generate-collection.py` permet de régénérer la collection avec Python, sans dépendances supplémentaires.

Pour vérifier la collection en ligne de commande : `npm run test:postman`. Cette commande utilise `studyroom_test`, un port HTTP temporaire et Newman 6.2.2 téléchargé via npm au premier lancement. L'exécuter après la suite Vitest, sans autre test simultané sur cette même base.

## Organisation du code

```text
src/
  app.js                Application Express et chargement ES modules des routes
  index.js              Démarrage HTTP et fermeture des connexions
  config.js             Configuration par variables d'environnement
  db/                   Pool MySQL et gestion des transactions
  middleware/           Authentification et contrôle du rôle administrateur
  routes/auto/          Routes techniques et métier
  services/             Règles métier, mots de passe et tokens
  utils/                Validation et gestion des erreurs
scripts/                Initialisation du schéma et données de démonstration
database/               Schéma SQL et préparation Docker
postman/                Collection exécutable
test/                   Tests HTTP et tests unitaires
```

Les exercices des pages 3 à 6 restent exécutables avec `node js-practice.js` et `node main.js`.

Pour le travail Jira/GitHub : branche `feature/<ISSUE-KEY>-<description>`, commit `feat(<ISSUE-KEY>): <description>`, PR liée à la tâche Jira et fusion après réussite de la CI. Le frontend React prévu par le SDD pourra consommer cette API.
