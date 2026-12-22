
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import http from "http";
import { Server } from "socket.io";

import connectDB from "./db/db.js";

import serviceRoutes from "./routes/serviceRoutes.js";
import providerRoutes from "./routes/providerRoutes.js";
import leadRoutes from "./routes/leadRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";


import {
  checkExpiredSubscriptions,
} from "./services/subscriptionExpiryService.js";

import {
  processPendingNotifications,
} from "./services/notificationRetryService.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  },
});

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "https://checkout.razorpay.com",
        ],
        scriptSrcElem: [
          "'self'",
          "https://checkout.razorpay.com",
        ],
        frameSrc: [
          "'self'",
          "https://api.razorpay.com",
          "https://checkout.razorpay.com",
        ],
        connectSrc: [
          "'self'",
          "https://api.razorpay.com",
          "https://checkout.razorpay.com",
        ],
        imgSrc: ["'self'", "data:", "https:"],
        styleSrc: ["'self'", "'unsafe-inline'"],
      },
    },
  })
);

app.use(cors());

app.use(
  "/api/payments/webhook",
  express.raw({ type: "application/json" })
);

app.use(express.json());
app.use(express.static("public"));

app.set("io", io);

app.use("/api/services", serviceRoutes);
app.use("/api/providers", providerRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/notifications", notificationRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Prowider API is running successfully",
  });
});

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// Scheduler intervals
let expiryInterval;
let notificationInterval;

const startServer = async () => {
  try {
    await connectDB();

    // Initial subscription expiry check
    const initialCheck = await checkExpiredSubscriptions();

    if (!initialCheck.success) {
      console.error(
        "Initial subscription expiry check failed:",
        initialCheck.message
      );
    }

    // Initial pending notification processing
    await processPendingNotifications();

    // Subscription expiry: every 5 minutes
    expiryInterval = setInterval(async () => {
      try {
        const result = await checkExpiredSubscriptions();

        if (!result.success) {
          console.error(
            "Subscription expiry check failed:",
            result.message
          );
        }
      } catch (error) {
        console.error("Expiry scheduler error:", error.message);
      }
    }, 5 * 60 * 1000);

    // Notification processing: every 30 seconds
    notificationInterval = setInterval(async () => {
      await processPendingNotifications();
    }, 30 * 1000);

    const PORT = process.env.PORT || 8000;

    server.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log("MongoDB connected successfully");
      console.log("Socket.IO is ready");
      console.log("Subscription expiry scheduler started");
      console.log("Notification retry scheduler started");
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);

    if (expiryInterval) clearInterval(expiryInterval);
    if (notificationInterval) clearInterval(notificationInterval);

    process.exit(1);
  }
};

// Graceful shutdown
const shutdown = () => {
  if (expiryInterval) clearInterval(expiryInterval);
  if (notificationInterval) clearInterval(notificationInterval);

  server.close(() => {
    console.log("Server closed successfully");
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
