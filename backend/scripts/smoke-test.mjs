// Test automatique des rôles et du CRUD via l'API (le serveur doit tourner).
//   npm run smoke
//
// Il crée 3 comptes de test (user / moderator / admin), puis vérifie :
//  - user  : ne voit QUE ses tâches, ne peut pas toucher celles des autres
//  - moderator : voit toutes les tâches, pas la liste des utilisateurs
//  - admin : voit toutes les tâches ET la liste des utilisateurs
const BASE = process.env.API_URL || "http://localhost:5000";

let passed = 0;
let failed = 0;

const check = (label, ok, extra = "") => {
  console.log(`${ok ? "OK  " : "FAIL"}  ${label}${extra ? `  (${extra})` : ""}`);
  ok ? passed++ : failed++;
};

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function signup(nom, role) {
  const email = `${role}.${Date.now()}@test.com`;
  const { status, data } = await call("POST", "/api/auth/signup", {
    body: { nom, email, password: "secret123", role },
  });
  if (status !== 201) throw new Error(`signup ${role} -> ${status}`);
  return data.token;
}

const main = async () => {
  const health = await call("GET", "/api/health");
  check("GET /api/health -> 200", health.status === 200);

  const userToken = await signup("Utilisateur Test", "user");
  const modToken = await signup("Moderateur Test", "moderator");
  const adminToken = await signup("Admin Test", "admin");
  console.log("3 comptes de test créés (user, moderator, admin)\n");

  const userTask = await call("POST", "/api/tasks", {
    token: userToken,
    body: { titre: "Tache du user", description: "privée", statut: "À faire" },
  });
  check("user : POST /api/tasks -> 201", userTask.status === 201);

  const modTask = await call("POST", "/api/tasks", {
    token: modToken,
    body: { titre: "Tache du moderator", statut: "En cours" },
  });
  check("moderator : POST /api/tasks -> 201", modTask.status === 201);

  const userList = await call("GET", "/api/tasks", { token: userToken });
  check(
    "user : GET /api/tasks ne voit que SES tâches",
    userList.status === 200 && userList.data.length === 1,
    `${userList.data.length} tâche(s)`
  );

  const modList = await call("GET", "/api/tasks", { token: modToken });
  check(
    "moderator : GET /api/tasks voit TOUTES les tâches",
    modList.status === 200 && modList.data.length >= 2,
    `${modList.data.length} tâche(s)`
  );

  const steal = await call("PUT", `/api/tasks/${modTask.data._id}`, {
    token: userToken,
    body: { titre: "vol" },
  });
  check("user : PUT sur la tâche d'un autre -> 404", steal.status === 404);

  const own = await call("PUT", `/api/tasks/${userTask.data._id}`, {
    token: userToken,
    body: { titre: "Tache du user modifiée", statut: "Terminé" },
  });
  check("user : PUT sur SA tâche -> 200", own.status === 200);

  const del = await call("DELETE", `/api/tasks/${userTask.data._id}`, {
    token: userToken,
  });
  check("user : DELETE sa tâche -> 200", del.status === 200);

  const noToken = await call("GET", "/api/tasks");
  check("sans token : GET /api/tasks -> 401", noToken.status === 401);

  const usersUser = await call("GET", "/api/users", { token: userToken });
  check("user : GET /api/users -> 403", usersUser.status === 403);

  const usersMod = await call("GET", "/api/users", { token: modToken });
  check("moderator : GET /api/users -> 403", usersMod.status === 403);

  const usersAdmin = await call("GET", "/api/users", { token: adminToken });
  check("admin : GET /api/users -> 200", usersAdmin.status === 200);

  const delAdmin = await call("DELETE", `/api/tasks/${modTask.data._id}`, {
    token: adminToken,
  });
  check("admin : DELETE la tâche d'un autre -> 200", delAdmin.status === 200);

  console.log(`\nRésultat : ${passed} réussi(s), ${failed} échec(s)`);
  process.exit(failed ? 1 : 0);
};

main().catch((err) => {
  console.error("Erreur :", err.message);
  process.exit(1);
});
