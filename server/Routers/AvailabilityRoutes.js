
import express from "express";

import {
  createAvailability,
  getAvailability,
  updateAvailability,
} from '../controller/ZenController/AvailabilityController.js'

import { AuthMiddleware } from "../middleware/Authmiddleware.js";

const AvailabilityRoutes = express.Router();

// All availability routes require authentication
AvailabilityRoutes.use(AuthMiddleware);

// Create availability
AvailabilityRoutes.post("/", createAvailability);

// Get availability
AvailabilityRoutes.get("/", getAvailability);

// Update availability
AvailabilityRoutes.patch("/", updateAvailability);

export default AvailabilityRoutes;
