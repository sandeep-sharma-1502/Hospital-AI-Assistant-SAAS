import { Router } from "express";
import * as analyticsController from "../controllers/analytics.controller";

const router = Router();

router.get("/dashboard", analyticsController.getDashboardStats);

export default router;
