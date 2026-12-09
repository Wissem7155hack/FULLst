# GUIDE ABSOLU — Team Task Manager (TTM)

Guide de démarrage, de test Postman et de CRUD. Tout ce qui est entre ``` peut
être copié-collé dans `cmd` (ou PowerShell). Chemins basés sur ce PC.

---

## 0. Ce qu'il faut démarrer (dans cet ordre)

L'application = 3 processus. Si UN seul manque, le site affiche
`Erreur lors de la requête serveur`.

| Ordre | Composant | Port | Rôle |
|---|---|---|---|
| 1 | **MongoDB** (`mongod.exe`) | `27017` | la base de données |
| 2 | **Backend** Express (`npm run dev`) | `5000` | l'API `/api/...` |
| 3 | **Frontend** Vite (`npm run dev`) | `5173` | le site web |

> `Erreur lors de la requête serveur` = le backend (5000) ou MongoDB (27017)
> n'est pas lancé. Le frontend seul ne suffit pas.

---

## 1. Démarrage rapide (le plus simple)

Ouvre **3 fenêtres `cmd`** et lance une commande par fenêtre (laisser chaque
fenêtre ouverte) :

### Fenêtre 1 — MongoDB
```cmd
"C:\Users\ASUS\Downloads\mongodb-windows-x86_64-9.0.8\mongodb-win32-x86_64-windows-9.0.8\bin\mongod.exe" --dbpath "C:\Users\ASUS\Desktop\3rd year\Full\Projet\.data\mongo" --port 27017 --bind_ip 127.0.0.1
```
Attendu : la ligne `Waiting for connections ... "port": 27017`.

### Fenêtre 2 — Backend
```cmd
cd /d "C:\Users\ASUS\Desktop\3rd year\Full\Projet\backend"
npm install
npm run dev
```
Attendu :
```
MongoDB connecté : 127.0.0.1
API démarrée sur http://localhost:5000
```

### Fenêtre 3 — Frontend
```cmd
cd /d "C:\Users\ASUS\Desktop\3rd year\Full\Projet\frontend"
npm install
npm run dev
```
Attendu : `Local: http://localhost:5173/`.

Ouvre ensuite **http://localhost:5173** dans le navigateur.

---

## 2. Démarrage rapide en arrière-plan (launchers prêts)

