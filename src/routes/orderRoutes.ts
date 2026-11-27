import { Router } from "express";
import { upload } from "../config/cloudinary.ts";
import { authMiddleware } from "../middlewares/authMiddleware.ts";
import { deleteOrder, getOrderLogs, getOrders, postOrder, trackOrderByReceipt, updateOrderStatus } from "../controllers/orderControllers.ts";
import { roleMiddleware } from "../middlewares/roleMiddleware.ts";

const router = Router();

router.get("/api/orders", authMiddleware, getOrders);
router.get("/api/track/:receipt", trackOrderByReceipt);
router.get("/api/orders/:id/logs", authMiddleware, getOrderLogs);
router.post("/api/orders", authMiddleware, upload.single("before_image"), postOrder);
router.put("/api/orders/:id/status", authMiddleware, upload.single("after_image"), updateOrderStatus);
router.delete("/api/orders/:id", authMiddleware, roleMiddleware(["admin", "kasir"]), deleteOrder);

export default router;