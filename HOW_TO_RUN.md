# How to Run & Test This Project

> **Nouveau :** guide complet et copy-paste (démarrage, Postman, CRUD, dépannage)
> dans [`GUIDE_ABSOLU.md`](./GUIDE_ABSOLU.md).
> Exemples Postman réels (requêtes/réponses + tests) dans
> [`POSTMAN_TESTING.md`](./POSTMAN_TESTING.md).

> This machine has a local `mongod.exe` (no Docker, no Compass, no mongosh).
> Use the commands below. Role/permission details: see `ROLES.md`.

## 1. Start MongoDB

If Docker is available:

```powershell
docker start ma-liste-mongo
```

Otherwise use the local binary (this is what is running now):

```powershell
"C:\Users\ASUS\Downloads\mongodb-windows-x86_64-9.0.8\mongodb-win32-x86_64-windows-9.0.8\bin\mongod.exe" --dbpath "C:\Users\ASUS\Desktop\3rd year\Full\Projet\.data\mongo" --port 27017 --bind_ip 127.0.0.1
```

Leave that terminal open. Expected line: `Waiting for connections ... port: 27017`.

**Or use the ready-made launchers (detached, logs to files):**

```powershell
cd "C:\Users\ASUS\Desktop\3rd year\Full\Projet"
start "" /min cmd /c scripts\start-mongo.cmd
start "" /min cmd /c scripts\start-backend.cmd
start "" /min cmd /c scripts\start-frontend.cmd
```

Logs: `.data\mongod.log`, `.data\backend.log`, `.data\frontend.log`
(read them with `type .data\backend.log`).

Note: windows opened this way can close with the parent terminal. For logs you can watch
live, prefer the two-terminal setup in sections 2 and 3 below.

---

## 2. Start the Backend

In a terminal:

```powershell
cd "C:\Users\ASUS\Desktop\3rd year\Full\Projet\backend"
npm install
npm run dev
```

You should see:
- `MongoDB connecté : 127.0.0.1`
- `API démarrée sur http://localhost:5000`

---

## 3. Start the Frontend

In a **second** terminal:

```powershell
cd "C:\Users\ASUS\Desktop\3rd year\Full\Projet\frontend"
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` to the backend, so the frontend
calls relative URLs (see `frontend/vite.config.js`).

---

## 4. Does CRUD show up in the cmd window?

**Yes.** `backend/src/app.js` now logs every request, so when you add / edit / delete a
task in the website, the backend terminal prints a line such as:

```
[19:40:40] POST /api/tasks -> 201 (3 ms)
[19:40:40] GET /api/tasks -> 200 (14 ms)
[19:41:02] DELETE /api/tasks/6b184f... -> 200 (5 ms)
```

If you started the backend with `scripts\start-backend.cmd`, that output goes to
`.data\backend.log` instead of a visible window. To watch it live in cmd:

```powershell
cd "C:\Users\ASUS\Desktop\3rd year\Full\Projet"
powershell -Command "Get-Content .data\backend.log -Wait"
```

---

## 5. How to see the database

There is no `mongosh` and no Compass on this machine, so use the built-in viewer:

```powershell
cd "C:\Users\ASUS\Desktop\3rd year\Full\Projet\backend"

npm run db:view              # collections + document counts
npm run db:view -- users     # users (password hash hidden)
npm run db:view -- tasks     # tasks
npm run db:view -- tasks 5   # only 5 tasks
```

It connects with `MONGO_URI` from `backend/.env` (`mongodb://127.0.0.1:27017/ttm_db`)
and prints JSON. You can also install MongoDB Compass and open that same URI.

Current content: `users` = 4, `tasks` = 3 (demo data).

---

## 6. How to test the APIs

### Automated (recommended)

With the backend running:

```powershell
cd backend
npm run smoke
```

This creates a `user`, a `moderator` and an `admin`, then checks the role rules and the
full CRUD. Last run: **13 passed, 0 failed**.

### Manual with Postman

1. Open **Postman** -> **Import** -> `postman_collection.json` from the project root.
2. Backend must be running on `http://localhost:5000`.
3. `POST /api/auth/signup` with `"role": "user" | "moderator" | "admin"`, or
   `POST /api/auth/login`.
4. Copy the returned `token`.
5. In **Authorization -> Bearer Token**, paste it, then call the items / lists /
   admin routes.

### Manual with curl (cmd)

```cmd
curl -s http://localhost:5000/api/health

curl -s -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@test.com\",\"password\":\"secret123\"}"

curl -s http://localhost:5000/api/tasks -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Quick test accounts

| Email | Password | Role |
|---|---|---|
| `admin@test.com` | `secret123` | admin |
| `moderator.*@test.com` | `secret123` | moderator |
| `user.*@test.com` | `secret123` | user |

---

## 7. Reset the database

Stop the backend, delete the data folder, restart MongoDB:

```powershell
Remove-Item -Recurse -Force "C:\Users\ASUS\Desktop\3rd year\Full\Projet\.data\mongo\*"
```


Database

"C:\Users\ASUS\Downloads\mongodb-windows-x86_64-9.0.8\mongodb-win32-x86_64-windows-9.0.8\bin\mongod.exe" --dbpath "C:\Users\ASUS\Desktop\3rd year\Full\Projet\.data\mongo" --port 27017 --bind_ip 127.0.0.1


backend ;npm run smoke
 front