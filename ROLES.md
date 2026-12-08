# Roles & Permissions — Team Task Manager (TTM)

Evidence below is copied from the actual source. Paths are relative to the project root.

## 1. Role matrix

| Action (API / UI) | `user` | `moderator` | `admin` |
|---|---|---|---|
| Signup / Login (`/api/auth/*`) | yes | yes | yes (admin signup needs `ALLOW_ADMIN_SIGNUP=true`) |
| Create task (`POST /api/tasks`) | yes, becomes owner | yes, becomes owner | yes, becomes owner |
| List tasks (`GET /api/tasks`) | **own tasks only** | **all tasks** | **all tasks** |
| Update task (`PUT /api/tasks/:id`) | own only | any | any |
| Delete task (`DELETE /api/tasks/:id`) | own only | any | any |
| List users (`GET /api/users`) | 403 | 403 | **200, allowed** |
| `/taches` page | yes | yes | yes |
| `/dashboard` page (stats) | redirected to `/taches` | yes | yes |
| Users table on dashboard | no | no | **yes** |

Guest (no JWT): every `/api/tasks` and `/api/users` call returns **401**.

---

## 2. Evidence from the source code

### 2.1 Roles are defined in the User model
`backend/src/models/Users.js`
```js
role: {
  type: String,
  enum: ["user", "moderator", "admin"],
  default: "user",
},
```

### 2.2 Role is put inside the JWT at signup/login
`backend/src/controllers/authController.js`
```js
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};
```

### 2.3 `protect` requires a token, `adminOnly` requires role `admin`
`backend/src/middleware/auth.js`
```js
const decoded = jwt.verify(token, process.env.JWT_SECRET);
req.user = { id: decoded.id, role: decoded.role };
```
```js
export const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Accès refusé : rôle administrateur requis" });
  }
  next();
};
```

### 2.4 The core rule: `user` is filtered to their own tasks
`backend/src/controllers/task.controller.js`
```js
const getBaseFilter = (user) => {
  if (user.role === "moderator" || user.role === "admin") {
    return {};
  }
  return { owner: user.id };
};
```
This same filter is applied to read, update and delete, so a `user` cannot touch another user's task:
```js
const updatedTask = await Task.findOneAndUpdate({ _id: id, ...baseFilter }, ...);
// -> null for a task you don't own -> 404 "Tâche introuvable ou accès refusé"
```

### 2.5 The task owner is always the logged-in user
`backend/src/controllers/task.controller.js`
```js
const task = await Task.create({
  titre, description, statut,
  owner: req.user.id,   // never taken from the request body
});
```

### 2.6 Only `admin` can list users
`backend/src/routes/user.routes.js`
```js
router.get("/", protect, adminOnly, getUsers);
```

### 2.7 Admin signup can be disabled with an env flag
`backend/src/controllers/authController.js`
```js
if (requestedRole === "admin" && process.env.ALLOW_ADMIN_SIGNUP !== "true") {
  return res.status(403).json({ message: "La création de compte admin est désactivée" });
}
```
`backend/.env` currently has `ALLOW_ADMIN_SIGNUP=true`.

### 2.8 Frontend route guard: `/dashboard` is moderator + admin only
`frontend/src/App.jsx`
```jsx
<Route path="/dashboard" element={
  <ProtectedRoute allowedRoles={["moderator", "admin"]}>
    <DashboardPage />
  </ProtectedRoute>
} />
```
`frontend/src/components/ProtectedRoute.jsx`
```jsx
if (allowedRoles && !allowedRoles.includes(user.role)) {
  return <Navigate to="/taches" replace />;
}
```

### 2.9 Frontend only fetches the users list for admin
`frontend/src/pages/DashboardPage.jsx`
```jsx
if (user?.role === "admin") {
  const usersData = await apiRequest("/api/users");
  setUsers(usersData);
}
```
```jsx
{user?.role === "admin" && ( <section>... Utilisateurs ({users.length}) ...</section> )}
```

---

## 3. Proof it actually works (live run)

`cd backend && npm run smoke` runs `backend/scripts/smoke-test.mjs`, which creates one account per role and checks the rules above. Result of the last run:

```
OK    user : GET /api/tasks ne voit que SES tâches  (1 tâche(s))
OK    moderator : GET /api/tasks voit TOUTES les tâches  (2 tâche(s))
OK    user : PUT sur la tâche d'un autre -> 404
OK    user : PUT sur SA tâche -> 200
OK    sans token : GET /api/tasks -> 401
OK    user : GET /api/users -> 403
OK    moderator : GET /api/users -> 403
OK    admin : GET /api/users -> 200
OK    admin : DELETE la tâche d'un autre -> 200
Résultat : 13 réussi(s), 0 échec(s)
```

## 4. Demo accounts (already created in the local DB)

| Email | Password | Role |
|---|---|---|
| `admin@test.com` | `secret123` | admin |
| `moderator.*@test.com` | `secret123` | moderator |
| `user.*@test.com` | `secret123` | user |

(The `*` accounts are created with a timestamp on each `npm run smoke` run; log in with `admin@test.com` for a guaranteed admin account. You can also register new accounts from `/inscription` and pick the role.)
