
import mongoose from "mongoose";

import Notification from "../models/Notification.js";
import NotificationDelivery from "../models/NotificationDelivery.js";
import NotificationPreferences from "../models/NotificationPreferences.js";
import PushSubscription from "../models/PushSubscription.js";

// Map notification types to the user's preference settings.
const notificationPreferenceMap = {
  "session-reminder": "sessionReminder",
  "session-start": "sessionReminder",
  "session-checkin": "sessionCheckIn",
  "session-interrupted": "interruptionReminder",
  "session-completed": "completionNotification",
  "inactivity-warning": "inactivityWarning",
  "account-deletion-warning": "inactivityWarning",
};

// Only high and critical notifications qualify for email.
const importantPriorities = ["high", "critical"];

export const createNotification = async ({
  userId,
  eventKey,
  type,
  title,
  message,
  priority = "normal",
  relatedSessionId = null,
  relatedScheduleId = null,
  actionUrl = null,
  expiresAt = null,
}) => {
  // 1. Validate input.
  if (!userId || !eventKey || !type || !title || !message) {
    throw new Error("Missing required notification details.");
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw new Error("Invalid userId.");
  }

  if (
    relatedSessionId &&
    !mongoose.isValidObjectId(relatedSessionId)
  ) {
    throw new Error("Invalid relatedSessionId.");
  }

  if (
    relatedScheduleId &&
    !mongoose.isValidObjectId(relatedScheduleId)
  ) {
    throw new Error("Invalid relatedScheduleId.");
  }

  // 2. Get or create notification preferences.
  const preferences = await NotificationPreferences.findOneAndUpdate(
    { userId },
    {
      $setOnInsert: { userId },
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    }
  );

  // 3. Check whether this notification type is enabled.
  const preferenceKey = notificationPreferenceMap[type];

  if (
    preferenceKey &&
    preferences.reminderTypes[preferenceKey] === false
  ) {
    return {
      skipped: true,
      reason: "This notification type is disabled by the user.",
    };
  }

  // 4. Create or retrieve the notification.
  const notification = await Notification.findOneAndUpdate(
    { userId, eventKey },
    {
      $setOnInsert: {
        userId,
        eventKey,
        type,
        title,
        message,
        priority,
        relatedSessionId,
        relatedScheduleId,
        actionUrl,
        expiresAt,
      },
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    }
  );

  // 5. Decide which channels should receive it.
  const selectedChannels = [];

  if (preferences.channels.inApp) {
    selectedChannels.push("inapp");
  }

  const isImportant = importantPriorities.includes(priority);

  if (
    preferences.channels.email &&
    preferences.emailPolicy === "important" &&
    isImportant
  ) {
    selectedChannels.push("email");
  }

  // Browser push requires at least one registered subscription.
  if (preferences.channels.browser) {
    const hasSubscription = await PushSubscription.exists({
      userId,
    });

    if (hasSubscription) {
      selectedChannels.push("browser");
    }
  }

  // 6. Create one delivery record per selected channel.
  const deliveries = [];

  for (const channel of selectedChannels) {
    const deliveryStatus =
      channel === "inapp" ? "sent" : "pending";

    const delivery = await NotificationDelivery.findOneAndUpdate(
      {
        notificationId: notification._id,
        channel,
      },
      {
        $setOnInsert: {
          notificationId: notification._id,
          userId,
          channel,
          status: deliveryStatus,
          sentAt: channel === "inapp" ? new Date() : null,
          idempotencyKey: `${userId}:${eventKey}`,
        },
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
        runValidators: true,
      }
    );

    deliveries.push(delivery);
  }

  return {
    skipped: false,
    notification,
    deliveries,
  };
};
