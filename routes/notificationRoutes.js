
import express from "express";

import {
  getNotifications,
  getAdminNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  markAllAdminNotificationsRead,
} from "../controllers/notificationController.js";

const router = express.Router();

// Admin notification routes
router.get("/admin", getAdminNotifications);
router.patch("/admin/read-all", markAllAdminNotificationsRead);

// Provider notification routes
router.get("/", getNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch("/:id/read", markNotificationRead);

export default router;
