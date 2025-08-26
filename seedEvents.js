import mongoose from "mongoose"; 
import dotenv from "dotenv";
import Event from "./models/Event.js";

dotenv.config();

async function seedEvents() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected ✅");

    await Event.deleteMany();
    await Event.insertMany([
      {
        title: "Tech Expo",
        description: "Annual Nairobi Tech Expo.",
        date: new Date("2025-09-15"),
        location: "Nairobi Arena",
        price: 1500,
      },
      {
        title: "Startup Exhibition",
        description: "Exhibition for innovative startups.",
        date: new Date("2025-10-01"),
        location: "KICC Nairobi",
        price: 1000,
      },
    ]);

    console.log("Events seeded ✅");
  } catch (err) {
    console.error("Seeding error ❌", err);
  } 
};

export default seedEvents;
