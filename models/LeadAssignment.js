
import mongoose from "mongoose";

const leadAssignmentSchema = new mongoose.Schema(
  {
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      required: true,
    },

    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },

    assignedAt: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ["assigned", "accepted", "rejected"],
      default: "assigned",
    },
  },
  {
    timestamps: true,
  }
);

// Same lead cannot be assigned to the same provider twice.
leadAssignmentSchema.index(
  { lead: 1, provider: 1 },
  { unique: true }
);

// Useful for provider dashboard queries.
leadAssignmentSchema.index({ provider: 1, assignedAt: -1 });

const LeadAssignment = mongoose.model(
  "LeadAssignment",
  leadAssignmentSchema
);

export default LeadAssignment;
