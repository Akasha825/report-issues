const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    // Optional but helpful for faster queries
    head: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    // Optional, future-proofing
    description: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

// Prevent duplicate names (case-insensitive)
departmentSchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model("Department", departmentSchema);
