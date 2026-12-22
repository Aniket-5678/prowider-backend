
import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "./db/db.js";
import Service from "./models/Service.js";
import Provider from "./models/Provider.js";
import Rotation from "./models/Rotation.js";

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();

    // 1. Create Services
    const serviceData = [
      {
        name: "Packers and Movers",
        code: "S1",
        description: "Home and office relocation services",
      },
      {
        name: "Cleaning Services",
        code: "S2",
        description: "Professional cleaning services",
      },
      {
        name: "Painting Services",
        code: "S3",
        description: "Home and office painting services",
      },
    ];

    const services = {};

    for (const item of serviceData) {
      services[item.code] = await Service.findOneAndUpdate(
        { code: item.code },
        { $set: item },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    // 2. Create Providers
    const providerData = [
      { name: "Provider 1", providerCode: "P1", services: ["S1", "S3"] },
      { name: "Provider 2", providerCode: "P2", services: ["S1", "S3"] },
      { name: "Provider 3", providerCode: "P3", services: ["S1", "S3"] },
      { name: "Provider 4", providerCode: "P4", services: ["S1", "S3"] },
      { name: "Provider 5", providerCode: "P5", services: ["S2", "S3"] },
      { name: "Provider 6", providerCode: "P6", services: ["S2", "S3"] },
      { name: "Provider 7", providerCode: "P7", services: ["S2", "S3"] },
      { name: "Provider 8", providerCode: "P8", services: ["S2", "S3"] },
    ];

    for (const item of providerData) {
      const serviceIds = item.services.map(
        (code) => services[code]._id
      );

      await Provider.findOneAndUpdate(
        { providerCode: item.providerCode },
        {
          $setOnInsert: {
            name: item.name,
            providerCode: item.providerCode,
            services: serviceIds,
            monthlyQuota: 10,
            monthlyLeadCount: 0,
            quotaMonth: "",
            isActive: true,
            subscriptionStatus: "active",
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    // 3. Create Rotation Records
    for (const service of Object.values(services)) {
      await Rotation.findOneAndUpdate(
        { service: service._id },
        {
          $setOnInsert: {
            service: service._id,
            lastAssignedIndex: -1,
            totalAllocations: 0,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    console.log("Seed data inserted successfully!");
    console.log("3 Services and 8 Providers are ready.");

  } catch (error) {
    console.error("Seed error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedData();
