
import express from "express";

import {
  createPaymentOrder,
  getAllPayments,
  verifyPayment,
} from "../controllers/paymentController.js";

const router = express.Router();
router.get("/", getAllPayments);
router.post("/create-order", createPaymentOrder);
router.post("/verify", verifyPayment);

export default router;
