import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import { stkPush } from "../services/mpesaService.js";

export const initiateStkPush = async (req, res) => {
  try {
    const { eventId, phone, quantity = 1 } = req.body;
    if (!eventId || !phone) return res.status(400).json({ message: "eventId and phone are required" });

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const priceAtPurchase = event.price;
    const total = priceAtPurchase * quantity;

    // 1) create pending ticket
    const ticket = await Ticket.create({
      event: event._id,
      user: req.user._id,
      phone,
      quantity,
      priceAtPurchase,
      total,
      paymentStatus: "pending",
    });

    // 2) trigger STK push
    const resp = await stkPush({
      amount: total,
      phone,
      accountReference: event.title?.slice(0, 12) || "TECH_EVENTS",
      transactionDesc: `Ticket for ${event.title}`,
    });

    // 3) store IDs
    ticket.merchantRequestId = resp.MerchantRequestID;
    ticket.checkoutRequestId = resp.CheckoutRequestID;
    await ticket.save();

    return res.json({
      message: "STK push initiated. Check your phone.",
      ticketId: ticket._id,
      mpesa: resp,
    });
  } catch (err) {
    console.error("STK error:", err?.response?.data || err.message);
    return res.status(500).json({ message: "Failed to initiate payment", error: err.message });
  }
};

// M-Pesa will POST here (no auth header)
export const mpesaCallback = async (req, res) => {
  try {
    const { Body } = req.body || {};
    const stkCallback = Body?.stkCallback;
    if (!stkCallback) {
      return res.status(400).json({ message: "Invalid callback payload" });
    }

    const { MerchantRequestID, CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = stkCallback;

    // find ticket by CheckoutRequestID
    const ticket = await Ticket.findOne({ checkoutRequestId: CheckoutRequestID });
    if (!ticket) {
      // Always 200 to M-Pesa
      return res.status(200).json({ message: "Ticket not found, but acknowledged" });
    }

    ticket.resultCode = String(ResultCode);
    ticket.resultDesc = ResultDesc;
    ticket.callbackMetadata = CallbackMetadata || {};

    if (String(ResultCode) === "0") {
      // paid
      const items = CallbackMetadata?.Item || [];
      const receipt = items.find((i) => i.Name === "MpesaReceiptNumber")?.Value;
      ticket.mpesaReceiptNumber = receipt || ticket.mpesaReceiptNumber;
      ticket.paymentStatus = "paid";
    } else {
      ticket.paymentStatus = "failed";
    }

    await ticket.save();
    return res.status(200).json({ message: "Callback processed" });
  } catch (err) {
    console.error("Callback error:", err.message);
    // Still return 200 to avoid M-Pesa retries storm
    return res.status(200).json({ message: "Callback error acknowledged" });
  }
};
