import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.ts";
import { adminMiddleware } from "../middlewares/adminMiddleware.ts";
import { deleteUser, getUsers, updateUserRole } from "../controllers/userControllers.ts";

const router = Router();

router.get("/api/users", authMiddleware, adminMiddleware, getUsers);
router.put("/api/users/:id/role", authMiddleware, adminMiddleware, updateUserRole);
router.delete("/api/users/:id", authMiddleware, adminMiddleware, deleteUser);

export default router;
