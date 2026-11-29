import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.ts";
import { roleMiddleware } from "../middlewares/roleMiddleware.ts";
import { createPayment, getPayment, notification } from "../controllers/paymentControllers.ts";

const router = Router();

router.post("/api/orders/:id/pay", authMiddleware, roleMiddleware(["kasir", "admin"]), createPayment);
router.get("/api/orders/:id/payment", authMiddleware, roleMiddleware(["kasir", "admin"]), getPayment);
router.post("/api/payments/midtrans/notification", notification);

export default router;
