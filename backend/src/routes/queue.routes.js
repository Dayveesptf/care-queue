import { Router } from "express";
import { checkIn, getQueue, getMyQueue, setQueueStatus } from "../controllers/queue.controller.js";
import { protect, allowRoles } from "../middleware/auth.middleware.js";

const router = Router();
router.use(protect);
router.get("/mine", allowRoles("PATIENT"), getMyQueue);
router.get("/", allowRoles("DOCTOR", "RECEPTIONIST", "ADMIN"), getQueue);
router.post("/check-in/:appointmentId", allowRoles("PATIENT", "RECEPTIONIST", "ADMIN"), checkIn);
router.patch("/:id", allowRoles("DOCTOR", "RECEPTIONIST", "ADMIN"), setQueueStatus);
export default router;
