import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api.js";
import AnimatedBackground from "../components/AnimatedBackground.jsx";
import Button from "../components/Button.jsx";

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const tasksData = await apiRequest("/api/tasks");
        setTasks(tasksData);

        if (user?.role === "admin") {
          const usersData = await apiRequest("/api/users");
          setUsers(usersData);
        }
      } catch (err) {
        setError(err.message);
      }
    };

    loadDashboard();
  }, [user?.role]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Statistiques dérivées calculées pendant le rendu
  const totalTasks = tasks.length;
  const aFaireCount = tasks.filter((t) => t.statut === "À faire").length;
  const enCoursCount = tasks.filter((t) => t.statut === "En cours").length;
  const termineCount = tasks.filter((t) => t.statut === "Terminé").length;

  return (
    <div className="relative min-h-screen px-4 py-8">
      <AnimatedBackground />

      <div className="mx-auto max-w-5xl space-y-6">
        <header className="glass-card flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <h1 className="text-xl font-semibold text-[#1d1d1f]">
              Dashboard {user?.role === "admin" ? "Administrateur" : "Modérateur"}
            </h1>
            <p className="text-sm text-[#6e6e73]">
              Vue globale des tâches de l'équipe
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/taches">
              <Button variant="secondary">Gérer les tâches</Button>
            </Link>
            <Button variant="danger" onClick={handleLogout}>
              Déconnexion
            </Button>
          </div>
        </header>

        {error && (
          <div className="rounded-xl border border-[#d70015]/15 bg-[#fff1f0] px-4 py-3 text-sm text-[#d70015]">
            {error}
          </div>
        )}

        {/* Cartes de statistiques */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="glass-card p-5">
            <p className="text-sm text-[#6e6e73]">Total des tâches</p>
            <p className="mt-2 text-[32px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              {totalTasks}
            </p>
          </div>
          <div className="glass-card p-5">
            <p className="text-sm text-[#6e6e73]">À faire</p>
            <p className="mt-2 text-[32px] font-semibold tracking-[-0.02em] text-[#0071e3]">
              {aFaireCount}
            </p>
          </div>
          <div className="glass-card p-5">
            <p className="text-sm text-[#6e6e73]">En cours</p>
            <p className="mt-2 text-[32px] font-semibold tracking-[-0.02em] text-[#d97706]">
              {enCoursCount}
            </p>
          </div>
          <div className="glass-card p-5">
            <p className="text-sm text-[#6e6e73]">Terminé</p>
            <p className="mt-2 text-[32px] font-semibold tracking-[-0.02em] text-[#248a3d]">
              {termineCount}
            </p>
          </div>
        </div>

        {/* Liste des utilisateurs (Admin uniquement) */}
        {user?.role === "admin" && (
          <section className="glass-card p-6">
            <h2 className="mb-4 text-lg font-medium text-[#1d1d1f]">
              Utilisateurs ({users.length})
            </h2>
            <div className="space-y-2">
              {users.map((u) => (
                <div
                  key={u._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/5 bg-[#f5f5f7] px-4 py-3 text-sm"
                >
                  <div>
                    <span className="font-medium text-[#1d1d1f]">{u.nom}</span>
                    <span className="ml-3 text-[#6e6e73]">{u.email}</span>
                  </div>
                  <span className="rounded-full bg-[#0071e3]/10 px-2.5 py-0.5 text-xs font-medium text-[#0071e3]">
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
