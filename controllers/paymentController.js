import axios from "axios";
import Ticket from "../models/ticketModel.js";
import Event from "../models/eventModel.js";

// Generate Safaricom OAuth Token
const getMpesaToken = async () => {
  const auth = Buffer.from(
    `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
  ).toString("base64");

  const response = await axios.get(
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
    {
      headers: { Authorization: `Basic ${auth}` },
    }
  );

  return response.data.access_token;
};

// Initiate STK Push
export const initiateSTKPush = async (req, res) => {
  try {
    const { eventId, phone, quantity = 1 } = req.body;

    if (!eventId || !phone) {
      return res
        .status(400)
        .json({ message: "eventId and phone are required" });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const total = event.price * quantity;

    // Create ticket with pending status
    const ticket = await Ticket.create({
      event: event._id,
      user: req.user._id, // ✅ requires auth middleware
      phone,
      quantity,
      priceAtPurchase: event.price,
      total,
      paymentStatus: "pending",
    });

    const token = await getMpesaToken();

    const timestamp = new Date()
      .toISOString()
      .replace(/[-:.TZ]/g, "")
      .slice(0, 14);
    const password = Buffer.from(
      `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
    ).toString("base64");

    const stkResponse = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      {
        BusinessShortCode: process.env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: total,
        PartyA: phone,
        PartyB: process.env.MPESA_SHORTCODE,
        PhoneNumber: phone,
        CallBackURL: `${process.env.BASE_URL}/api/payments/callback`,
        AccountReference: `EVT${event._id}`,
        TransactionDesc: `Ticket purchase for ${event.title}`,
      },
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    // Save M-Pesa details
    ticket.merchantRequestId = stkResponse.data.MerchantRequestID;
    ticket.checkoutRequestId = stkResponse.data.CheckoutRequestID;
    await ticket.save();

    res.json({
      message: "STK push initiated",
      ticketId: ticket._id,
      data: stkResponse.data,
    });
  } catch (error) {
    console.error("STK Error:", error.response?.data || error.message);
    res
      .status(500)
      .json({ message: "STK push failed", error: error.response?.data || error.message });
  }
};

// Callback from Safaricom
export const mpesaCallback = async (req, res) => {
  try {
    const { Body } = req.body;
    const stkCallback = Body.stkCallback;

    const ticket = await Ticket.findOne({
      checkoutRequestId: stkCallback.CheckoutRequestID,
    });

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (stkCallback.ResultCode === 0) {
      ticket.paymentStatus = "paid";
      ticket.mpesaReceiptNumber =
        stkCallback.CallbackMetadata.Item.find((i) => i.Name === "MpesaReceiptNumber")
          ?.Value || null;
    } else {
      ticket.paymentStatus = "failed";
    }

    ticket.resultCode = stkCallback.ResultCode;
    ticket.resultDesc = stkCallback.ResultDesc;
    ticket.callbackMetadata = stkCallback.CallbackMetadata;
    await ticket.save();

    res.json({ message: "Callback processed successfully" });
  } catch (error) {
    console.error("Callback Error:", error.message);
    res.status(500).json({ message: "Callback error", error: error.message });
  }
};
