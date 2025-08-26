import express from "express";
import Ticket from "../models/Ticket.js";
import Event from "../models/Event.js";
import { protect } from "../middleware/authMiddleware.js"; // user auth

const router = express.Router();

/**
 * @route   POST /api/tickets/:eventId
 * @desc    Purchase tickets for an event (pending payment)
 * @access  Private (User)
 */
router.post("/:eventId", protect, async (req, res) => {
  try {
    const { quantity, phone } = req.body;

    if (!quantity || quantity <= 0) {
      return res.status(400).json({ message: "Quantity must be greater than 0" });
    }

    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });

    // check available tickets
    if (event.availableTickets < quantity) {
      return res.status(400).json({ message: "Not enough tickets available" });
    }

    const total = event.price * quantity;

    // create ticket (payment pending)
    const ticket = await Ticket.create({
      event: event._id,
      user: req.user._id,
      phone,
      quantity,
      priceAtPurchase: event.price,
      total,
      paymentStatus: "pending",
    });

    res.status(201).json({
      message: "Ticket reserved, waiting for payment",
      ticket,
    });
  } catch (error) {
    console.error("❌ Ticket purchase error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @route   GET /api/tickets/my
 * @desc    Get logged-in user's tickets
 * @access  Private (User)
 */
router.get("/my", protect, async (req, res) => {
  try {
    const tickets = await Ticket.find({ user: req.user._id })
      .populate("event", "title date location price")
      .sort({ createdAt: -1 });

    res.json(tickets);
  } catch (error) {
    console.error("❌ Fetch my tickets error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @route   PATCH /api/tickets/:id/payment
 * @desc    Update ticket payment status (M-Pesa callback)
 * @access  Public (Safaricom callback)
 */
router.patch("/:id/payment", async (req, res) => {
  try {
    const { paymentStatus, mpesaReceiptNumber, resultCode, resultDesc, callbackMetadata } = req.body;

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    ticket.paymentStatus = paymentStatus || ticket.paymentStatus;
    ticket.mpesaReceiptNumber = mpesaReceiptNumber || ticket.mpesaReceiptNumber;
    ticket.resultCode = resultCode || ticket.resultCode;
    ticket.resultDesc = resultDesc || ticket.resultDesc;
    ticket.callbackMetadata = callbackMetadata || ticket.callbackMetadata;

    await ticket.save();

    // ✅ if payment is successful, update event soldTickets
    if (paymentStatus === "paid") {
      const event = await Event.findById(ticket.event);
      if (event) {
        event.soldTickets += ticket.quantity;
        await event.save();
      }
    }

    res.json({ message: "Payment updated", ticket });
  } catch (error) {
    console.error("❌ Ticket payment update error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
