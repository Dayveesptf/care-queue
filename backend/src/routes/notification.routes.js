import { Router } from "express";
import { protect } from "../middleware/auth.middleware.js";
import { listNotifications, markNotificationRead, markAllNotificationsRead } from "../controllers/notification.controller.js";
const router = Router();
router.use(protect);
router.get("/", listNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch("/:id/read", markNotificationRead);
export default router;
