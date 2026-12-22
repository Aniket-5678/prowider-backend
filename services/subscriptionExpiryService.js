
import Subscription from "../models/Subscription.js";
import Provider from "../models/Provider.js";

export const checkExpiredSubscriptions = async () => {
  try {
    const now = new Date();

    // Find subscriptions that have expired
    const expiredSubscriptions = await Subscription.find({
      status: "active",
      endDate: { $lte: now },
    }).select("provider");

    if (expiredSubscriptions.length === 0) {
      return {
        success: true,
        expiredCount: 0,
      };
    }

    // Mark expired subscriptions
    await Subscription.updateMany(
      {
        status: "active",
        endDate: { $lte: now },
      },
      {
        $set: {
          status: "expired",
        },
      }
    );

    // Get unique provider IDs
    const providerIds = [
      ...new Set(
        expiredSubscriptions.map((item) =>
          item.provider.toString()
        )
      ),
    ];

    // Check whether providers have another active subscription
    for (const providerId of providerIds) {
      const activeSubscription = await Subscription.exists({
        provider: providerId,
        status: "active",
        endDate: { $gt: now },
      });

      await Provider.findByIdAndUpdate(providerId, {
        subscriptionStatus: activeSubscription
          ? "active"
          : "inactive",
      });
    }

    console.log(
      `${expiredSubscriptions.length} subscriptions expired`
    );

    return {
      success: true,
      expiredCount: expiredSubscriptions.length,
    };
  } catch (error) {
    console.error("Subscription expiry error:", error);

    return {
      success: false,
      message: error.message,
    };
  }
};
