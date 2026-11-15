
import express from "express";

import {
  savePushSubscription,
  removePushSubscription,
} from "../controller/NotificationController/PushSubscriptionController.js";

import { AuthMiddleware } from "../middleware/AuthMiddleware.js";
import { sendTestNotification } from "../controller/NotificationController/TestNotificationController.js";
const router = express.Router();

router.post(
  "/push/subscribe",
  AuthMiddleware,
  savePushSubscription
);

router.delete(
  "/push/unsubscribe",
  AuthMiddleware,
  removePushSubscription
);
router.post("/test", AuthMiddleware, sendTestNotification);

export default router;
