import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api.js";
import AnimatedBackground from "../components/AnimatedBackground.jsx";
import Input from "../components/Input.jsx";
import Button from "../components/Button.jsx";

const STATUTS = ["À faire", "En cours", "Terminé"];

export default function TasksPage() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const [tasks, setTasks] = useState([]);
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [statut, setStatut] = useState("À faire");
  const [editId, setEditId] = useState(null);
  const [filtreStatut, setFiltreStatut] = useState("Tous");
  const [error, setError] = useState("");

  const fetchTasks = async () => {
    try {
      const data = await apiRequest("/api/tasks");
      setTasks(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editId) {
        await apiRequest(`/api/tasks/${editId}`, {
          method: "PUT",
          body: JSON.stringify({ titre, description, statut }),
        });
      } else {
        await apiRequest("/api/tasks", {
          method: "POST",
          body: JSON.stringify({ titre, description, statut }),
        });
      }
      setTitre("");
      setDescription("");
      setStatut("À faire");
      setEditId(null);
      fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (task) => {
    setEditId(task._id);
    setTitre(task.titre);
    setDescription(task.description || "");
    setStatut(task.statut);
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await apiRequest(`/api/tasks/${id}`, { method: "DELETE" });
      fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Valeurs dérivées calculées pendant le rendu (sans useState)
  const filteredTasks =
    filtreStatut === "Tous"
      ? tasks
      : tasks.filter((t) => t.statut === filtreStatut);
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.statut === "Terminé").length;

  return (
    <div className="relative min-h-screen px-4 py-8">
      <AnimatedBackground />

      <div className="mx-auto max-w-4xl space-y-6">
        {/* En-tête */}
        <header className="glass-card flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <h1 className="text-xl font-semibold text-[#1d1d1f]">
              Mes Tâches — {user?.nom}
            </h1>
            <p className="text-sm text-[#6e6e73]">
              {completedTasks} / {totalTasks} terminées • Rôle : {user?.role}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {(user?.role === "admin" || user?.role === "moderator") && (
              <Link to="/dashboard">
                <Button variant="secondary">Dashboard</Button>
              </Link>
            )}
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

        {/* Formulaire Ajout / Modification */}
        <form onSubmit={handleSubmit} className="glass-card space-y-4 p-6">
          <h2 className="text-lg font-medium text-[#1d1d1f]">
            {editId ? "Modifier la tâche" : "Nouvelle tâche"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Titre"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Ex: Préparer la démo"
              required
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#3a3a3c]">
                Statut
              </label>
              <select
                value={statut}
                onChange={(e) => setStatut(e.target.value)}
                className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-[15px] text-[#1d1d1f] outline-none transition-all duration-150 focus:border-[#0071e3] focus:ring-4 focus:ring-[#0071e3]/15"
              >
                {STATUTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Détails optionnels..."
          />

          <div className="flex gap-3">
            <Button type="submit">
              {editId ? "Enregistrer" : "Ajouter la tâche"}
            </Button>
            {editId && (
              <Button
                variant="secondary"
                onClick={() => {
                  setEditId(null);
                  setTitre("");
                  setDescription("");
                  setStatut("À faire");
                }}
              >
                Annuler
              </Button>
            )}
          </div>
        </form>

        {/* Filtre par statut */}
        <div className="flex flex-wrap items-center gap-2">
          {["Tous", ...STATUTS].map((s) => (
            <button
              key={s}
              onClick={() => setFiltreStatut(s)}
              className={`rounded-full px-4 py-1.5 text-sm transition-all duration-150 cursor-pointer ${
                filtreStatut === s
                  ? "bg-[#0071e3] font-medium text-white shadow-sm"
                  : "bg-white/70 text-[#3a3a3c] border border-black/5 hover:bg-white"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Liste des tâches */}
        <div className="space-y-3">
          {filteredTasks.length === 0 ? (
            <div className="glass-card p-8 text-center text-sm text-[#6e6e73]">
              Aucune tâche à afficher.
            </div>
          ) : (
            filteredTasks.map((task) => (
              <div
                key={task._id}
                className="glass-card flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-medium text-[#1d1d1f]">{task.titre}</h3>
                    <span className="rounded-full bg-[#0071e3]/10 px-2.5 py-0.5 text-xs font-medium text-[#0071e3]">
                      {task.statut}
                    </span>
                  </div>
                  {task.description && (
                    <p className="text-sm text-[#6e6e73]">{task.description}</p>
                  )}
                  {task.owner?.nom && (
                    <p className="text-xs text-[#86868b]">
                      Par : {task.owner.nom}
                    </p>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => handleEdit(task)}>
                    Modifier
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => handleDelete(task._id)}
                  >
                    Supprimer
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
