
import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    scheduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Schedule",
      default: null,
    },

    sessionType: {
      type: String,
      enum: ["task", "custom"],
      default: "task",
    },

    rescheduledFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      default: null,
    },

    status: {
      type: String,
      enum: [
        "not-started",
        "in-progress",
        "paused",
        "completed",
        "partially-completed",
        "interrupted",
        "missed",
        "rescheduled",
      ],
      default: "not-started",
    },

    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      default: null,
    },

    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },

    subject: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    // Planned start time
    startTime: {
      type: Date,
      required: true,
    },

    // Actual first start time
    actualStartTime: {
      type: Date,
      default: null,
    },

    // Current pause timestamp
    pausedAt: {
      type: Date,
      default: null,
    },

    // Timestamp when the current active interval began
    lastResumedAt: {
      type: Date,
      default: null,
    },

    // Actual completion/interruption time
    endTime: {
      type: Date,
      default: null,
    },

    plannedDuration: {
      type: Number,
      required: true,
      min: 1,
    },

    // Actual study time in minutes (can be fractional)
    actualDuration: {
      type: Number,
      default: 0,
      min: 0,
    },

    completedDuration: {
      type: Number,
      default: 0,
      min: 0,
    },

    remainingDuration: {
      type: Number,
      default: 0,
      min: 0,
    },

    interruptionCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { timestamps: true }
);

sessionSchema.pre("validate", function () {
  if (this.sessionType === "task" && !this.taskId) {
    this.invalidate(
      "taskId",
      "Task-based sessions require a taskId."
    );
  }

  if (this.sessionType === "custom" && !this.title?.trim()) {
    this.invalidate(
      "title",
      "Custom sessions require a title."
    );
  }
});

sessionSchema.index({ userId: 1, startTime: -1 });

const Session = mongoose.model("Session", sessionSchema);

export default Session;
