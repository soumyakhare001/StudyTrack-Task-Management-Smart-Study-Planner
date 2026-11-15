
import mongoose from "mongoose";

const pushSubscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    endpoint: {
      type: String,
      required: true,
      trim: true,
    },

    keys: {
      p256dh: {
        type: String,
        required: true,
      },

      auth: {
        type: String,
        required: true,
      },
    },

    deviceName: {
      type: String,
      trim: true,
      default: "Unknown device",
    },

    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// One browser subscription endpoint must be stored only once.
pushSubscriptionSchema.index(
  { endpoint: 1 },
  { unique: true }
);

// Find all registered devices belonging to a user.
pushSubscriptionSchema.index({
  userId: 1,
  createdAt: -1,
});

const PushSubscription = mongoose.model(
  "PushSubscription",
  pushSubscriptionSchema
);

export default PushSubscription;
