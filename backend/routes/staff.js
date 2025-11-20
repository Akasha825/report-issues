// backend/routes/staff.js
const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Issue = require("../models/Issue");
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

/**
 * GET /api/staff
 * Admin-only
 * Returns: [{ _id, name, email, department: { _id, name }, issuesCount }]
 * Accepts optional query param: departmentId to filter staff by department
 */
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { departmentId } = req.query;

    // 1) Find staff (optionally filter by department)
    const staffFilter = { role: "staff" };
    if (departmentId) staffFilter.departmentId = departmentId;

    // Fetch staff with department populated
    const staff = await User.find(staffFilter).populate("departmentId", "name").select("name email departmentId");

    // 2) Aggregate issue counts per staff in one query
    // This returns [{ _id: staffId, count: N }, ...]
    const counts = await Issue.aggregate([
      { $match: { assignedStaff: { $exists: true, $ne: null } } },
      { $group: { _id: "$assignedStaff", count: { $sum: 1 } } },
    ]);

    // Map counts by staffId
    const countMap = counts.reduce((acc, cur) => {
      acc[cur._id.toString()] = cur.count;
      return acc;
    }, {});

    // Compose final result: issuesCount added
    const result = staff.map((s) => ({
      _id: s._id,
      name: s.name,
      email: s.email,
      department: s.departmentId ? { _id: s.departmentId._id, name: s.departmentId.name } : null,
      issuesCount: countMap[s._id.toString()] || 0,
    }));

    res.json(result);
  } catch (err) {
    console.error("LOAD STAFF ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * DELETE /api/staff/:id
 * Admin-only
 * Behavior:
 *  - Unassign any issues assigned to this staff (assignedStaff -> null)
 *  - Delete the staff user document
 */
router.delete("/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const staffId = req.params.id;

    // Check user exists and is staff
    const user = await User.findById(staffId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role !== "staff") return res.status(400).json({ message: "User is not a staff member" });

    // Unassign issues assigned to this staff (set assignedStaff null)
    await Issue.updateMany({ assignedStaff: staffId }, { $set: { assignedStaff: null } });

    // Delete user
    await User.findByIdAndDelete(staffId);

    res.json({ message: "Staff deleted and related issues unassigned" });
  } catch (err) {
    console.error("DELETE STAFF ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
