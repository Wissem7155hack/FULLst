# Tester l'API avec Postman — guide réel (exemples exécutés)

Ce document explique **comment tester l'API du projet (Team Task Manager)** avec
Postman, pas à pas, avec de **vrais exemples de requêtes et de réponses**
récupérés sur le serveur qui tourne (`http://localhost:5000`).

> Pré-requis : MongoDB + backend démarrés, et la collection
> `postman_collection.json` importée (voir `GUIDE_ABSOLU.md`).

---

## 1. Les 5 notions Postman à connaître

| Notion | À quoi ça sert (dans ce projet) |
|---|---|
| **Collection** | Un dossier qui regroupe les requêtes. Ici `Team Task Manager - API`. |
| **Request** | Une requête HTTP : méthode + URL + headers + body. |
| **Variables** | Des valeurs réutilisables : `{{baseUrl}}`, `{{tokenAdmin}}`, `{{taskId}}`. |
| **Tests** | Du code JS exécuté **après** la réponse pour vérifier le statut / le JSON. |
| **Collection Runner** | Lance toutes les requêtes d'un coup et affiche les tests réussis/échoués. |

Une requête protégée ressemble toujours à ça :

- **Method** : `GET`, `POST`, `PUT`, `DELETE`
- **URL** : `{{baseUrl}}/tasks`
- **Headers** : `Authorization: Bearer {{tokenAdmin}}` + `Content-Type: application/json`
- **Body** (POST/PUT seulement) : du JSON, mode `raw`

---

## 2. Importer et configurer

1. Postman → **Import** → `postman_collection.json`.
2. La collection contient déjà la variable :
   ```json
   { "baseUrl": "http://localhost:5000/api" }
   ```
3. Le jeton (`token`) est **sauvegardé automatiquement** par les requêtes de
   `Login` (grâce aux tests, voir §5). Tu n'as donc rien à copier à la main.

---

## 3. Exemple complet pas à pas (avec vraies réponses)

Ordre à suivre : **Login → Create → List → Update → Delete**, puis les cas
d'erreur.

### Étape 1 — Login admin (récupère le token)

**Request**
```
POST {{baseUrl}}/auth/login
Content-Type: application/json

{
  "email": "admin@test.com",
  "password": "secret123"
}
```

**Réponse réelle — `STATUS 200`**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMTg0ZTllMGZlMGNkNDg3NmIxZWFkYiIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc5Njc2MzcwOCwiZXhwIjoxNzk3MzY4NTA4fQ.LNfimDUyQcnpRhi0Gpuq8-r05JCwjwHoSzQowIwXshg",
  "user": {
    "id": "6b184e9e0fe0cd4876b1eadb",
    "nom": "Alice Admin",
    "email": "admin@test.com",
    "role": "admin"
  }
}
```

**Explication**
- `200` = succès.
- `token` = le JWT à envoyer en `Authorization: Bearer <token>` sur toutes les
  routes protégées. Il expire dans 7 jours.
- `role: "admin"` décide de ce que tu as le droit de faire (voir `ROLES.md`).

---

### Étape 2 — Créer une tâche

**Request**
```
POST {{baseUrl}}/tasks
Authorization: Bearer {{tokenAdmin}}
Content-Type: application/json

