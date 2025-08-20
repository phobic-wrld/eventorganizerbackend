// controllers/reportController.js
import Event from "../models/Event.js";

// 📌 Sales Summary (all events)
export const salesSummary = async (req, res) => {
  try {
    const events = await Event.find();

    const totalEvents = events.length;
    const totalRevenue = events.reduce((sum, event) => {
      const eventRevenue = event.ticketsSold 
        ? event.ticketsSold * event.price 
        : event.price;
      return sum + eventRevenue;
    }, 0);

    res.status(200).json({
      totalEvents,
      totalRevenue,
    });
  } catch (error) {
    console.error("Sales summary error:", error);
    res.status(500).json({ message: "Failed to fetch sales summary" });
  }
};

// 📌 Sales by specific event
export const salesByEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const revenue = (event.ticketsSold || 0) * event.price;

    res.status(200).json({
      id: event._id,
      name: event.name,
      category: event.category,
      price: event.price,
      ticketsSold: event.ticketsSold || 0,
      revenue,
      date: event.date,
      createdBy: event.createdBy,
    });
  } catch (error) {
    console.error("Sales by event error:", error);
    res.status(500).json({ message: "Failed to fetch event sales" });
  }
};

// 📌 Export all sales to CSV (admins usually love this 😅)
export const exportSalesCsv = async (req, res) => {
  try {
    const events = await Event.find();

    let csv = "Event Name,Category,Price,Tickets Sold,Revenue,Date,Created By\n";

    events.forEach(event => {
      const revenue = (event.ticketsSold || 0) * event.price;
      csv += `${event.name},${event.category},${event.price},${event.ticketsSold || 0},${revenue},${event.date},${event.createdBy}\n`;
    });

    res.header("Content-Type", "text/csv");
    res.attachment("sales_report.csv");
    res.send(csv);
  } catch (error) {
    console.error("CSV export error:", error);
    res.status(500).json({ message: "Failed to export CSV" });
  }
};
