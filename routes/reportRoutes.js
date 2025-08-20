import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { salesSummary, salesByEvent, exportSalesCsv } from "../controllers/reportController.js";

const router = express.Router();

router.get("/sales", protect, authorize("employee", "admin"), salesSummary);
router.get("/sales/event/:eventId", protect, authorize("employee", "admin"), salesByEvent);
router.get("/sales/export/csv", protect, authorize("employee", "admin"), exportSalesCsv);

export default router;
