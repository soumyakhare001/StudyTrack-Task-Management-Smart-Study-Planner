
import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Unique identifier for preventing duplicate notifications
    eventKey: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: [
        "session-reminder",
        "session-start",
        "session-checkin",
        "session-interrupted",
        "session-completed",
        "inactivity-warning",
        "account-deletion-warning",
        "system",
      ],
      required: true,
    },

    priority: {
      type: String,
      enum: ["low", "normal", "high", "critical"],
      default: "normal",
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    relatedSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      default: null,
    },

    relatedScheduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Schedule",
      default: null,
    },

    read: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },

    actionUrl: {
      type: String,
      default: null,
    },

    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Fetch a user's unread notifications efficiently
notificationSchema.index({
  userId: 1,
  read: 1,
  createdAt: -1,
});

// Fetch notifications in chronological order
notificationSchema.index({
  userId: 1,
  createdAt: -1,
});

// Prevent duplicate notifications for the same event
notificationSchema.index(
  {
    userId: 1,
    eventKey: 1,
  },
  {
    unique: true,
  }
);

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;
