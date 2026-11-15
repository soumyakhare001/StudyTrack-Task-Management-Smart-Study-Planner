
import express from "express";

import { AuthMiddleware } from "../middleware/Authmiddleware.js";

import {
  createCustomSession,
} from "../controller/ZenController/CustomSessionController.js";

import {
  startSession,
  pauseSession,
  resumeSession,
  completeSession,
  interruptSession,
} from "../controller/ZenController/SessionLifecycleController.js";

const ZenSessionRoutes = express.Router();

ZenSessionRoutes.use(AuthMiddleware);

// Create a custom session
ZenSessionRoutes.post("/", createCustomSession);

// Session lifecycle
ZenSessionRoutes.patch("/:sessionId/start", startSession);
ZenSessionRoutes.patch("/:sessionId/pause", pauseSession);
ZenSessionRoutes.patch("/:sessionId/resume", resumeSession);
ZenSessionRoutes.patch("/:sessionId/complete", completeSession);
ZenSessionRoutes.patch("/:sessionId/interrupt", interruptSession);

export default ZenSessionRoutes;
