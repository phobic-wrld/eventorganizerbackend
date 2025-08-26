import User from "./models/User.js";
import bcrypt from "bcryptjs";

const seedUsers = async () => {
  try {
    // Check if admin exists
    const adminExists = await User.findOne({ email: "admin@admin.com" });
    if (!adminExists) {
      await User.create({
        name: "Admin User",
        email: "admin@admin.com",
        password: await bcrypt.hash("1234567", 10), // hashed password
        role: "admin",
      });
      console.log("✅ Admin user created");
    }

    // Check if employee exists
    const employeeExists = await User.findOne({ email: "employee@employee.com" });
    if (!employeeExists) {
      await User.create({
        name: "Employee User",
        email: "employee@employee.com",
        password: await bcrypt.hash("1234567", 10),
        role: "employee",
      });
      console.log("✅ Employee user created");
    }
  } catch (error) {
    console.error("❌ Error seeding users:", error);
  }
};

export default seedUsers;
