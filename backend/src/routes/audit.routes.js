import { Router } from "express";
import { protect, allowRoles } from "../middleware/auth.middleware.js";
import { listAuditLogs } from "../controllers/audit.controller.js";
const router = Router();
router.use(protect, allowRoles("ADMIN"));
router.get("/", listAuditLogs);
export default router;
