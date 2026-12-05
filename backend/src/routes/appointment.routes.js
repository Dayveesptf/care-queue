import { Router } from "express";
import { createAppointment, listAppointments, updateAppointmentStatus } from "../controllers/appointment.controller.js";
import { protect, allowRoles } from "../middleware/auth.middleware.js";
const router = Router();
router.use(protect);
router.get("/", listAppointments);
router.post("/", allowRoles("PATIENT", "RECEPTIONIST", "ADMIN"), createAppointment);
router.patch("/:id/status", allowRoles("PATIENT", "DOCTOR", "RECEPTIONIST", "ADMIN"), updateAppointmentStatus);
export default router;
