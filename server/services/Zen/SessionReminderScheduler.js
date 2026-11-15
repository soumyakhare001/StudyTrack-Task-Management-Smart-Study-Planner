
import Session from "../../models/Session.js";
import Notification from "../../models/Notification.js";
import NotificationDelivery from "../../models/NotificationDelivery.js";

import { createNotification } from "../NotificationService.js";
import { sendBrowserNotification } from "../PushNotificationService.js";

const CHECK_INTERVAL = 60 * 1000;
const REMINDER_MINUTES = 5;

let schedulerInterval = null;
let isChecking = false;

const sendDueReminder = async (session) => {
  const result = await createNotification({
    userId: session.userId,
    eventKey: `session:${session._id}:reminder-5-minutes`,
    type: "session-reminder",
    title: "Study session starting soon!",
    message: `Your ${
      session.title || session.subject || "study"
    } session starts in 5 minutes.`,
    priority: "normal",
    relatedSessionId: session._id,
    relatedScheduleId: session.scheduleId,
    actionUrl: "/zen",
  });

  if (result?.skipped || !result?.notification) {
    return;
  }

  // Find the pending browser delivery.
  const delivery = await NotificationDelivery.findOne({
    notificationId: result.notification._id,
    channel: "browser",
    status: "pending",
    $or: [
      { nextRetryAt: null },
      { nextRetryAt: { $lte: new Date() } },
    ],
  });

  if (delivery) {
    await sendBrowserNotification(delivery._id);
  }
};

const processDueRetries = async () => {
  const now = new Date();

  // Find pending session reminder deliveries ready for retry.
  const deliveries = await NotificationDelivery.find({
    channel: "browser",
    status: "pending",
    $or: [
      { nextRetryAt: null },
      { nextRetryAt: { $lte: now } },
    ],
  })
    .sort({ createdAt: 1 })
    .limit(20)
    .select("_id notificationId");

  for (const delivery of deliveries) {
    const notification = await Notification.findOne({
      _id: delivery.notificationId,
      type: "session-reminder",
    });

    if (!notification?.relatedSessionId) {
      continue;
    }

    // Retry only while the session is still upcoming.
    const session = await Session.findOne({
      _id: notification.relatedSessionId,
      status: "not-started",
      startTime: { $gt: now },
    }).select("_id");

    if (session) {
      await sendBrowserNotification(delivery._id);
    }
  }
};

export const checkUpcomingSessionReminders = async () => {
  if (isChecking) return;

  isChecking = true;

  try {
    const now = new Date();

    const fiveMinutesLater = new Date(
      now.getTime() + REMINDER_MINUTES * 60 * 1000
    );

    // Find all not-started sessions beginning within 5 minutes.
    const upcomingSessions = await Session.find({
      status: "not-started",
      startTime: {
        $gt: now,
        $lte: fiveMinutesLater,
      },
    }).select(
      "_id userId title subject startTime scheduleId"
    );

    for (const session of upcomingSessions) {
      await sendDueReminder(session);
    }

    await processDueRetries();

  } catch (error) {
    console.error(
      "Session reminder scheduler error:",
      error
    );
  } finally {
    isChecking = false;
  }
};

export const startSessionReminderScheduler = () => {
  if (schedulerInterval) return;

  console.log("Session reminder scheduler started.");

  // Initial check.
  checkUpcomingSessionReminders();

  // Check every minute.
  schedulerInterval = setInterval(
    checkUpcomingSessionReminders,
    CHECK_INTERVAL
  );
};
