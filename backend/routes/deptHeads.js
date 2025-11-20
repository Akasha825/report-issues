const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Issue = require("../models/Issue");
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

/**
 * GET /api/dept-heads
 * Admin-only
 * Returns all department heads with department name
 */
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { departmentId } = req.query;

    const filter = { role: "deptHead" };
    if (departmentId) filter.departmentId = departmentId;

    const heads = await User.find(filter)
      .populate("departmentId", "name")
      .select("name email departmentId");

    res.json(heads);
  } catch (err) {
    console.error("LOAD DEPT HEADS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * DELETE /api/dept-heads/:id
 * Deletes Dept Head & unassigns issues
 */
router.delete("/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const headId = req.params.id;

    const head = await User.findById(headId);
    if (!head) return res.status(404).json({ message: "Dept head not found" });
    if (head.role !== "deptHead")
      return res.status(400).json({ message: "This user is not a dept head" });

    // Unassign issues assigned to this department head
    await Issue.updateMany(
      { assignedDeptHead: headId },
      { $set: { assignedDeptHead: null } }
    );

    await User.findByIdAndDelete(headId);

    res.json({ message: "Department Head deleted" });
  } catch (err) {
    console.error("DELETE DEPT HEAD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
