
import mongoose from "mongoose";

const notificationDeliverySchema = new mongoose.Schema(
    {
        notificationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Notification",
            required: true,
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        channel: {
            type: String,
            enum: ["inapp", "email", "browser"],
            required: true,
        },

        status: {
            type: String,
            enum: ["pending", "processing", "sent", "failed", "skipped"],
            default: "pending",
        },
        sentAt: {
            type: Date,
            default: null,
        },

        retryCount: {
            type: Number,
            default: 0,
            min: 0,
        },

        lastError: {
            type: String,
            default: null,
        },

        nextRetryAt: {
            type: Date,
            default: null,
        },

        idempotencyKey: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// One delivery record per notification per channel
notificationDeliverySchema.index(
    { notificationId: 1, channel: 1 },
    { unique: true }
);

// Prevent duplicate delivery events for a channel
notificationDeliverySchema.index(
    { idempotencyKey: 1, channel: 1 },
    { unique: true }
);

// Find pending or failed deliveries efficiently
notificationDeliverySchema.index({
    status: 1,
    nextRetryAt: 1,
});

const NotificationDelivery = mongoose.model(
    "NotificationDelivery",
    notificationDeliverySchema
);

export default NotificationDelivery;
