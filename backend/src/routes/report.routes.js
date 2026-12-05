import { Router } from "express";
import { protect, allowRoles } from "../middleware/auth.middleware.js";
import { getOperationalReport } from "../controllers/report.controller.js";

const router = Router();
router.get("/operational", protect, allowRoles("ADMIN", "RECEPTIONIST", "DOCTOR"), getOperationalReport);
export default router;
