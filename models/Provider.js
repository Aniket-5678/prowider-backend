
import mongoose from "mongoose";

const providerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    providerCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    services: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Service",
        required: true,
      },
    ],

    monthlyQuota: {
      type: Number,
      default: 10,
      min: 0,
    },

    monthlyLeadCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    quotaMonth: {
      type: String,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    subscriptionStatus: {
      type: String,
      enum: ["active", "pending", "inactive"],
      default: "active",
    },
  },
  {
    timestamps: true,
  }
);

providerSchema.index({ isActive: 1, services: 1 });

const Provider = mongoose.model("Provider", providerSchema);

export default Provider;
