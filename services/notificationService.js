
import Lead from "../models/Lead.js";
import LeadAssignment from "../models/LeadAssignment.js";
import Notification from "../models/Notification.js";

export const createLeadNotifications = async (leadId, io) => {
  const maxAttempts = 3;

  try {
    const lead = await Lead.findById(leadId);

    if (!lead) {
      throw new Error("Lead not found");
    }

    const assignments = await LeadAssignment.find({
      lead: leadId,
    }).populate("provider", "name providerCode");

    if (assignments.length !== 3) {
      throw new Error("Exactly 3 provider assignments are required");
    }

    // Create notifications as pending first
    const operations = assignments.map((assignment) => ({
      updateOne: {
        filter: {
          lead: leadId,
          provider: assignment.provider._id,
        },
        update: {
          $setOnInsert: {
            lead: leadId,
            provider: assignment.provider._id,
            title: "New Lead Assigned",
            message: `A new enquiry from ${lead.customerName} in ${lead.city} has been assigned to ${assignment.provider.name}.`,
            isRead: false,
            status: "pending",
            attempts: 0,
            nextRetryAt: new Date(),
          },
        },
        upsert: true,
      },
    }));

    // Retry database operation up to 3 times
    let saved = false;
    let lastError;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await Notification.bulkWrite(operations, {
          ordered: false,
        });

        saved = true;
        break;
      } catch (error) {
        lastError = error;
        console.error(
          `Notification save attempt ${attempt} failed:`,
          error.message
        );

        if (attempt < maxAttempts) {
          await new Promise((resolve) =>
            setTimeout(resolve, attempt * 1000)
          );
        }
      }
    }

    if (!saved) {
      throw lastError || new Error("Unable to save notifications");
    }

    // Notify connected dashboard clients
    if (io) {
      io.emit("notification:new", {
        leadId,
        message: "A new lead has been assigned.",
      });
    }

    return {
      success: true,
      count: operations.length,
      status: "pending",
    };
  } catch (error) {
    console.error("Notification service error:", error.message);

    return {
      success: false,
      message: error.message,
    };
  }
};
