import mongoose from "mongoose";

const zenTaskDetailsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },

    estimatedDuration: {
      type: Number,
      required: true,
      min: 1,
    },

    remainingDuration: {
      type: Number,
      required: true,
      min: 0,
    },

    completedDuration: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

zenTaskDetailsSchema.index(
  { userId: 1, taskId: 1 },
  { unique: true }
);

const ZenTaskDetails = mongoose.model(
  "ZenTaskDetails",
  zenTaskDetailsSchema
);

export default ZenTaskDetails;