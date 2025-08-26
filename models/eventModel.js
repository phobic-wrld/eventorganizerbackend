import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    date: { type: Date, required: true },
    location: { type: String, required: true },
    price: { type: Number, required: true }, // ticket price

    // Ticket management
    totalTickets: { type: Number, required: true }, // total tickets for event
    soldTickets: { type: Number, default: 0 }, // tickets already sold

    // Organizer
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// ✅ Virtual field for available tickets
eventSchema.virtual("availableTickets").get(function () {
  return this.totalTickets - this.soldTickets;
});

// Ensure virtuals are included in JSON responses
eventSchema.set("toJSON", { virtuals: true });
eventSchema.set("toObject", { virtuals: true });

const Event = mongoose.model("Event", eventSchema);
export default Event;
