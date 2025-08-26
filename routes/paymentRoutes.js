import express from "express";
import { initiateSTKPush, mpesaCallback } from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Pay for ticket
router.post("/stkpush", protect, initiateSTKPush);

// Safaricom callback
router.post("/callback", mpesaCallback);

export default router;
