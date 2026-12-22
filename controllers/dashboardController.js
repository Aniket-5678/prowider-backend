
import Lead from "../models/Lead.js";
import Provider from "../models/Provider.js";

export const getDashboardStats = async (req, res) => {
  try {
    const currentMonth = new Date().toISOString().slice(0, 7);

    const [
      totalLeads,
      allocatedLeads,
      pendingLeads,
      failedLeads,
      totalProviders,
      activeProviders,
      inactiveProviders,
      providers,
    ] = await Promise.all([
      Lead.countDocuments(),
      Lead.countDocuments({ allocationStatus: "allocated" }),
      Lead.countDocuments({ allocationStatus: "pending" }),
      Lead.countDocuments({ allocationStatus: "failed" }),
      Provider.countDocuments(),
      Provider.countDocuments({ isActive: true }),
      Provider.countDocuments({ isActive: false }),
      Provider.find()
        .populate("services", "name code")
        .sort({ providerCode: 1 }),
    ]);

    const providerStats = providers.map((provider) => {
      const usedQuota =
        provider.quotaMonth === currentMonth
          ? provider.monthlyLeadCount
          : 0;

      return {
        _id: provider._id,
        name: provider.name,
        providerCode: provider.providerCode,
        isActive: provider.isActive,
        subscriptionStatus: provider.subscriptionStatus,
        monthlyQuota: provider.monthlyQuota,
        usedQuota,
        remainingQuota: Math.max(
          provider.monthlyQuota - usedQuota,
          0
        ),
        services: provider.services,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        leads: {
          total: totalLeads,
          allocated: allocatedLeads,
          pending: pendingLeads,
          failed: failedLeads,
        },
        providers: {
          total: totalProviders,
          active: activeProviders,
          inactive: inactiveProviders,
        },
        providerStats,
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics",
    });
  }
};
