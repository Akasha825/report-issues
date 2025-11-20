// backend/routes/departmentStaff.js
const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Issue = require("../models/Issue");
const bcrypt = require("bcryptjs");
const { verifyToken, verifyDeptHead } = require("../middleware/authMiddleware");

/**
 * GET /api/users/department-staff
 * - DeptHead-only
 * - Returns staff in same department with assignedCount
 */
router.get("/department-staff", verifyToken, verifyDeptHead, async (req, res) => {
  try {
    const deptId = req.user.departmentId;

    const staffList = await User.find({ role: "staff", departmentId: deptId }).select(
      "name email phone departmentId createdAt"
    );

    // aggregate counts per staff
    const counts = await Issue.aggregate([
      { $match: { assignedStaff: { $exists: true, $ne: null } } },
      { $group: { _id: "$assignedStaff", count: { $sum: 1 } } },
    ]);
    const map = counts.reduce((acc, c) => ((acc[c._id.toString()] = c.count), acc), {});

    const result = staffList.map((s) => ({
      _id: s._id,
      name: s.name,
      email: s.email,
      phone: s.phone || "",
      createdAt: s.createdAt,
      issuesCount: map[s._id.toString()] || 0,
    }));

    res.json(result);
  } catch (err) {
    console.error("LOAD DEPT STAFF ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * DELETE /api/users/staff/:id
 * - DeptHead-only
 * - DeptHead can delete only staff that belong to their department
 * - Unassign any issues assigned to this staff (assignedStaff -> null)
 */
router.delete("/staff/:id", verifyToken, verifyDeptHead, async (req, res) => {
  try {
    const staffId = req.params.id;
    const deptId = req.user.departmentId;

    const staff = await User.findById(staffId);
    if (!staff) return res.status(404).json({ message: "Staff not found" });
    if (staff.role !== "staff") return res.status(400).json({ message: "User is not a staff member" });
    if (!staff.departmentId || staff.departmentId.toString() !== deptId.toString())
      return res.status(403).json({ message: "Not allowed to delete staff outside your department" });

    // unassign issues assigned to this staff
    await Issue.updateMany({ assignedStaff: staffId }, { $set: { assignedStaff: null } });

    // delete staff
    await User.findByIdAndDelete(staffId);

    res.json({ message: "Staff deleted and related issues unassigned" });
  } catch (err) {
    console.error("DELETE DEPT STAFF ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * PATCH /api/users/staff/:id
 * - DeptHead-only
 * - Update staff fields (name, email, phone, password)
 * - DeptHead can update only staff in their department
 */
router.patch("/staff/:id", verifyToken, verifyDeptHead, async (req, res) => {
  try {
    const staffId = req.params.id;
    const deptId = req.user.departmentId;

    const staff = await User.findById(staffId);
    if (!staff) return res.status(404).json({ message: "Staff not found" });
    if (staff.role !== "staff") return res.status(400).json({ message: "User is not a staff member" });
    if (!staff.departmentId || staff.departmentId.toString() !== deptId.toString())
      return res.status(403).json({ message: "Not allowed to edit staff outside your department" });

    const { name, email, phone, password } = req.body;
    if (name) staff.name = name;
    if (email) staff.email = email;
    if (phone !== undefined) staff.phone = phone;

    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      staff.password = hashed;
    }

    await staff.save();
    res.json({ message: "Staff updated", staff: { _id: staff._id, name: staff.name, email: staff.email, phone: staff.phone } });
  } catch (err) {
    console.error("UPDATE DEPT STAFF ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * GET /api/users/staff/:id/issues
 * - DeptHead-only
 * - Return issues assigned to a staff (only if that staff belongs to same department)
 * - Also returns simple stats
 */
router.get("/staff/:id/issues", verifyToken, verifyDeptHead, async (req, res) => {
  try {
    const staffId = req.params.id;
    const deptId = req.user.departmentId;

    const staff = await User.findById(staffId);
    if (!staff) return res.status(404).json({ message: "Staff not found" });
    if (staff.role !== "staff") return res.status(400).json({ message: "User is not a staff member" });
    if (!staff.departmentId || staff.departmentId.toString() !== deptId.toString())
      return res.status(403).json({ message: "Not allowed to view staff outside your department" });

    const issues = await Issue.find({ assignedStaff: staffId }).sort({ createdAt: -1 }).populate("assignedDepartment", "name");

    // compute stats
    const stats = { total: issues.length, Pending: 0, "In Progress": 0, Resolved: 0 };
    issues.forEach((it) => {
      stats[it.status] = (stats[it.status] || 0) + 1;
    });

    res.json({ issues, stats });
  } catch (err) {
    console.error("LOAD STAFF ISSUES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
