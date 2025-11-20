// middleware/authMiddleware.js
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// --------------------------------------------------
// 1️⃣ VERIFY JWT TOKEN  (ALL USERS)
// --------------------------------------------------
exports.verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({ message: "Token missing" });
    }

    // Accept both "Bearer token" and raw token
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    if (!token) {
      return res.status(401).json({ message: "Token missing" });
    }

    // Decode JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret123");

    // Fetch user
    const user = await User.findById(decoded.id).lean();
    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    // Attach to request
    req.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      departmentId: user.departmentId,
    };

    next();
  } catch (err) {
    console.error("JWT ERROR:", err.message);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

// --------------------------------------------------
// 2️⃣ ONLY ADMIN ACCESS
// --------------------------------------------------
exports.verifyAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admins only" });
  }
  next();
};

// --------------------------------------------------
// 3️⃣ ONLY DEPARTMENT HEAD ACCESS
// --------------------------------------------------
exports.verifyDeptHead = (req, res, next) => {
  if (req.user.role !== "deptHead") {
    return res.status(403).json({ message: "Department Heads only" });
  }

  if (!req.user.departmentId) {
    return res.status(403).json({ message: "No department assigned to head" });
  }

  next();
};

// --------------------------------------------------
// 4️⃣ ONLY STAFF ACCESS
// --------------------------------------------------
exports.verifyStaff = (req, res, next) => {
  if (req.user.role !== "staff") {
    return res.status(403).json({ message: "Staff only" });
  }

  if (!req.user.departmentId) {
    return res.status(403).json({ message: "Staff not linked to any department" });
  }

  next();
};

// --------------------------------------------------
// 5️⃣ Employee access (admin + deptHead + staff)
// --------------------------------------------------
exports.verifyEmployee = (req, res, next) => {
  if (!["admin", "deptHead", "staff"].includes(req.user.role)) {
    return res.status(403).json({ message: "Employees only" });
  }
  next();
};
