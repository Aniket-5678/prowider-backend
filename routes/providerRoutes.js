
import express from "express";

import {
  createProvider,
  getAllProviders,
  getProviderById,
  updateProvider,
  toggleProviderStatus,
  deleteProvider,
} from "../controllers/providerController.js";

const router = express.Router();

router.post("/", createProvider);
router.get("/", getAllProviders);
router.get("/:id", getProviderById);
router.put("/:id", updateProvider);
router.patch("/:id/status", toggleProviderStatus);
router.delete("/:id", deleteProvider);

export default router;
