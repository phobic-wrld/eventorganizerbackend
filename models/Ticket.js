import mongoose from "mongoose";

const ticketSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    user:  { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    phone: { type: String, required: true }, // M-Pesa MSISDN (2547XXXXXXXX)

    quantity: { type: Number, default: 1, min: 1 },
    priceAtPurchase: { type: Number, required: true },
    total: { type: Number, required: true },

    paymentStatus: { type: String, enum: ["pending", "paid", "failed", "cancelled"], default: "pending" },

    // M-Pesa fields
    merchantRequestId: { type: String },
    checkoutRequestId: { type: String },
    mpesaReceiptNumber: { type: String },
    resultCode: { type: String },
    resultDesc: { type: String },
    callbackMetadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

ticketSchema.index({ user: 1, event: 1, createdAt: -1 });

const Ticket = mongoose.model("Ticket", ticketSchema);
export default Ticket;
