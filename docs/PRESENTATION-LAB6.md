# Présenter StudyRoom — Lab 6 en 10 minutes

## D’abord : lancer correctement l’API

Le message `EADDRINUSE` signifie que le port demandé est déjà utilisé. Ce n’est pas un échec des routes CRUD. Sur ce Mac, une application Java utilise le port 3000.

Dans le terminal où nodemon affiche « app crashed », faire **Ctrl+C**, puis :

```sh
PORT=3001 npm run dev
```

Le message attendu est `[StudyRoom] http://localhost:3001`. Les URL du navigateur et la variable `baseUrl` de Postman doivent utiliser ce même port.

## Démonstration prête à exécuter

Garder ce premier terminal ouvert. Dans un **second terminal**, à la racine du projet :

```sh
npm run demo:lab6
```

La démo crée ses propres objets et utilise leurs identifiants retournés par l’API. Elle montre :

1. Création, lecture et modification d’une salle.
2. Création, lecture et modification d’un étudiant.
3. Création et lecture d’une réservation à 9 h.
4. Refus d’une double réservation et des suppressions incohérentes (`409` attendu).
5. Déplacement de la réservation à 10 h ; 9 h redevient libre.
6. Annulation, vérification de l’absence (`404` attendu) et suppression des objets de démo.

Le message final doit être **DÉMO RÉUSSIE**. Les `409` et le `404` sont des résultats attendus et contrôlés, pas des pannes.

Pour un serveur lancé sur un autre port :

```sh
STUDYROOM_URL=http://localhost:3002 npm run demo:lab6
```

Les tests automatisés restent à exécuter avec `npm test -- --coverage`. La collection Postman Lab 6 complète la démonstration avec ses 36 requêtes et ses assertions.

## Plan de l’oral — 10 minutes

| Partie | Temps | À expliquer / montrer |
|---|---|---|
| 1. Contexte et objectif | 0 min 40 | StudyRoom sert à réserver une salle ; le Lab 6 complète les API du Lab 5. |
| 2. Organisation Jira | 0 min 50 | Epic DLNJP-12 et stories DLNJP-13 à DLNJP-17, avec leurs critères. |
| 3. Les trois entités | 0 min 50 | Salles, étudiants, réservations ; les liens se font par identifiants. |
| 4. Le CRUD ajouté | 1 min | GET liste / GET id / POST / PUT / DELETE : 15 routes au total. |
| 5. Un exemple de code | 1 min | Le PUT d’une salle : valider, chercher, modifier, répondre. |
| 6. Les règles métier | 1 min | Identifiant immuable ; pas de double réservation ; pas de référence orpheline. |
| 7. Démonstration réelle | 2 min | Exécuter `npm run demo:lab6`, commenter les réponses attendues. |
| 8. Tests et Postman | 0 min 55 | Montrer lint, tests, couverture et assertions Postman. |
| 9. Workflow DevOps | 1 min | Jira → branche → commits → PR #4 → CI verte → revue → fusion. |
| 10. Bilan | 0 min 45 | Ce qui fonctionne, données en mémoire, étape de fusion après validation. |

## Faut-il fusionner avant ou après la démo ?

Faire d’abord les tests et la démonstration **sur la branche du Lab 6**. Ensuite relire la PR et vérifier la CI du dernier commit. Si tout est validé, fusionner dans `main` avant de présenter la livraison finale, sauf consigne contraire du professeur.

Ordre conseillé :

1. `npm run lint`, `npm test -- --coverage`, collection Postman et démonstration.
2. Revue de la [PR #4](https://github.com/massieuxalexandre/StudyRoom/pull/4) et CI verte sur le dernier commit.
3. Fusion de la PR dans `main`.
4. Récupération de `main`, puis vérification rapide de la version fusionnée.

Après la fusion, arrêter le serveur de la branche avec Ctrl+C avant de lancer celui de `main` :

```sh
git switch main
git pull --ff-only
npm ci
PORT=3001 npm run dev
```

Dans un second terminal, `npm run demo:lab6` permet de vérifier la version fusionnée.

Ne pas annoncer une fusion qui n’a pas encore eu lieu : une PR ouverte avec CI verte signifie « prête pour revue ». Le rapport daté doit refléter l’état au moment de sa création.

## Liens utiles

- [Epic DLNJP-12](https://edu-team-p2ai6sy1.atlassian.net/browse/DLNJP-12)
- [PR #4](https://github.com/massieuxalexandre/StudyRoom/pull/4)
- [Guide du CRUD](LAB6.md)
