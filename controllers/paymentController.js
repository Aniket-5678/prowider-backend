import Subscription from "../models/Subscription.js";
import crypto from "crypto";
import razorpayInstance from "../config/razorpay.js";
import Provider from "../models/Provider.js";
import Payment from "../models/Payment.js";

export const createPaymentOrder = async (req, res) => {
  try {
  const { providerId } = req.body;
const amount = 499;

  if (!providerId) {
  return res.status(400).json({
    success: false,
    message: "Provider ID is required",
  });
    }

    const provider = await Provider.findById(providerId);

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Provider not found",
      });
    }

    const paymentReference = `PAY-${crypto.randomUUID()}`;

    const order = await razorpayInstance.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: paymentReference,
    });

    const payment = await Payment.create({
      provider: provider._id,
      amount,
      currency: "INR",
      paymentReference,
      razorpayOrderId: order.id,
      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Payment order created successfully",
      data: {
        paymentId: payment._id,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
      },
    });
  } catch (error) {
    console.error("Create payment order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create payment order",
    });
  }
};


// Verify Razorpay Payment and Activate Subscription
export const verifyPayment = async (req, res) => {
  let session;

  try {
    session = await Payment.startSession();

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body || {};

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are required",
      });
    }

    // Find payment using Razorpay Order ID
    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    // Verify Razorpay Signature
    const expectedSignature = crypto
      .createHmac(
        "sha256",
        process.env.RAZORPAY_KEY_SECRET
      )
      .update(
        `${razorpay_order_id}|${razorpay_payment_id}`
      )
      .digest("hex");

    const signaturesMatch =
      typeof razorpay_signature === "string" &&
      expectedSignature.length === razorpay_signature.length &&
      crypto.timingSafeEqual(
        Buffer.from(expectedSignature, "utf8"),
        Buffer.from(razorpay_signature, "utf8")
      );

    if (!signaturesMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    let alreadyProcessed = false;

    await session.withTransaction(async () => {
      const currentPayment = await Payment.findById(
        payment._id
      ).session(session);

      if (!currentPayment) {
        throw new Error("Payment record not found");
      }

      // Prevent duplicate subscription activation
      if (currentPayment.status === "success") {
        if (
          currentPayment.razorpayPaymentId !==
          razorpay_payment_id
        ) {
          throw new Error("Payment ID mismatch");
        }

        alreadyProcessed = true;
        return;
      }

      // Prevent one Razorpay Payment ID being reused
      const duplicatePayment = await Payment.findOne({
        razorpayPaymentId: razorpay_payment_id,
        _id: { $ne: currentPayment._id },
      }).session(session);

      if (duplicatePayment) {
        throw new Error("This payment ID is already used");
      }

    // Update payment
currentPayment.razorpayPaymentId = razorpay_payment_id;
currentPayment.status = "success";

await currentPayment.save({ session });

// Find currently active subscription
const now = new Date();

const existingSubscription = await Subscription.findOne({
  provider: currentPayment.provider,
  status: "active",
  endDate: { $gt: now },
})
  .sort({ endDate: -1 })
  .session(session);

// Renewal starts after existing expiry date
const startDate = existingSubscription
  ? new Date(existingSubscription.endDate)
  : now;

const endDate = new Date(startDate);
endDate.setDate(endDate.getDate() + 30);

// Create a separate subscription for this payment
await Subscription.create(
  [
    {
      provider: currentPayment.provider,
      payment: currentPayment._id,
      planName: "Monthly",
      amount: currentPayment.amount,
      currency: currentPayment.currency,
      durationDays: 30,
      startDate,
      endDate,
      status: "active",
    },
  ],
  { session }
);

// Activate provider subscription
await Provider.findByIdAndUpdate(
  currentPayment.provider,
  {
    subscriptionStatus: "active",
  },
  { session }
);
    });

    return res.status(200).json({
      success: true,
      message: alreadyProcessed
        ? "Payment already processed"
        : "Payment verified and subscription activated successfully",
    });

  } catch (error) {
    console.error("Payment verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Payment verification failed",
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};



export const getAllPayments = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));

    const filter = {};

    if (["pending", "success", "failed"].includes(status)) {
      filter.status = status;
    }

    if (search?.trim()) {
      const providers = await Provider.find({
        name: { $regex: search.trim(), $options: "i" },
      }).select("_id");

      filter.$or = [
        { paymentReference: { $regex: search.trim(), $options: "i" } },
        { razorpayOrderId: { $regex: search.trim(), $options: "i" } },
        { razorpayPaymentId: { $regex: search.trim(), $options: "i" } },
        { provider: { $in: providers.map((p) => p._id) } },
      ];
    }

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate("provider", "name providerCode subscriptionStatus")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageLimit)
        .limit(pageLimit)
        .lean(),

      Payment.countDocuments(filter),
    ]);

    const paymentIds = payments.map((payment) => payment._id);

    const subscriptions = await Subscription.find({
      payment: { $in: paymentIds },
    }).lean();

    const subscriptionMap = new Map(
      subscriptions.map((subscription) => [
        subscription.payment.toString(),
        subscription,
      ])
    );

    const data = payments.map((payment) => ({
      ...payment,
      subscription:
        subscriptionMap.get(payment._id.toString()) || null,
    }));

    return res.status(200).json({
      success: true,
      total,
      currentPage,
      totalPages: Math.ceil(total / pageLimit),
      data,
    });
  } catch (error) {
    console.error("Get payments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch payments",
    });
  }
};

