
import webpush from "web-push";

import PushSubscription from "../models/PushSubscription.js";
import NotificationDelivery from "../models/NotificationDelivery.js";
import Notification from "../models/Notification.js";

// Validate backend environment variables.
const vapidSubject = process.env.VAPID_SUBJECT;
const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

if (!vapidSubject || !vapidPublicKey || !vapidPrivateKey) {
  throw new Error(
    "Missing VAPID configuration. Check backend environment variables."
  );
}

// Configure Web Push.
webpush.setVapidDetails(
  vapidSubject,
  vapidPublicKey,
  vapidPrivateKey
);

const MAX_RETRIES = 3;

const getRetryDelay = (retryCount) => {
  const delays = [1, 5, 15];
  return delays[Math.min(retryCount, delays.length - 1)];
};

export const sendBrowserNotification = async (deliveryId) => {
  // Atomically claim the delivery.
  const delivery = await NotificationDelivery.findOneAndUpdate(
    {
      _id: deliveryId,
      channel: "browser",
      status: "pending",
    },
    {
      $set: {
        status: "processing",
      },
    },
    {
      new: true,
    }
  );

  if (!delivery) {
    return {
      success: false,
      message: "Delivery is not pending or is already processing.",
    };
  }

  try {
    // Find notification data.
    const notification = await Notification.findById(
      delivery.notificationId
    );

    if (!notification) {
      throw new Error("Notification not found.");
    }

    // Get all registered devices for this user.
    const subscriptions = await PushSubscription.find({
      userId: delivery.userId,
    });

    if (!subscriptions.length) {
      await NotificationDelivery.updateOne(
        {
          _id: delivery._id,
          status: "processing",
        },
        {
          $set: {
            status: "skipped",
            lastError: "No registered browser subscriptions.",
            nextRetryAt: null,
          },
        }
      );

      return {
        success: false,
        message: "No browser subscriptions found.",
      };
    }

    const payload = JSON.stringify({
      title: notification.title,
      body: notification.message,
      url: notification.actionUrl || "/",
      notificationId: notification._id.toString(),
    });

    // Send notification to all registered devices.
    const results = await Promise.allSettled(
      subscriptions.map(async (subscription) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: subscription.keys,
            },
            payload
          );

          await PushSubscription.updateOne(
            {
              _id: subscription._id,
            },
            {
              $set: {
                lastUsedAt: new Date(),
              },
            }
          );

          return true;
        } catch (error) {
          // Remove expired subscriptions.
          if (
            error.statusCode === 404 ||
            error.statusCode === 410
          ) {
            await PushSubscription.deleteOne({
              _id: subscription._id,
            });
          }

          throw error;
        }
      })
    );

    const successful = results.filter(
      (result) => result.status === "fulfilled"
    ).length;

    const failed = results.length - successful;

    // At least one device received the push request.
    if (successful > 0) {
      await NotificationDelivery.updateOne(
        {
          _id: delivery._id,
          status: "processing",
        },
        {
          $set: {
            status: "sent",
            sentAt: new Date(),
            lastError:
              failed > 0
                ? `${failed} device(s) failed.`
                : null,
            nextRetryAt: null,
          },
        }
      );

      return {
        success: true,
        successfulDevices: successful,
        failedDevices: failed,
        totalDevices: subscriptions.length,
      };
    }

    throw new Error(
      "Browser notification failed on all registered devices."
    );
  } catch (error) {
    console.error("Browser notification error:", error);

    const retryCount = (delivery.retryCount || 0) + 1;
    const shouldRetry = retryCount < MAX_RETRIES;

    const delayMinutes = getRetryDelay(
      delivery.retryCount || 0
    );

    await NotificationDelivery.updateOne(
      {
        _id: delivery._id,
        status: "processing",
      },
      {
        $set: {
          retryCount,
          status: shouldRetry ? "pending" : "failed",
          lastError: error.message,
          nextRetryAt: shouldRetry
            ? new Date(
                Date.now() + delayMinutes * 60 * 1000
              )
            : null,
        },
      }
    );

    return {
      success: false,
      error: error.message,
      retryScheduled: shouldRetry,
      retryCount,
    };
  }
};
