import express from "express";

import {
  generateSchedule,
  getSessions,
  getSchedule,
  startSession,
  completeSession,
  updateSession,
  deleteSession,
} from "../controller/ZenController/SchedulerController.js";
import { AuthMiddleware } from "../middleware/Authmiddleware.js";
import { getAnalytics } from "../controller/ZenController/AnalyticController.js";

import {
  getCarryForwardSessions,
  carryForwardSessions,
} from "../controller/ZenController/CarryForwardController.js";

import {
  manualRescheduleSession,
} from "../controller/ZenController/ManualRescheduleController.js";

const SchedulerRoutes = express.Router();

SchedulerRoutes.use(AuthMiddleware);

SchedulerRoutes.post("/generate", generateSchedule);

SchedulerRoutes.get("/sessions", getSessions);

SchedulerRoutes.get("/", getSchedule);

SchedulerRoutes.get("/carry-forward", getCarryForwardSessions);

SchedulerRoutes.post("/carry-forward", carryForwardSessions);

SchedulerRoutes.patch("/:sessionId/start", startSession);

SchedulerRoutes.patch("/:sessionId/complete", completeSession);

SchedulerRoutes.patch("/:sessionId", updateSession);

SchedulerRoutes.get("/analytics", getAnalytics);

SchedulerRoutes.patch(
  "/:sessionId/reschedule",
  manualRescheduleSession
);
SchedulerRoutes.delete("/:sessionId", deleteSession);
export default SchedulerRoutes;