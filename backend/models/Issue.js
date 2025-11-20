const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema(
  {
    /* --------------------------------------------------
        Citizen Details
    -------------------------------------------------- */
    citizenId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    citizenName: String,
    citizenPhone: String,

    /* --------------------------------------------------
        Issue Details
    -------------------------------------------------- */
    issueType: { type: String, required: true },
    description: String,
    priority: { type: String, default: "Medium" },

    status: {
      type: String,
      enum: ["Pending", "In Progress", "Resolved"],
      default: "Pending",
    },

    /* --------------------------------------------------
        Original Images (Citizen uploaded)
    -------------------------------------------------- */
    imageUrl: [String],

    /* --------------------------------------------------
        Geo Location
    -------------------------------------------------- */
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true },
    },

    /* --------------------------------------------------
        Assignment Flow
        Admin → DeptHead → Staff
    -------------------------------------------------- */

    // Admin assigns department
    assignedDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      default: null,
    },

    // Auto fetched dept head of selected department
    assignedDeptHead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Dept Head assigns staff
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // When admin assigns department
    assignedAt: Date,

    // When department head assigns staff → staff accepts
    staffAcceptedAt: Date,

    /* --------------------------------------------------
        Resolution Details (Staff)
    -------------------------------------------------- */
    resolvedAt: Date,
    resolvedBy: String,
    resolutionMessage: String,

    // Multiple solved images (proof)
    resolutionImages: [String],
  },
  { timestamps: true }
);

issueSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Issue", issueSchema);
