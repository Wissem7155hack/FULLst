import express from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import { getUsers } from "../controllers/user.controller.js";

const router = express.Router();

router.get("/", protect, adminOnly, getUsers);

export default router;