{
  "titre": "Rapport de stage",
  "description": "Version 1"
}
```

**Réponse réelle — `STATUS 201`**
```json
{
  "titre": "Rapport de stage",
  "description": "Version 1",
  "statut": "À faire",
  "owner": {
    "_id": "6b184e9e0fe0cd4876b1eadb",
    "nom": "Alice Admin",
    "email": "admin@test.com",
    "role": "admin"
  },
  "_id": "6b18703c5d54ffeca4061f4c",
  "createdAt": "2026-12-08T21:01:48.951Z",
  "updatedAt": "2026-12-08T21:01:48.951Z",
  "__v": 0
}
```

**Explication**
- `201` = ressource créée.
- On n'envoie **que** `titre` (+ description) ; `statut` prend sa valeur par
  défaut `"À faire"` et `owner` est **toujours** l'utilisateur connecté
  (jamais lu depuis le body, pour empêcher l'usurpation).
- `_id` est l'identifiant de la tâche : il servira pour `PUT` et `DELETE`.
  La collection le sauvegarde automatiquement dans `{{taskId}}`.

> ⚠️ Les valeurs de `statut` autorisées sont exactement
> `"À faire"`, `"En cours"`, `"Terminé"` (avec les accents).
> Une faute de frappe renvoie `400 … is not a valid enum value`.

---

### Étape 3 — Lister les tâches

**Request**
```
GET {{baseUrl}}/tasks
Authorization: Bearer {{tokenAdmin}}
```

**Réponse réelle — `STATUS 200`** (extrait)
```json
[
  {
    "_id": "6b18703c5d54ffeca4061f4c",
    "titre": "Rapport de stage",
    "description": "Version 1",
    "statut": "À faire",
    "owner": {
      "_id": "6b184e9e0fe0cd4876b1eadb",
      "nom": "Alice Admin",
      "email": "admin@test.com",
      "role": "admin"
    },
    "createdAt": "2026-12-08T21:01:48.951Z",
    "updatedAt": "2026-12-08T21:01:48.951Z",
    "__v": 0
  },
  {
    "_id": "6b184f28f4f639b45f42872f",
    "titre": "Rédiger le rapport",
    "statut": "En cours"
  }
]
```

**Explication**
- La réponse est un **tableau**.
- En `admin`/`moderator`, on voit **toutes** les tâches. En `user`, le backend
  filtre automatiquement sur `owner = moi` (même URL, résultat différent selon
  le token).

---

### Étape 4 — Modifier une tâche

**Request** (remplace `{{taskId}}` par l'`_id` de l'étape 2)
```
PUT {{baseUrl}}/tasks/{{taskId}}
Authorization: Bearer {{tokenAdmin}}
Content-Type: application/json

{
  "statut": "En cours"
}
```

**Réponse réelle — `STATUS 200`**
```json
{
  "_id": "6b18703c5d54ffeca4061f4c",
  "titre": "Rapport de stage",
  "description": "Version 1",
  "statut": "En cours",
  "owner": {
    "_id": "6b184e9e0fe0cd4876b1eadb",
    "nom": "Alice Admin",
    "email": "admin@test.com",
    "role": "admin"
  },
  "createdAt": "2026-12-08T21:01:48.951Z",
  "updatedAt": "2026-12-08T21:01:48.960Z",
  "__v": 0
}
```

**Explication**
- `200` + objet mis à jour.
- `updatedAt` a changé, `createdAt` non.
- Un `user` qui met à jour la tâche d'un autre obtient `404` (volontairement
  indiscernable d'un "introuvable", pour ne pas fuiter l'existence).

---

### Étape 5 — Supprimer une tâche

**Request**
```
DELETE {{baseUrl}}/tasks/{{taskId}}
Authorization: Bearer {{tokenAdmin}}
```

**Réponse réelle — `STATUS 200`**
```json
{
  "message": "Tâche supprimée avec succès"
}
```

---

## 4. Tester les cas d'erreur (le vrai intérêt)

Une bonne campagne de tests vérifie aussi que **les erreurs arrivent**.

| Cas | Request | Réponse réelle |
|---|---|---|
| Mauvais mot de passe | `POST /auth/login` avec `"password":"wrong"` | `401` → `{"message":"Identifiants invalides"}` |
| Sans token | `GET /tasks` sans header Authorization | `401` → `{"message":"Non autorisé, token manquant"}` |
| Token invalide | `GET /tasks` avec `Bearer dummy` | `401` → `{"message":"Non autorisé, token invalide"}` |
| ID mal formé | `PUT /tasks/123` | `400` → `{"message":"ID de tâche invalide"}` |
| Titre manquant | `POST /tasks` avec `{"description":"sans titre"}` | `400` → `{"message":"Le titre est requis"}` |
| User veut lister les users | `GET /users` avec le token `user` | `403` → `{"message":"Accès refusé : rôle administrateur requis"}` |
| Email déjà pris | `POST /auth/signup` 2× le même email | `409` → `{"message":"Un compte avec cet email existe déjà"}` |

Exemple réel du `403` :
```json
{
  "message": "Accès refusé : rôle administrateur requis"
}
```

Exemple réel du `400` (titre manquant) :
```json
{
  "message": "Le titre est requis"
}
```

---

## 5. Écrire des tests automatiques (onglet "Tests")

Postman exécute ce JavaScript après chaque réponse. Copie ceci dans l'onglet
**Tests** de la requête.

### 5.1 Vérifier le statut et un champ
```javascript
pm.test("Statut 200", function () {
  pm.response.to.have.status(200);
});

