import { Router } from "express";
import { upload } from "../config/cloudinary.ts";
import { authMiddleware } from "../middlewares/authMiddleware.ts";
import { login, profile, register } from "../controllers/authControllers.ts";
import { adminMiddleware } from "../middlewares/adminMiddleware.ts";

const router = Router();

router.post("/api/register", authMiddleware, adminMiddleware, upload.single("avatar"), register);
router.post("/api/login", upload.none(), login);
router.get("/api/profile", authMiddleware, profile);

export default router;
