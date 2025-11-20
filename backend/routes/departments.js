const express = require("express");
const router = express.Router();
const Department = require("../models/Department");
const User = require("../models/User");
const Issue = require("../models/Issue");
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

/* --------------------------------------------------------
   1️⃣ GET ALL DEPARTMENTS  (Admin Only)
   Returns: _id, name, staffCount, issuesCount
-------------------------------------------------------- */
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const departments = await Department.find().select("name").lean();

    // Add staff count + issues count for each department
    const result = await Promise.all(
      departments.map(async (dept) => {
        const staffCount = await User.countDocuments({
          departmentId: dept._id,
          role: "staff",
        });

        const issuesCount = await Issue.countDocuments({
          assignedDepartment: dept._id,
        });

        return {
          _id: dept._id,
          name: dept.name,
          staffCount,
          issuesCount,
        };
      })
    );

    res.json(result);
  } catch (err) {
    console.error("DEPARTMENT LOAD ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* --------------------------------------------------------
   2️⃣ CREATE NEW DEPARTMENT  (Admin Only)
-------------------------------------------------------- */
router.post("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Department name is required" });
    }

    // Prevent duplicate department names
    const exists = await Department.findOne({
      name: new RegExp("^" + name + "$", "i"),
    });

    if (exists) {
      return res.status(400).json({ message: "Department already exists" });
    }

    const dept = await Department.create({ name: name.trim() });

    res.json({
      message: "Department created successfully",
      department: dept,
    });
  } catch (err) {
    console.error("DEPARTMENT CREATE ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* --------------------------------------------------------
   3️⃣ DELETE DEPARTMENT (Admin Only)
   Only if:
   - No staff inside department
   - No issues assigned to that department
-------------------------------------------------------- */
router.delete("/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const deptId = req.params.id;

    // Prevent delete if staff exist
    const staffCount = await User.countDocuments({ departmentId: deptId });
    if (staffCount > 0) {
      return res.status(400).json({
        message: "Cannot delete. Department has staff.",
      });
    }

    // Prevent delete if issues exist
    const issueCount = await Issue.countDocuments({
      assignedDepartment: deptId,
    });

    if (issueCount > 0) {
      return res.status(400).json({
        message: "Cannot delete. Department has assigned issues.",
      });
    }

    await Department.findByIdAndDelete(deptId);

    res.json({ message: "Department deleted successfully" });
  } catch (err) {
    console.error("DEPARTMENT DELETE ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
