import express from "express";
import cors from "cors";
import helmet from "helmet";

import authRoutes from "./routes/auth.routes.js";
import taskRoutes from "./routes/task.routes.js";
import userRoutes from "./routes/user.routes.js";

const app = express();

// Journal simple de chaque requête (visible dans le terminal / cmd)
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    console.log(
      `[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start} ms)`
    );
  });
  next();
});

// Middlewares globaux de sécurité et parsing JSON
app.use(helmet());
app.use(cors());
app.use(express.json());

// Routes de l'application
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/users", userRoutes);

// Route de santé simple
app.get("/api/health", (req, res) => {
  res.status(200).json({ message: "API Team Task Manager opérationnelle" });
});

// Gestionnaire 404 pour les routes inconnues
app.use((req, res) => {
  res.status(404).json({ message: "Route introuvable" });
});

export default app;
