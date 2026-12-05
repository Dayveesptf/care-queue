import { Router } from "express";
import { listDepartments, createDepartment, listDoctors } from "../controllers/department.controller.js";
import { protect, allowRoles } from "../middleware/auth.middleware.js";
const router = Router();
router.get("/", listDepartments);
router.get("/doctors", listDoctors);
router.post("/", protect, allowRoles("ADMIN"), createDepartment);
export default router;
