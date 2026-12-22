
import express from "express";

import {
  createLead,
  getAllLeads,
  getLeadById,
} from "../controllers/leadController.js";

const router = express.Router();

router.post("/", createLead);
router.get("/", getAllLeads);
router.get("/:id", getLeadById);

export default router;
