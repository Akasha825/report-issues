// backend/routes/staffIssues.js
const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Issue = require("../models/Issue");
const { verifyToken, verifyStaff } = require("../middleware/authMiddleware");

// Multer setup - same uploads folder used by citizens/admin
const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

// -----------------------------
// 1) Staff: Mark In Progress
// -----------------------------
router.patch("/status/:id", verifyToken, verifyStaff, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue not found" });

    // Ensure assigned to this staff
    if (!issue.assignedStaff || issue.assignedStaff.toString() !== req.user.id) {
      return res.status(403).json({ message: "This issue is not assigned to you" });
    }

    // Only allow Pending -> In Progress
    if (issue.status !== "Pending") {
      return res.status(400).json({ message: "Status can only be updated to In Progress from Pending" });
    }

    issue.status = "In Progress";
    await issue.save();

    res.json({ message: "Marked In Progress", issue });
  } catch (err) {
    console.error("STAFF STATUS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// -----------------------------
// 2) Staff: Resolve issue (upload resolution images + message)
// -----------------------------
// Accept up to 5 resolution images under field name "resolutionImages"
router.patch("/resolve/:id", verifyToken, verifyStaff, upload.array("resolutionImages", 5), async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue not found" });

    // Ensure assigned to this staff
    if (!issue.assignedStaff || issue.assignedStaff.toString() !== req.user.id) {
      return res.status(403).json({ message: "This issue is not assigned to you" });
    }

    // Only allow resolving from In Progress
    if (issue.status !== "In Progress") {
      return res.status(400).json({ message: "Issue must be In Progress to mark Resolved" });
    }

    const { resolutionMessage } = req.body;

    // collect filenames
    const images = (req.files || []).map((f) => f.filename);

    issue.status = "Resolved";
    issue.resolutionMessage = resolutionMessage || "";
    issue.resolutionImages = (issue.resolutionImages || []).concat(images);
    issue.resolvedAt = new Date();
    issue.resolvedBy = req.user.name || "Staff";

    await issue.save();

    res.json({ message: "Issue resolved successfully", issue });
  } catch (err) {
    console.error("STAFF RESOLVE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
