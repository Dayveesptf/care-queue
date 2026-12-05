import { Router } from "express";
import { listPatients } from "../controllers/patient.controller.js";
import { protect, allowRoles } from "../middleware/auth.middleware.js";
const router = Router();
router.get("/", protect, allowRoles("RECEPTIONIST", "DOCTOR", "ADMIN"), listPatients);
export default router;
