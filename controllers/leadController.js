
import mongoose from "mongoose";
import Lead from "../models/Lead.js";
import Service from "../models/Service.js";
import LeadAssignment from "../models/LeadAssignment.js";
import { allocateLead } from "../services/leadAllocationService.js";
import { createLeadNotifications } from "../services/notificationService.js";

// Create Lead
export const createLead = async (req, res) => {
  try {
    const {
      customerName,
      mobileNumber,
      city,
      service,
      description,
    } = req.body;

    // Validate required fields
    if (
      !customerName ||
      !mobileNumber ||
      !city ||
      !service ||
      !description
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Validate mobile number
    if (!/^\d{10}$/.test(mobileNumber.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 10-digit mobile number",
      });
    }

    // Validate service ID
    if (!mongoose.isValidObjectId(service)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID",
      });
    }

    // Check active service
    const existingService = await Service.findOne({
      _id: service,
      isActive: true,
    });

    if (!existingService) {
      return res.status(404).json({
        success: false,
        message: "Service not found or inactive",
      });
    }

    // Create lead
    const lead = await Lead.create({
      customerName: customerName.trim(),
      mobileNumber: mobileNumber.trim(),
      city: city.trim(),
      service,
      description: description.trim(),
      allocationStatus: "pending",
    });

    // Automatically allocate providers
    const allocation = await allocateLead(lead._id);

    // Get Socket.IO instance
    const io = req.app.get("io");

    // Create notifications only after successful allocation
    let notificationResult = null;

    if (allocation.success && !allocation.alreadyAllocated) {
      try {
        notificationResult = await createLeadNotifications(
          lead._id,
          io
        );
      } catch (notificationError) {
        console.error(
          "Notification creation error:",
          notificationError.message
        );

        notificationResult = {
          success: false,
          message: notificationError.message,
        };
      }
    }

    // Fetch updated lead
    const updatedLead = await Lead.findById(lead._id)
      .populate("service", "name code");

    // Socket.IO real-time dashboard events
    if (io) {
      io.emit("lead:created", {
        lead: updatedLead,
        allocation,
      });

      io.emit("dashboard:refresh");
    }

    return res.status(201).json({
      success: true,
      message: "Lead created successfully",
      allocation,
      notifications: notificationResult,
      data: updatedLead,
    });

  } catch (error) {
    console.error("Create lead error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "You have already submitted an enquiry for this service",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All Leads
export const getAllLeads = async (req, res) => {
  try {
    const {
      search,
      service,
      status,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};

    // Service filter
    if (service) {
      if (!mongoose.isValidObjectId(service)) {
        return res.status(400).json({
          success: false,
          message: "Invalid service ID",
        });
      }

      filter.service = service;
    }

    // Allocation status filter
    if (status) {
      if (!["pending", "allocated", "failed"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid allocation status",
        });
      }

      filter.allocationStatus = status;
    }

    // Search filter
    if (search) {
      filter.$or = [
        {
          customerName: {
            $regex: search,
            $options: "i",
          },
        },
        {
          mobileNumber: {
            $regex: search,
            $options: "i",
          },
        },
        {
          city: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number(limit) || 10)
    );

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .populate("service", "name code")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize),

      Lead.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      total,
      currentPage,
      totalPages: Math.ceil(total / pageSize),
      data: leads,
    });

  } catch (error) {
    console.error("Get leads error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Lead By ID
export const getLeadById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lead ID",
      });
    }

    const lead = await Lead.findById(id)
      .populate("service", "name code");

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    const assignments = await LeadAssignment.find({
      lead: id,
    }).populate(
      "provider",
      "name providerCode monthlyQuota monthlyLeadCount"
    );

    return res.status(200).json({
      success: true,
      data: {
        ...lead.toObject(),
        assignments,
      },
    });

  } catch (error) {
    console.error("Get lead by ID error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
