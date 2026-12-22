
import mongoose from "mongoose";
import Provider from "../models/Provider.js";
import Service from "../models/Service.js";

// Create Provider
export const createProvider = async (req, res) => {
  try {
    const {
      name,
      providerCode,
      services,
      monthlyQuota = 10,
    } = req.body;

    if (!name || !providerCode || !Array.isArray(services) || services.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Name, provider code and services are required",
      });
    }

    const existingProvider = await Provider.findOne({
      providerCode: providerCode.trim().toUpperCase(),
    });

    if (existingProvider) {
      return res.status(409).json({
        success: false,
        message: "Provider code already exists",
      });
    }

    if (!Number.isInteger(monthlyQuota) || monthlyQuota < 0) {
      return res.status(400).json({
        success: false,
        message: "Monthly quota must be a non-negative integer",
      });
    }

    const uniqueServiceIds = [...new Set(services)];

    const validIds = uniqueServiceIds.every((id) =>
      mongoose.isValidObjectId(id)
    );

    if (!validIds) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID",
      });
    }

    const foundServices = await Service.find({
      _id: { $in: uniqueServiceIds },
      isActive: true,
    });

    if (foundServices.length !== uniqueServiceIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more services are invalid or inactive",
      });
    }

    const provider = await Provider.create({
      name,
      providerCode,
      services: uniqueServiceIds,
      monthlyQuota,
      monthlyLeadCount: 0,
      isActive: true,
      subscriptionStatus: "active",
    });

    res.status(201).json({
      success: true,
      message: "Provider created successfully",
      data: provider,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All Providers
export const getAllProviders = async (req, res) => {
  try {
    const providers = await Provider.find()
      .populate("services", "name code")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: providers.length,
      data: providers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Provider By ID
export const getProviderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid provider ID",
      });
    }

    const provider = await Provider.findById(id)
      .populate("services", "name code");

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Provider not found",
      });
    }

    res.status(200).json({
      success: true,
      data: provider,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update Provider
export const updateProvider = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, services, monthlyQuota } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid provider ID",
      });
    }

    const provider = await Provider.findById(id);

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Provider not found",
      });
    }

    if (name !== undefined) provider.name = name;

    if (monthlyQuota !== undefined) {
      if (!Number.isInteger(monthlyQuota) || monthlyQuota < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid monthly quota",
        });
      }

      provider.monthlyQuota = monthlyQuota;
    }

    if (services !== undefined) {
      if (!Array.isArray(services) || services.length === 0) {
        return res.status(400).json({
          success: false,
          message: "At least one service is required",
        });
      }

      const uniqueServiceIds = [...new Set(services)];

      if (!uniqueServiceIds.every((serviceId) =>
        mongoose.isValidObjectId(serviceId)
      )) {
        return res.status(400).json({
          success: false,
          message: "Invalid service ID",
        });
      }

      const foundServices = await Service.find({
        _id: { $in: uniqueServiceIds },
        isActive: true,
      });

      if (foundServices.length !== uniqueServiceIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more services are invalid or inactive",
        });
      }

      provider.services = uniqueServiceIds;
    }

    await provider.save();

    res.status(200).json({
      success: true,
      message: "Provider updated successfully",
      data: provider,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Activate / Deactivate Provider
export const toggleProviderStatus = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid provider ID",
      });
    }

    const provider = await Provider.findById(id);

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Provider not found",
      });
    }

    provider.isActive = !provider.isActive;
    await provider.save();

    res.status(200).json({
      success: true,
      message: `Provider ${provider.isActive ? "activated" : "deactivated"} successfully`,
      data: provider,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete Provider
export const deleteProvider = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid provider ID",
      });
    }

    const provider = await Provider.findById(id);

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Provider not found",
      });
    }

    // Keep historical assignments and payments intact.
    provider.isActive = false;
    await provider.save();

    res.status(200).json({
      success: true,
      message: "Provider deactivated instead of permanently deleted",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
