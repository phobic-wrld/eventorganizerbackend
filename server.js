import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import ticketRoutes from "./routes/ticketRoutes.js"; // ✅ Tickets

// Seeders
import seedUsers from "./seedUsers.js";
import seedEvents from "./seedEvents.js";

dotenv.config();

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Connect DB + seed initial data
connectDB().then(async () => {
  await seedUsers();   // ✅ create admin & employee
  await seedEvents();  // ✅ create sample events
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/tickets", ticketRoutes); // ✅ tickets routes

// Health check
app.get("/", (req, res) => {
  res.send("✅ API is running...");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
