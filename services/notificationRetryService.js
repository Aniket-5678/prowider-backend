
import Notification from "../models/Notification.js";

const MAX_ATTEMPTS = 3;
const RETRY_INTERVAL_MS = 60 * 1000;

// Process pending notifications
export const processPendingNotifications = async () => {
  try {
    const now = new Date();

    const notifications = await Notification.find({
      status: "pending",
      nextRetryAt: { $lte: now },
      attempts: { $lt: MAX_ATTEMPTS },
    }).limit(50);

    for (const notification of notifications) {
      try {
        // Mark in-app notification as delivered
        const updated = await Notification.findOneAndUpdate(
          {
            _id: notification._id,
            status: "pending",
            attempts: notification.attempts,
          },
          {
            $set: {
              status: "sent",
              lastError: null,
              nextRetryAt: null,
            },
            $inc: {
              attempts: 1,
            },
          },
          { new: true }
        );

        if (updated) {
          console.log(
            `Notification processed: ${updated._id}`
          );
        }
      } catch (error) {
        const nextAttempt = notification.attempts + 1;

        await Notification.findByIdAndUpdate(notification._id, {
          $set: {
            status:
              nextAttempt >= MAX_ATTEMPTS ? "failed" : "pending",
            attempts: nextAttempt,
            lastError: error.message,
            nextRetryAt:
              nextAttempt >= MAX_ATTEMPTS
                ? null
                : new Date(Date.now() + RETRY_INTERVAL_MS),
          },
        });

        console.error(
          "Notification processing failed:",
          error.message
        );
      }
    }
  } catch (error) {
    console.error("Notification retry scheduler error:", error.message);
  }
};
