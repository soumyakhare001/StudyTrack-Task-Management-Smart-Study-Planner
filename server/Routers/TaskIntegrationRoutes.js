import express from "express";

import {
  getZenTasks,
  createTaskDetails,
  updateTaskDetails,
} from "../controller/ZenController/TaskIntegrationController.js";

import { AuthMiddleware } from '../middleware/Authmiddleware.js'
const TaskIntegrationRoutes = express.Router();

// All task integration routes require authentication
TaskIntegrationRoutes.use(AuthMiddleware);

// Fetch pending StudyTrack tasks
TaskIntegrationRoutes.get("/", getZenTasks);

// Save estimated duration
TaskIntegrationRoutes.post("/:taskId/details", createTaskDetails);

// Update duration information
TaskIntegrationRoutes.patch("/:taskId/details", updateTaskDetails);

export default TaskIntegrationRoutes;