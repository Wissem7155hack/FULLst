# How to Run & Test This Project

## 1. Start MongoDB (Fixes `ECONNREFUSED 127.0.0.1:27017`)

Make sure **Docker Desktop** is open, then run:

```powershell
docker start ma-liste-mongo
```

If that says the container doesn't exist yet, create and start it with:

```powershell
docker run -d --name ma-liste-mongo -p 27017:27017 mongo:7
```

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

Open the URL shown in the terminal (for example `http://localhost:5173`).

---

## 4. Test with Postman

1. Open **Postman**.
2. Click **Import** and select `postman_collection.json` from the project root (`C:\Users\ASUS\Desktop\3rd year\Full\Projet\postman_collection.json`).
3. Make sure the backend is running on `http://localhost:5000`.
4. **Create / Login a user:**
   - Run `POST /api/auth/signup` (you can pass `"role": "user"`, `"moderator"`, or `"admin"`).
   - Or run `POST /api/auth/login` with your email and password.
   - Copy the `token` from the response.
5. **Test protected routes:**
   - In **Authorization** → **Bearer Token**, paste your `token` (or set it in the collection's `token` variable).
   - You can now test the items, lists, and admin/moderator endpoints.
