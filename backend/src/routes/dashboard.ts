import { Router } from "express";
import { createSummary, showDashboard, showResponses, showSummary } from "../controllers/dashboard.js";


export const router = Router();

router.get("/", showDashboard);
router.get("/summary", showSummary);
router.post("/summary", createSummary);
router.get("/responses", showResponses);