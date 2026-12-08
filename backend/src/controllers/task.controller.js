import mongoose from "mongoose";
import Task from "../models/Task.js";

// Construit le filtre multi-tenant selon le rôle
const getBaseFilter = (user) => {
  if (user.role === "moderator" || user.role === "admin") {
    return {};
  }
  return { owner: user.id };
};

// GET /api/tasks
export const getTasks = async (req, res) => {
  try {
    const baseFilter = getBaseFilter(req.user);
    const tasks = await Task.find(baseFilter)
      .populate("owner", "nom email role")
      .sort({ createdAt: -1 });

    return res.status(200).json(tasks);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// POST /api/tasks
export const createTask = async (req, res) => {
  try {
    const { titre, description, statut } = req.body;

    if (!titre || !titre.trim()) {
      return res.status(400).json({ message: "Le titre est requis" });
    }

    // Le propriétaire est toujours l'utilisateur connecté
    const task = await Task.create({
      titre,
      description: description || "",
      statut: statut || "À faire",
      owner: req.user.id,
    });

    const populatedTask = await task.populate("owner", "nom email role");
    return res.status(201).json(populatedTask);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// PUT /api/tasks/:id
export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "ID de tâche invalide" });
    }

    const baseFilter = getBaseFilter(req.user);
    const { titre, description, statut } = req.body;

    const updatedTask = await Task.findOneAndUpdate(
      { _id: id, ...baseFilter },
      { titre, description, statut },
      { returnDocument: "after", runValidators: true }
    ).populate("owner", "nom email role");

    if (!updatedTask) {
      return res
        .status(404)
        .json({ message: "Tâche introuvable ou accès refusé" });
    }

    return res.status(200).json(updatedTask);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// DELETE /api/tasks/:id
export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "ID de tâche invalide" });
    }

    const baseFilter = getBaseFilter(req.user);

    const deletedTask = await Task.findOneAndDelete({
      _id: id,
      ...baseFilter,
    });

    if (!deletedTask) {
      return res
        .status(404)
        .json({ message: "Tâche introuvable ou accès refusé" });
    }

    return res.status(200).json({ message: "Tâche supprimée avec succès" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
