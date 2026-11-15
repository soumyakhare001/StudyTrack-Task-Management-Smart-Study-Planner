
import mongoose from "mongoose";

const scheduleSessionSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      default: null,
    },

    sessionType: {
      type: String,
      enum: ["task", "custom"],
      default: "task",
    },

    title: {
      type: String,
      trim: true,
      default: "",
    },

    subject: {
      type: String,
      trim: true,
      default: "",
    },

    rescheduledFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      default: null,
    },

    startTime: {
      type: Date,
      required: true,
    },

    endTime: {
      type: Date,
      required: true,
    },

    plannedDuration: {
      type: Number,
      required: true,
      min: 1,
    },

    status: {
      type: String,
      enum: [
        "scheduled",
        "in-progress",
        "completed",
        "partially-completed",
        "missed",
        "rescheduled",
      ],
      default: "scheduled",
    },
  },
  { _id: true }
);

const scheduleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      default: "My Study Schedule",
      trim: true,
    },

    date: {
      type: Date,
      required: true,
    },

    sessions: [scheduleSessionSchema],

    totalPlannedDuration: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ["draft", "active", "completed"],
      default: "draft",
    },
  },
  { timestamps: true }
);

scheduleSchema.index({ userId: 1, date: 1 });

const Schedule = mongoose.model("Schedule", scheduleSchema);

export default Schedule;
