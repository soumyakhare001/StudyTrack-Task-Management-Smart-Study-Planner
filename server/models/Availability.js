import mongoose from "mongoose";

const availabilitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },

    dailyStudyGoal: {
      type: Number,
      required: true,
      min: 1,
      max: 24,
      default: 6,
    },

    preferredSessionDuration: {
      type: Number,
      default: 60,
      min: 15,
      max: 180,
    },

    breakDuration: {
      type: Number,
      default: 10,
      min: 0,
      max: 60,
    },

    availability: [
      {
        day: {
          type: String,
          enum: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
          required: true,
        },

        startTime: {
          type: String,
          required: true,
        },

        endTime: {
          type: String,
          required: true,
        },
      },
    ],
  },
  { timestamps: true }
);

const Availability = mongoose.model(
  "Availability",
  availabilitySchema
);

export default Availability;