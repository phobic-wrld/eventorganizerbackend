import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { initiateStkPush, mpesaCallback } from "../controllers/paymentController.js";

const router = express.Router();

// Users (any logged-in role) can buy tickets
router.post("/stkpush", protect, authorize("user", "employee", "admin"), initiateStkPush);

// M-Pesa will hit this (no auth)
router.post("/callback", mpesaCallback);

export default router;
