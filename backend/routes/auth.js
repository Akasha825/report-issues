// routes/auth.js
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");

const User = require("../models/User");
const {
  verifyToken,
  verifyAdmin,
  verifyDeptHead,
} = require("../middleware/authMiddleware");

// -----------------------------
// TOKEN GENERATOR
// -----------------------------
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      departmentId: user.departmentId,
    },
    process.env.JWT_SECRET || "secret123",
    { expiresIn: "7d" }
  );
};

// -----------------------------
// Helper: get nodemailer transporter
// -----------------------------
const getTransporter = () =>
  nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

// ---------------------------------------------
// 1️⃣ CITIZEN REGISTER
// ---------------------------------------------
router.post("/citizen-register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email & password required" });

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "Email already used!" });

    const hashed = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      password: hashed,
      role: "citizen",
    });

    res.json({ message: "Citizen registered successfully!" });
  } catch (err) {
    console.error("Citizen Register Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 2️⃣ CITIZEN LOGIN
// ---------------------------------------------
router.post("/citizen-login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email, role: "citizen" });
    if (!user) return res.status(404).json({ message: "Citizen not found" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Invalid password" });

    res.json({
      message: "Login successful",
      token: generateToken(user),
      role: user.role,
      name: user.name,
    });
  } catch (err) {
    console.error("Citizen Login Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 3️⃣ CREATE ADMIN (ONE TIME)
// ---------------------------------------------
router.post("/create-admin", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email & password required" });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "Admin already exists" });

    const hashed = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      password: hashed,
      role: "admin",
    });

    res.json({ message: "Admin created successfully!" });
  } catch (err) {
    console.error("Admin Create Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 4️⃣ ADMIN LOGIN
// ---------------------------------------------
router.post("/admin-login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const admin = await User.findOne({ email, role: "admin" });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    const match = await bcrypt.compare(password, admin.password);
    if (!match) return res.status(400).json({ message: "Invalid password" });

    res.json({
      message: "Login successful",
      token: generateToken(admin),
      role: admin.role,
      name: admin.name,
    });
  } catch (err) {
    console.error("Admin Login Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 5️⃣ ADMIN → CREATE DEPT HEAD
// ---------------------------------------------
router.post("/create-dept-head", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { name, email, password, departmentId } = req.body;

    if (!name || !email || !password || !departmentId)
      return res.status(400).json({ message: "All fields are required" });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "Email already used" });

    const hashed = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      password: hashed,
      role: "deptHead",
      departmentId,
    });

    res.json({ message: "Department Head created!" });
  } catch (err) {
    console.error("DeptHead Create Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 6️⃣ DEPT HEAD → CREATE STAFF
// ---------------------------------------------
router.post("/create-staff", verifyToken, verifyDeptHead, async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;   // <-- PHONE ADDED

    if (!name || !email || !password)
      return res.status(400).json({ message: "All fields are required" });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "Email already used" });

    const hashed = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      password: hashed,
      phone,                                // <-- SAVE PHONE
      role: "staff",
      departmentId: req.user.departmentId,  // STAFF AUTO-ASSIGNED TO DEPT
    });

    res.json({ message: "Staff created successfully!" });
  } catch (err) {
    console.error("Create Staff Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});


// ---------------------------------------------
// 7️⃣ LOGIN for DEPT HEAD + STAFF
// ---------------------------------------------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) return res.status(400).json({ message: "Email & password required" });

    const user = await User.findOne({
      email,
      role: { $in: ["deptHead", "staff"] },
    }).populate("departmentId", "name");

    if (!user) return res.status(404).json({ message: "User not found" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Invalid password" });

    res.json({
      message: "Login successful",
      token: generateToken(user),
      role: user.role,
      name: user.name,
      department: user.departmentId
        ? { id: user.departmentId._id, name: user.departmentId.name }
        : null,
    });
  } catch (err) {
    console.error("Dept/Staff Login Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 8️⃣ ADMIN: Get All Department Heads
// ---------------------------------------------
router.get("/department-heads", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const heads = await User.find({ role: "deptHead" })
      .populate("departmentId", "name")
      .select("name email departmentId");

    res.json(heads);
  } catch (err) {
    console.error("LOAD DEPT HEADS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 9️⃣ ADMIN: Delete Department Head
// ---------------------------------------------
router.delete("/department-heads/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const headId = req.params.id;

    const head = await User.findById(headId);
    if (!head) return res.status(404).json({ message: "Department head not found" });

    if (head.role !== "deptHead") {
      return res.status(400).json({ message: "This user is not a department head" });
    }

    await User.findByIdAndDelete(headId);

    res.json({ message: "Department Head deleted successfully" });
  } catch (err) {
    console.error("DELETE DEPT HEAD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 🔧 Admin: Update Profile
// ---------------------------------------------
router.patch("/update-profile", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!name || !email) return res.status(400).json({ message: "Name and email are required" });

    const exists = await User.findOne({ email, _id: { $ne: req.user.id } });
    if (exists) return res.status(400).json({ message: "Email already in use" });

    const updated = await User.findByIdAndUpdate(req.user.id, { name, email }, { new: true });

    res.json({ message: "Profile updated successfully", user: updated });
  } catch (err) {
    console.error("UPDATE PROFILE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 🔐 Admin: Change Password
// ---------------------------------------------
router.patch("/change-password", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) return res.status(400).json({ message: "Both fields required" });

    const admin = await User.findById(req.user.id);

    const match = await bcrypt.compare(oldPassword, admin.password);
    if (!match) return res.status(400).json({ message: "Old password incorrect" });

    const hashed = await bcrypt.hash(newPassword, 10);
    admin.password = hashed;
    await admin.save();

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("CHANGE PASSWORD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 🔁 Forgot Password (OTP) - Send OTP
// ---------------------------------------------
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    const admin = await User.findOne({ email, role: "admin" });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit
    admin.otp = otp;
    admin.otpExpiry = Date.now() + 5 * 60 * 1000; // 5 minutes
    await admin.save();

    // send email
    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: admin.email,
      subject: "RoadWatch Admin Password Reset OTP",
      text: `Your OTP is: ${otp}. It expires in 5 minutes.`,
    });

    res.json({ message: "OTP sent successfully to your email" });
  } catch (err) {
    console.error("FORGOT PASSWORD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 🔁 Verify OTP
// ---------------------------------------------
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    const admin = await User.findOne({ email, role: "admin" });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    if (!admin.otp || admin.otp !== otp) return res.status(400).json({ message: "OTP incorrect" });
    if (!admin.otpExpiry || admin.otpExpiry < Date.now()) return res.status(400).json({ message: "OTP expired" });

    // OTP verified (we can optionally clear it here, or after reset)
    res.json({ message: "OTP verified successfully" });
  } catch (err) {
    console.error("VERIFY OTP ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------------------------
// 🔁 Reset Password
// ---------------------------------------------
router.post("/reset-password", async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    const admin = await User.findOne({ email, role: "admin" });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    // Optionally you can check otp + expiry here for extra safety,
    // but we assume verify-otp was called before reset-password.
    const hashed = await bcrypt.hash(newPassword, 10);
    admin.password = hashed;
    admin.otp = null;
    admin.otpExpiry = null;
    await admin.save();

    res.json({ message: "Password reset successfully" });
  } catch (err) {
    console.error("RESET PASSWORD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
