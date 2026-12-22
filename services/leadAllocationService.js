
import mongoose from "mongoose";

import Lead from "../models/Lead.js";
import Service from "../models/Service.js";
import Provider from "../models/Provider.js";
import LeadAssignment from "../models/LeadAssignment.js";
import Rotation from "../models/Rotation.js";

// Provider allocation rules
const allocationRules = {
  S1: {
    mandatory: ["P1"],
    optional: ["P2", "P3", "P4"],
    optionalCount: 2,
  },
  S2: {
    mandatory: ["P5"],
    optional: ["P6", "P7", "P8"],
    optionalCount: 2,
  },
  S3: {
    mandatory: ["P1", "P4"],
    optional: ["P2", "P3", "P5", "P6", "P7", "P8"],
    optionalCount: 1,
  },
};

// Current month
const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(
    now.getUTCMonth() + 1
  ).padStart(2, "0")}`;
};

// Allocate lead
export const allocateLead = async (leadId) => {
  const session = await mongoose.startSession();

  try {
    let allocationResult;

    await session.withTransaction(async () => {
      // Find lead
      const lead = await Lead.findById(leadId).session(session);

      if (!lead) {
        throw new Error("Lead not found");
      }

      // Prevent duplicate allocation
      if (lead.allocationStatus === "allocated") {
        allocationResult = {
          success: true,
          alreadyAllocated: true,
          message: "Lead is already allocated",
        };
        return;
      }

      // Find service
      const service = await Service.findById(lead.service).session(session);

      if (!service || !service.isActive) {
        throw new Error("Service not found or inactive");
      }

      const rule = allocationRules[service.code];

      if (!rule) {
        throw new Error("Allocation rule not configured");
      }

      // Fetch required providers
      const allCodes = [
        ...rule.mandatory,
        ...rule.optional,
      ];

      const providers = await Provider.find({
        providerCode: { $in: allCodes },
      }).session(session);

      const providerMap = new Map(
        providers.map((provider) => [
          provider.providerCode,
          provider,
        ])
      );

      const month = getCurrentMonth();

      // Check provider availability
      const isAvailable = (provider) => {
        if (!provider) return false;

        if (!provider.isActive) return false;

        if (provider.subscriptionStatus !== "active") {
          return false;
        }

        const supportsService = provider.services.some(
          (serviceId) =>
            serviceId.toString() === lead.service.toString()
        );

        if (!supportsService) return false;

        const currentCount =
          provider.quotaMonth === month
            ? provider.monthlyLeadCount
            : 0;

        return currentCount < provider.monthlyQuota;
      };

      // Validate mandatory providers
      const mandatoryProviders = rule.mandatory.map(
        (code) => providerMap.get(code)
      );

      if (!mandatoryProviders.every(isAvailable)) {
        throw new Error(
          "Mandatory provider is inactive, unavailable or quota exhausted"
        );
      }

      // Get or create rotation record
      let rotation = await Rotation.findOne({
        service: lead.service,
      }).session(session);

      if (!rotation) {
        [rotation] = await Rotation.create(
          [
            {
              service: lead.service,
              lastAssignedIndex: -1,
              totalAllocations: 0,
            },
          ],
          { session, ordered: true }
        );
      }

      // Check optional providers
      const availableOptional = rule.optional
        .map((code) => providerMap.get(code))
        .filter(isAvailable);

      if (availableOptional.length < rule.optionalCount) {
        throw new Error(
          "Not enough active providers with available quota"
        );
      }

      // Fair rotation selection
      const selectedOptional = [];
      const pool = rule.optional;

      const startIndex = rotation.lastAssignedIndex;
      let lastIndex = startIndex;

      for (
        let step = 1;
        step <= pool.length &&
        selectedOptional.length < rule.optionalCount;
        step++
      ) {
        const index =
          (startIndex + step + pool.length) % pool.length;

        const code = pool[index];
        const provider = providerMap.get(code);

        if (isAvailable(provider)) {
          selectedOptional.push(provider);
          lastIndex = index;
        }
      }

      if (selectedOptional.length !== rule.optionalCount) {
        throw new Error("Unable to select enough providers");
      }

      // Exactly 3 providers
      const selectedProviders = [
        ...mandatoryProviders,
        ...selectedOptional,
      ];

      if (selectedProviders.length !== 3) {
        throw new Error(
          "Allocation must contain exactly 3 providers"
        );
      }

      // Atomically reserve provider quota
      for (const provider of selectedProviders) {
        const quotaFilter = {
          _id: provider._id,
          isActive: true,
          subscriptionStatus: "active",
          services: lead.service,
          monthlyQuota: { $gt: 0 },
        };

        let quotaUpdate;

        if (provider.quotaMonth === month) {
          quotaUpdate = await Provider.updateOne(
            {
              ...quotaFilter,
              monthlyLeadCount: {
                $lt: provider.monthlyQuota,
              },
            },
            {
              $inc: {
                monthlyLeadCount: 1,
              },
            },
            { session }
          );
        } else {
          quotaUpdate = await Provider.updateOne(
            quotaFilter,
            {
              $set: {
                quotaMonth: month,
                monthlyLeadCount: 1,
              },
            },
            { session }
          );
        }

        if (quotaUpdate.modifiedCount !== 1) {
          throw new Error(
            `Quota unavailable for provider ${provider.providerCode}`
          );
        }
      }

      // Create assignments
      const assignments = selectedProviders.map((provider) => ({
        lead: lead._id,
        provider: provider._id,
        status: "assigned",
      }));

      await LeadAssignment.create(assignments, {
        session,
        ordered: true,
      });

      // Update rotation
      rotation.lastAssignedIndex = lastIndex;
      rotation.totalAllocations += 1;

      await rotation.save({ session });

      // Update lead status
      lead.allocationStatus = "allocated";
      lead.allocationReason = null;

      await lead.save({ session });

      allocationResult = {
        success: true,
        providerCodes: selectedProviders.map(
          (provider) => provider.providerCode
        ),
      };
    });

    return allocationResult;
  } catch (error) {
    console.error("Lead allocation failed:", error.message);

    // Preserve already allocated leads
    const currentLead = await Lead.findById(leadId);

    if (currentLead && currentLead.allocationStatus !== "allocated") {
      await Lead.findByIdAndUpdate(leadId, {
        $set: {
          allocationStatus: "pending",
          allocationReason: error.message,
        },
      });
    }

    return {
      success: false,
      message: error.message,
    };
  } finally {
    await session.endSession();
  }
};
