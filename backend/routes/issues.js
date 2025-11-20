// backend/routes/issues.js
const express = require("express");
const router = express.Router();
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const Issue = require("../models/Issue");
const User = require("../models/User");

const {
  verifyToken,
  verifyAdmin,
  verifyDeptHead,
  verifyStaff,
} = require("../middleware/authMiddleware");

/* ===========================================================
   MULTER UPLOAD SETTINGS
   - uploadPhotos: for citizen create (field "photos", max 10)
   - uploadProof:  for staff resolve (field "proofImages", max 5)
   Wraps to handle multer errors gracefully.
=========================================================== */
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

// helper to safely use multer and return JSON on multer errors
const useMulter = (mw) => (req, res, next) => {
  mw(req, res, (err) => {
    if (err) {
      // multer error or other
      console.error("Multer middleware error:", err);
      // Prefer structured messages for client
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: err.message });
      }
      return res.status(500).json({ error: "File upload error" });
    }
    next();
  });
};

const uploadPhotos = useMulter(upload.array("photos", 10));
const uploadProof = useMulter(upload.array("proofImages", 5));

/* ===========================================================
   1️⃣ Citizen: Create Issue
   field: photos[] (up to 10)
=========================================================== */
router.post("/", verifyToken, uploadPhotos, async (req, res) => {
  try {
    const { issueType, description, lat, lon, name, phone, priority } = req.body;

    if (!issueType || !lat || !lon || !name || !phone)
      return res.status(400).json({ error: "Missing required fields" });

    const citizenId = req.user.id;
    const imageFiles = Array.isArray(req.files) ? req.files : [];
    const imageUrls = imageFiles.map((file) => file.filename);

    const newIssue = new Issue({
      citizenId,
      citizenName: name,
      citizenPhone: phone,
      issueType,
      priority: priority || "Medium",
      description,
      imageUrl: imageUrls,
      location: {
        type: "Point",
        coordinates: [parseFloat(lon), parseFloat(lat)],
      },
    });

    await newIssue.save();
    res.json({ message: "Issue submitted successfully!", issueId: newIssue._id });
  } catch (err) {
    console.error("CREATE ISSUE ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ===========================================================
   2️⃣ Citizen: Get Only Their Issues
=========================================================== */
router.get("/my-issues", verifyToken, async (req, res) => {
  try {
    const issues = await Issue.find({ citizenId: req.user.id }).sort({ createdAt: -1 });
    res.json(issues);
  } catch (err) {
    console.error("MY ISSUES ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ===========================================================
   3️⃣ Admin: Get All Issues
=========================================================== */
router.get("/admin/issues", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const issues = await Issue.find()
      .sort({ createdAt: -1 })
      .populate("assignedDepartment", "name")
      .populate("assignedDeptHead", "name")
      .populate("assignedStaff", "name");

    res.json(issues);
  } catch (err) {
    console.error("ADMIN ISSUES ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ===========================================================
   4️⃣ Admin: Assign Department
=========================================================== */
router.patch("/assign-department/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { departmentId } = req.body;

    if (!departmentId) return res.status(400).json({ error: "departmentId required" });

    const deptHead = await User.findOne({ departmentId, role: "deptHead" });

    const updated = await Issue.findByIdAndUpdate(
      req.params.id,
      {
        assignedDepartment: departmentId,
        assignedDeptHead: deptHead ? deptHead._id : null,
        assignedAt: new Date(),
        assignedStaff: null,
      },
      { new: true }
    );

    res.json({ message: "Issue assigned to department", issue: updated });
  } catch (err) {
    console.error("ASSIGN DEPT ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ===========================================================
   5️⃣ DeptHead: Get Issues of THEIR Department
=========================================================== */
router.get("/dept/issues", verifyToken, verifyDeptHead, async (req, res) => {
  try {
    const deptId = req.user.departmentId;

    const issues = await Issue.find({ assignedDepartment: deptId })
      .sort({ createdAt: -1 })
      .populate("assignedStaff", "name");

    res.json(issues);
  } catch (err) {
    console.error("DEPT ISSUES ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ===========================================================
   DeptHead: Get Issues of THEIR Department (for Issues Page)
=========================================================== */
router.get("/department/issues", verifyToken, verifyDeptHead, async (req, res) => {
  try {
    const deptId = req.user.departmentId;

    const issues = await Issue.find({ assignedDepartment: deptId })
      .sort({ createdAt: -1 })
      .populate("assignedStaff", "name email")
      .populate("assignedDepartment", "name");

    res.json(issues);
  } catch (err) {
    console.error("DEPT ISSUES PAGE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ===========================================================
   6️⃣ DeptHead: Assign Staff to Issue
=========================================================== */
router.patch("/assign-staff/:id", verifyToken, verifyDeptHead, async (req, res) => {
  try {
    const { staffId } = req.body;

    if (!staffId) return res.status(400).json({ error: "staffId required" });

    const staff = await User.findOne({
      _id: staffId,
      departmentId: req.user.departmentId,
      role: "staff",
    });

    if (!staff) return res.status(400).json({ error: "Invalid staff for this department" });

    const updated = await Issue.findByIdAndUpdate(
      req.params.id,
      { assignedStaff: staffId, staffAcceptedAt: new Date() },
      { new: true }
    );

    res.json({ message: "Issue assigned to staff", issue: updated });
  } catch (err) {
    console.error("ASSIGN STAFF ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ===========================================================
   7️⃣ Staff: Get All Their Issues
=========================================================== */
router.get("/staff/issues", verifyToken, verifyStaff, async (req, res) => {
  try {
    const issues = await Issue.find({ assignedStaff: req.user.id })
      .sort({ createdAt: -1 })
      .populate("assignedDepartment", "name");

    res.json(issues);
  } catch (err) {
    console.error("STAFF ISSUES ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ===========================================================
   8️⃣ Staff: Pending + In Progress
=========================================================== */
router.get("/staff/pending", verifyToken, verifyStaff, async (req, res) => {
  try {
    const issues = await Issue.find({
      assignedStaff: req.user.id,
      status: { $in: ["Pending", "In Progress"] },
    }).sort({ createdAt: -1 });

    res.json(issues);
  } catch (err) {
    console.error("STAFF PENDING ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ===========================================================
   9️⃣ Staff: Solved Issues
=========================================================== */
router.get("/staff/solved", verifyToken, verifyStaff, async (req, res) => {
  try {
    const issues = await Issue.find({
      assignedStaff: req.user.id,
      status: "Resolved",
    }).sort({ resolvedAt: -1 });

    res.json(issues);
  } catch (err) {
    console.error("STAFF SOLVED ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ===========================================================
   Staff: Mark Issue In Progress (assigns to current staff if unassigned)
=========================================================== */
router.patch("/staff/status/:id", verifyToken, verifyStaff, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue not found" });

    // If issue already assigned to another staff
    if (issue.assignedStaff && issue.assignedStaff.toString() !== req.user.id) {
      return res.status(403).json({ message: "This issue is already assigned to another staff" });
    }

    // Assign this staff if unassigned
    if (!issue.assignedStaff) {
      issue.assignedStaff = req.user.id;
    }

    issue.status = "In Progress";
    issue.staffAcceptedAt = new Date();
    await issue.save();

    res.json({ message: "Issue marked In Progress", issue });
  } catch (err) {
    console.error("MARK IN PROGRESS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ===========================================================
   Staff: Resolve Issue (with proof images)
   - uses uploadProof middleware
   - only the assigned staff can resolve
=========================================================== */
router.patch(
  "/staff/resolve/:id",
  verifyToken,
  verifyStaff,
  uploadProof,
  async (req, res) => {
    try {
      const issue = await Issue.findById(req.params.id);

      if (!issue) return res.status(404).json({ message: "Issue not found" });
      // console.log("Current User ID:", req.user.id);
      // console.log("Issue Assigned Staff ID:", issue.assignedStaff ? issue.assignedStaff.toString() : "NULL");
      // Only assigned staff can resolve
      if (!issue.assignedStaff || issue.assignedStaff.toString() !== req.user.id.toString()) {
        return res.status(403).json({ message: "This issue is not assigned to you" });
      }

      // collect uploaded files safely
      const files = Array.isArray(req.files) ? req.files : [];
      const proofImages = files.map((f) => f.filename);

      // update
      issue.status = "Resolved";
      issue.resolutionMessage = req.body.resolutionMessage || "";
      issue.resolvedAt = new Date();
      issue.resolvedBy = req.user.id;

      if (proofImages.length > 0) {
        // ensure resolutionImages is an array
        issue.resolutionImages = Array.isArray(issue.resolutionImages) ? issue.resolutionImages.concat(proofImages) : proofImages;
      }

      await issue.save();

      res.json({ message: "Issue resolved successfully", issue });
    } catch (err) {
      console.error("Resolve ERR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

/* ===========================================================
   🔟 Admin: Update Issue Status (generic admin patch)
=========================================================== */
router.patch("/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { status, priority, resolutionMessage } = req.body;

    const updateData = {};
    if (status) updateData.status = status;
    if (priority) updateData.priority = priority;
    if (resolutionMessage) updateData.resolutionMessage = resolutionMessage;

    if (status === "Resolved") {
      updateData.resolvedAt = new Date();
      updateData.resolvedBy = req.user.name;
    }

    const updated = await Issue.findByIdAndUpdate(req.params.id, updateData, { new: true });

    res.json({ message: "Issue updated", issue: updated });
  } catch (err) {
    console.error("UPDATE ISSUE ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/* ===========================================================
   1️⃣1️⃣ Admin: Delete Issue
=========================================================== */
router.delete("/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ error: "Issue not found" });

    // delete original images
    const images = Array.isArray(issue.imageUrl) ? issue.imageUrl : [];
    images.forEach((img) => {
      if (!img) return;
      const filePath = path.join(uploadDir, img);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (err) {
          console.warn("Failed deleting file:", filePath, err);
        }
      }
    });

    // delete resolution images, if any
    const rImages = Array.isArray(issue.resolutionImages) ? issue.resolutionImages : [];
    rImages.forEach((img) => {
      if (!img) return;
      const filePath = path.join(uploadDir, img);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (err) {
          console.warn("Failed deleting file:", filePath, err);
        }
      }
    });

    await Issue.findByIdAndDelete(req.params.id);

    res.json({ message: "Issue deleted" });
  } catch (err) {
    console.error("DELETE ISSUE ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
