
import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    mobileNumber: {
      type: String,
      required: true,
      trim: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    allocationStatus: {
      type: String,
      enum: ["pending", "allocated", "failed"],
      default: "pending",
    },

    allocationReason: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Same mobile number cannot submit the same service twice.
leadSchema.index(
  { mobileNumber: 1, service: 1 },
  { unique: true }
);

const Lead = mongoose.model("Lead", leadSchema);

export default Lead;