Au lieu de 3 fenêtres, une seule commande lance tout en tâche de fond
(logs dans `.data\` : `mongod.log`, `backend.log`, `frontend.log`) :

```cmd
cd /d "C:\Users\ASUS\Desktop\3rd year\Full\Projet"
start "" /min cmd /c scripts\start-mongo.cmd
timeout /t 4 /nobreak
start "" /min cmd /c scripts\start-backend.cmd
start "" /min cmd /c scripts\start-frontend.cmd
```

Les scripts font :
- `scripts\start-mongo.cmd`   → lance `mongod.exe` avec `--logpath .data\mongod.log`
- `scripts\start-backend.cmd` → `cd backend` + `npm run dev > .data\backend.log`
- `scripts\start-frontend.cmd`→ `cd frontend` + `npm run dev > .data\frontend.log`

Voir les logs en direct :
```cmd
powershell -Command "Get-Content .data\backend.log -Wait"
powershell -Command "Get-Content .data\mongod.log -Wait"
```

---

## 3. Vérifier que tout tourne (à faire avant de tester)

```cmd
netstat -ano | findstr ":27017"
netstat -ano | findstr ":5000"
netstat -ano | findstr ":5173"
```
Chacun doit afficher `LISTENING`.

Test santé de l'API :
```cmd
curl -s http://localhost:5000/api/health
```
Attendu : `{"message":"API Team Task Manager opérationnelle"}`

Test login :
```cmd
curl -s -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@test.com\",\"password\":\"secret123\"}"
```
Attendu : un JSON avec `"token":"..."` et `"role":"admin"`.

---

## 4. Comptes de démo

| Email | Mot de passe | Rôle |
|---|---|---|
| `admin@test.com` | `secret123` | admin |
| `moderator.*@test.com` | `secret123` | moderator |
| `user.*@test.com` | `secret123` | user |

Les comptes `moderator.*` / `user.*` sont recréés à chaque `npm run smoke`
(le `*` est un timestamp). `admin@test.com` est le compte admin garanti.
On peut aussi créer un compte depuis la page `/inscription`.

Rôles (détail complet dans `ROLES.md`) :
- `user` : voit / modifie / supprime **uniquement ses propres tâches**.
- `moderator` : voit / modifie / supprime **toutes les tâches**.
- `admin` : comme moderator **+** peut lister les utilisateurs (`GET /api/users`).

---

## 5. Postman — mode d'emploi

> Guide détaillé avec de **vrais exemples requête/réponse** et l'écriture des
> tests automatiques : [`POSTMAN_TESTING.md`](./POSTMAN_TESTING.md).

1. Ouvrir **Postman** → **Import** → choisir
   `C:\Users\ASUS\Desktop\3rd year\Full\Projet\postman_collection.json`.
2. La collection s'appelle **Team Task Manager - API**.
3. Variable `baseUrl` déjà réglée sur `http://localhost:5000/api`.
4. Ordre conseillé :
   1. `Auth > Login admin` (ou `Signup admin` puis `Login admin`).
      Le token est **enregistré automatiquement** dans `{{tokenAdmin}}`.
   2. `Auth > Login user` → enregistre `{{tokenUser}}`.
   3. Les requêtes `Tasks` (create enregistre `{{taskId}}`).
   4. Les requêtes `Users` (403 en user, 200 en admin).
5. Chaque requête protégée envoie déjà l'en-tête
   `Authorization: Bearer {{tokenAdmin}}` (ou `{{tokenUser}}`).

> Si Postman demandait un token à la main : copier le `token` retourné par
> `Login` puis `Authorization → Bearer Token → coller`.

### Liste des requêtes de la collection

| Dossier | Requête | Attendu |
|---|---|---|
| Auth | Signup user / moderator / admin | 201 + token |
| Auth | Login admin / user | 200 + token (sauvegardé) |
| Auth | Login mauvais mot de passe | 401 |
| Tasks | GET /tasks (user) | 200, seulement ses tâches |
| Tasks | GET /tasks sans token | 401 |
| Tasks | POST /tasks | 201, propriétaire = user connecté |
| Tasks | POST /tasks sans titre | 400 |
| Tasks | PUT /tasks/{{taskId}} | 200 (change `statut`) |
| Tasks | PUT /tasks/123 (id invalide) | 400 |
| Tasks | DELETE /tasks/{{taskId}} | 200 |
| Tasks | GET /tasks (admin) | 200, toutes les tâches |
| Users | GET /users (user) | 403 |
| Users | GET /users (admin) | 200 |

---

## 6. CRUD complet

Body attendu par une tâche :
```json
{
  "titre": "Préparer la démo",
  "description": "Diapos + script",
  "statut": "À faire"
}
```
`statut` ∈ `"À faire"`, `"En cours"`, `"Terminé"`. Seul `titre` est obligatoire.

### 6.a Dans le site (interface)

1. Se connecter sur http://localhost:5173 (`admin@test.com` / `secret123`).
2. Page `/taches` :
   - **Create** : remplir le formulaire d'ajout → la tâche apparaît.
   - **Read** : la liste se charge automatiquement (`GET /api/tasks`).
   - **Update** : changer le statut / éditer une tâche.
   - **Delete** : bouton supprimer sur la tâche.
3. Page `/dashboard` (moderator + admin) : statistiques ; en `admin`, la table
   des utilisateurs apparaît.
4. Chaque action imprime une ligne dans le terminal backend, ex. :
   ```
   [20:10:01] POST /api/tasks -> 201 (3 ms)
   [20:10:05] GET /api/tasks -> 200 (14 ms)
   [20:10:09] DELETE /api/tasks/6b18... -> 200 (5 ms)
   ```

### 6.b En ligne de commande (PowerShell, le plus fiable)

Colle ce bloc entier dans **PowerShell**. Il fait login + CREATE + READ +
UPDATE + DELETE d'affilée :
```powershell
$base = "http://localhost:5000/api"

# 1) LOGIN
$r = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType "application/json" -Body '{"email":"admin@test.com","password":"secret123"}'
$token = $r.token
$h = @{ Authorization = "Bearer $token" }

# 2) CREATE
$created = Invoke-RestMethod -Method Post -Uri "$base/tasks" -Headers $h -ContentType "application/json" -Body '{"titre":"Test","description":"demo"}'
$id = $created._id

# 3) READ
Invoke-RestMethod -Method Get -Uri "$base/tasks" -Headers $h

# 4) UPDATE (statut sans accent pour éviter tout souci d'encodage)
Invoke-RestMethod -Method Put -Uri "$base/tasks/$id" -Headers $h -ContentType "application/json" -Body '{"statut":"En cours"}'

# 5) DELETE
Invoke-RestMethod -Method Delete -Uri "$base/tasks/$id" -Headers $h
```

> Le `statut` doit valoir exactement `À faire`, `En cours` ou `Terminé`.
> Si tu l'omets, la valeur par défaut `À faire` est utilisée.

Version `curl` (cmd), si tu préfères : récupère le token une fois avec
`curl -s -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@test.com\",\"password\":\"secret123\"}"`,
copie la valeur de `token`, puis :

```cmd
curl -s http://localhost:5000/api/tasks -H "Authorization: Bearer TON_TOKEN"
curl -s -X POST http://localhost:5000/api/tasks -H "Content-Type: application/json" -H "Authorization: Bearer TON_TOKEN" -d "{\"titre\":\"Test\"}"
```

Remplace `TON_TOKEN` par le vrai token et `<ID>` par l'`_id` d'une tâche.

### 6.c Test automatisé (recommandé)

Avec le backend lancé :
```cmd
cd /d "C:\Users\ASUS\Desktop\3rd year\Full\Projet\backend"
npm run smoke
```
Crée 1 compte par rôle et vérifie les règles + le CRUD.
Attendu : `Résultat : 13 réussi(s), 0 échec(s)`.

---

## 7. Voir la base de données

Pas besoin de Compass : un lecteur intégré est fourni.
```cmd
cd /d "C:\Users\ASUS\Desktop\3rd year\Full\Projet\backend"
npm run db:view
npm run db:view -- users
npm run db:view -- tasks
npm run db:view -- tasks 5
```

---

## 8. Endpoints de l'API (récapitulatif)

Toutes les routes protégées exigent `Authorization: Bearer <token>`.

| Méthode | Route | Auth | Rôle |
|---|---|---|---|
| GET | `/api/health` | non | — |
| POST | `/api/auth/signup` | non | — |
| POST | `/api/auth/login` | non | — |
| GET | `/api/tasks` | oui | filtré selon le rôle |
| POST | `/api/tasks` | oui | tout rôle (owner = soi) |
| PUT | `/api/tasks/:id` | oui | own / toutes / toutes |
| DELETE | `/api/tasks/:id` | oui | own / toutes / toutes |
| GET | `/api/users` | oui | **admin uniquement** |

---

## 9. Erreurs fréquentes

| Symptôme | Cause | Correctif |
|---|---|---|
| `Erreur lors de la requête serveur` dans le site | backend et/ou MongoDB arrêtés | relancer les fenêtres 1 et 2 (§1) |
| `curl: (7) Failed to connect` | backend arrêté | `npm run dev` dans `backend` |
| `Erreur de connexion MongoDB` | `mongod.exe` arrêté | relancer MongoDB (§1) |
| `EADDRINUSE : 5000` | un backend tourne déjà | fermer l'ancien ou `taskkill /PID <pid> /F` |
| `EADDRINUSE : 5173` | Vite tourne déjà | utiliser l'onglet déjà ouvert |
| `Identifiants invalides` (401) | compte inexistant ou mauvais mdp | lancer `npm run smoke`, utiliser `admin@test.com` |
| Port 27017 occupé | ancien `mongod` reste | `taskkill /IM mongod.exe /F` puis relancer |

---

## 10. Arrêter / réinitialiser

Arrêter tout :
```cmd
taskkill /IM node.exe /F
taskkill /IM mongod.exe /F
```

Réinitialiser la base (supprime utilisateurs + tâches) :
```cmd
taskkill /IM node.exe /F
taskkill /IM mongod.exe /F
rd /s /q "C:\Users\ASUS\Desktop\3rd year\Full\Projet\.data\mongo"
mkdir "C:\Users\ASUS\Desktop\3rd year\Full\Projet\.data\mongo"
```
Puis relancer MongoDB et le backend (§1), et refaire `npm run smoke` pour
recréer les comptes.
