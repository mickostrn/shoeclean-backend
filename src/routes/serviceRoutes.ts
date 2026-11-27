import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.ts";
import { adminMiddleware } from "../middlewares/adminMiddleware.ts";
import { deleteService, getServices, postService, putService } from "../controllers/serviceControllers.ts";

const router = Router();

router.get("/api/services", getServices);
router.post("/api/services", authMiddleware, adminMiddleware, postService);
router.put("/api/services/:id", authMiddleware, adminMiddleware, putService);
router.delete("/api/services/:id", authMiddleware, adminMiddleware, deleteService);

export default router;