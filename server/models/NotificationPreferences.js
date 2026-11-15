
import mongoose from "mongoose";

const notificationPreferencesSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Which delivery channels the user wants
    channels: {
      inApp: {
        type: Boolean,
        default: true,
      },

      email: {
        type: Boolean,
        default: true,
      },

      browser: {
        type: Boolean,
        default: false,
      },
    },

    // Which notification types the user wants
    reminderTypes: {
      sessionReminder: {
        type: Boolean,
        default: true,
      },

      sessionCheckIn: {
        type: Boolean,
        default: true,
      },

      interruptionReminder: {
        type: Boolean,
        default: true,
      },

      completionNotification: {
        type: Boolean,
        default: true,
      },

      inactivityWarning: {
        type: Boolean,
        default: true,
      },
    },

    // Important notifications only by default
    emailPolicy: {
      type: String,
      enum: ["important", "custom"],
      default: "important",
    },

    // User-configurable session check-in delay
    checkInDelayMinutes: {
      type: Number,
      default: 10,
      min: 1,
      max: 120,
    },

    // Reminder before a scheduled session
    beforeSessionMinutes: {
      type: Number,
      default: 5,
      min: 0,
      max: 60,
    },

    // Do not disturb settings
    quietHours: {
      enabled: {
        type: Boolean,
        default: true,
      },

      start: {
        type: String,
        default: "22:00",
      },

      end: {
        type: String,
        default: "07:00",
      },
    },

    // Used to calculate quiet hours correctly
    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },
  },
  {
    timestamps: true,
  }
);

const NotificationPreferences = mongoose.model(
  "NotificationPreferences",
  notificationPreferencesSchema
);

export default NotificationPreferences;
