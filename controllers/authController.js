import User from "../models/User.js";
import jwt from "jsonwebtoken";

// Generate JWT
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// ✅ Register (with Debugging)
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // --- Start of Debugging ---
    console.log("\n--- REGISTER ATTEMPT ---");
    console.log("[1] Received registration request with data:", req.body);

    // Validate input
    if (!name || !email || !password) {
      console.log("[!] Registration failed: Missing required fields.");
      return res.status(400).json({ message: "Please provide all required fields" });
    }

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      console.log("[!] Registration failed: User already exists.");
      return res.status(400).json({ message: "User already exists" });
    }
    
    console.log("[2] Validation passed. Creating user...");

    // Create user
    const user = await User.create({ name, email, password, role });

    console.log("[3] User created successfully in database:", user);
    
    // Return user + token
    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role),
    });
  } catch (err) {
    // This will catch any errors during the database 'create' operation
    console.error("❌ Registration Server Error:", err.message);
    res.status(500).json({ message: "Server error during registration" });
  }
};

// ✅ Login (We can remove the old logs from here now)
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Please provide email and password" });
    }

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id, user.role),
      });
    } else {
      return res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (err) {
    console.error("❌ Login Error:", err);
    res.status(500).json({ message: "Server error during login" });
  }
};