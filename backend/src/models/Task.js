import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    titre: {
      type: String,
      required: [true, "Le titre est requis"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    statut: {
      type: String,
      enum: ["À faire", "En cours", "Terminé"],
      default: "À faire",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Task = mongoose.model("Task", taskSchema, "tasks");

export default Task;
