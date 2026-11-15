import "dotenv/config";
import express from "express";
import { ConnectDb } from "./Config/ConnectDb.js";
import cors from "cors";
import { router } from "./Routers/Router.js";
import cookieParser from "cookie-parser";
import AvailabilityRoutes from "./Routers/AvailabilityRoutes.js";
import TaskIntegrationRoutes from "./Routers/TaskIntegrationRoutes.js";
import ZenSessionRoutes from "./Routers/ZenSessionRoutes.js";
import NotificationRoutes from "./Routers/NotificationRoutes.js";

const MAX_RETRIES = 3;
const BATCH_SIZE = 20;

// Escape dynamic content before inserting it into HTML.
const escapeHTML = (value = "") => {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
};

// Retry delays: 1 minute, 5 minutes, 15 minutes.
const getRetryDelay = (retryCount) => {
  const delays = [1, 5, 15];
  return delays[Math.min(retryCount, delays.length - 1)] * 60 * 1000;
};

const buildEmailHTML = (notification) => {
  const title = escapeHTML(notification.title);
  const message = escapeHTML(notification.message);

  const actionButton = notification.actionUrl
    ? `<p><a href="${escapeHTML(notification.actionUrl)}">Open StudyTrack</a></p>`
    : "";

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
      <h2>${title}</h2>
      <p>${message}</p>
      ${actionButton}
      <p style="color: #777; font-size: 12px;">
        This notification was sent by StudyTrack.
      </p>
    </div>
  `;
};

// Process one email delivery.
const processEmailDelivery = async (deliveryId) => {
  // Atomically claim the pending delivery.
  const delivery = await NotificationDelivery.findOneAndUpdate(
    {
      _id: deliveryId,
      channel: "email",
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

  // Another worker may already have claimed it.
  if (!delivery) {
    return;
  }

  try {
    const notification = await Notification.findById(
      delivery.notificationId
    );

    if (!notification) {
      throw new Error("Notification record not found.");
    }

    const user = await User.findById(delivery.userId).select("email");

    if (!user?.email) {
      throw new Error("User email address not found.");
    }

    const result = await sendEmail({
      to: user.email,
      subject: notification.title,
      html: buildEmailHTML(notification),
    });

    if (!result?.success) {
      throw new Error("Email service did not confirm delivery.");
    }

    await NotificationDelivery.updateOne(
      {
        _id: delivery._id,
        status: "processing",
      },
      {
        $set: {
          status: "sent",
          sentAt: new Date(),
          lastError: null,
          nextRetryAt: null,
        },
      }
    );

    return {
      success: true,
      deliveryId: delivery._id,
      messageId: result.messageId,
    };
  } catch (error) {
    const newRetryCount = delivery.retryCount + 1;

    const shouldRetry = newRetryCount < MAX_RETRIES;

    const update = {
      retryCount: newRetryCount,
      lastError: error.message,
      status: shouldRetry ? "pending" : "failed",
      nextRetryAt: shouldRetry
        ? new Date(Date.now() + getRetryDelay(delivery.retryCount))
        : null,
    };

    await NotificationDelivery.updateOne(
      {
        _id: delivery._id,
        status: "processing",
      },
      {
        $set: update,
      }
    );

    return {
      success: false,
      deliveryId: delivery._id,
      error: error.message,
      retryScheduled: shouldRetry,
    };
  }
};

// Process a batch of due email deliveries.
export const processPendingEmailDeliveries = async () => {
  const now = new Date();

  const pendingDeliveries = await NotificationDelivery.find({
    channel: "email",
    status: "pending",
    $or: [
      { nextRetryAt: null },
      { nextRetryAt: { $lte: now } },
    ],
  })
    .sort({ createdAt: 1 })
    .limit(BATCH_SIZE)
    .select("_id");

  const results = [];

  for (const delivery of pendingDeliveries) {
    const result = await processEmailDelivery(delivery._id);

    if (result) {
      results.push(result);
    }
  }

  return {
    processed: results.length,
    results,
  };
};
