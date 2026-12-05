import { Router } from "express";
import { protect, allowRoles } from "../middleware/auth.middleware.js";
import { createStaffAccount, listStaff, updateStaffStatus } from "../controllers/staff.controller.js";
const router = Router();
router.use(protect, allowRoles("ADMIN"));
router.get("/", listStaff);
router.post("/", createStaffAccount);
router.patch("/:id/status", updateStaffStatus);
export default router;
