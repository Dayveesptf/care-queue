import { Router } from "express";
import { protect, allowRoles } from "../middleware/auth.middleware.js";
import { getDoctorAvailability } from "../controllers/availability.controller.js";

const router = Router();
router.get("/doctor", protect, allowRoles("PATIENT", "RECEPTIONIST", "ADMIN"), getDoctorAvailability);
export default router;
