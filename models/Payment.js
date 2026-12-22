
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      default: "INR",
    },

    paymentReference: {
      type: String,
      required: true,
      unique: true,
    },

    razorpayOrderId: {
      type: String,
      unique: true,
      sparse: true,
    },

    razorpayPaymentId: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["pending", "success", "failed"],
      default: "pending",
    },

    webhookEventId: {
      type: String,
      default: null,
    },

    webhookProcessedAt: {
      type: Date,
      default: null,
    },

    failureReason: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ provider: 1, createdAt: -1 });

paymentSchema.index(
  { webhookEventId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      webhookEventId: { $type: "string" },
    },
  }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