pm.test("La réponse contient un token", function () {
  const body = pm.response.json();
  pm.expect(body.token).to.be.a("string");
  pm.expect(body.user.role).to.eql("admin");
});
```

### 5.2 Sauvegarder le token pour les requêtes suivantes
C'est ce que fait la collection sur `Login` :
```javascript
const body = pm.response.json();
if (body.token) {
  pm.collectionVariables.set("tokenAdmin", body.token);
}
```
Ensuite, dans les autres requêtes, mets simplement
`Authorization: Bearer {{tokenAdmin}}`. Postman remplace la variable tout seul.

### 5.3 Sauvegarder un id créé (chaînage)
Sur `POST /tasks` :
```javascript
const body = pm.response.json();
if (body._id) {
  pm.collectionVariables.set("taskId", body._id);
}
```
Puis `PUT {{baseUrl}}/tasks/{{taskId}}` utilise cet id.

### 5.4 Vérifier une erreur attendue
Sur la requête `Login mauvais mot de passe` :
```javascript
pm.test("Doit renvoyer 401", function () {
  pm.response.to.have.status(401);
  pm.expect(pm.response.json().message).to.eql("Identifiants invalides");
});
```

### 5.5 Vérifier le temps de réponse
```javascript
pm.test("Répond en moins de 500 ms", function () {
  pm.expect(pm.response.responseTime).to.be.below(500);
});
```

---

## 6. Tout lancer d'un coup (Collection Runner)

1. Clic droit sur la collection → **Run collection**.
2. Garde l'ordre : les `Login` **avant** les requêtes `Tasks`/`Users`.
3. **Run**. Chaque test affiche ✔ (vert) ou ✘ (rouge), avec le statut et le
   temps. C'est ta "preuve" que l'API respecte les règles.

> Sans interface : `newman run postman_collection.json` (nécessite
> `npm i -g newman`). Même résultat, en ligne de commande.

---

## 7. Lire une requête Postman "à la main" (sans import)

Si tu préfères créer la requête toi-même :

1. **+ New → HTTP Request**
2. Méthode : `POST`
3. URL : `http://localhost:5000/api/auth/login`
4. Onglet **Headers** : `Content-Type` = `application/json`
5. Onglet **Body** → `raw` → format `JSON` :
   ```json
   { "email": "admin@test.com", "password": "secret123" }
   ```
6. **Send** → tu obtiens le `200` de l'étape 1.
7. Copie `token`, puis pour une autre requête :
   **Authorization → Bearer Token → colle le token**.

---

## 8. Erreurs Postman fréquentes

| Symptôme | Cause | Correctif |
|---|---|---|
| `Error: connect ECONNREFUSED 127.0.0.1:5000` | backend arrêté | `cd backend && npm run dev` |
| `Could not get response` | MongoDB arrêté | relancer `mongod` |
| `401 Non autorisé, token manquant` | pas de header Authorization | ajouter `Bearer {{tokenAdmin}}` |
| `401 Non autorisé, token invalide` | token collé avec espaces/guillemets | relancer `Login` (sauvegarde auto) |
| `403 Accès refusé` | token `user` sur `/api/users` | utiliser `tokenAdmin` |
| `400 … not a valid enum value` | `statut` mal orthographié | `"À faire"`, `"En cours"`, `"Terminé"` |
| `409 … existe déjà` | email déjà utilisé | changer d'email ou se connecter |
| Le body reste vide | oubli de `Content-Type: application/json` | l'ajouter dans Headers |

---

## 9. Récapitulatif des endpoints testés

| Méthode | Route | Auth | Succès | Erreurs vues |
|---|---|---|---|---|
| POST | `/api/auth/signup` | non | 201 | 400, 403, 409 |
| POST | `/api/auth/login` | non | 200 | 400, 401 |
| GET | `/api/tasks` | oui | 200 | 401 |
| POST | `/api/tasks` | oui | 201 | 400, 401 |
| PUT | `/api/tasks/:id` | oui | 200 | 400, 401, 404 |
| DELETE | `/api/tasks/:id` | oui | 200 | 400, 401, 404 |
| GET | `/api/users` | oui (admin) | 200 | 401, 403 |

Toutes les réponses ci-dessus ont été exécutées sur le backend local le
2026-12-08 (voir les `STATUS` indiqués).
