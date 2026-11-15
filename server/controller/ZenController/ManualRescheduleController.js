
import mongoose from "mongoose";
import Session from "../../models/Session.js";
import Schedule from "../../models/Schedule.js";
import Availability from "../../models/Availability.js";

// Get date in the user's timezone.
const getDateKey = (date, timezone) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// Convert a local date and time into a UTC Date.
const zonedDateTimeToDate = (dateKey, time, timezone) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);

  const target = Date.UTC(year, month - 1, day, hours, minutes);
  let timestamp = target;

  for (let i = 0; i < 4; i++) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(timestamp));

    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value])
    );

    const represented = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute)
    );

    timestamp += target - represented;
  }

  return new Date(timestamp);
};

// Calculate session end time.
const calculateEndTime = (startTime, duration) => {
  return new Date(
    new Date(startTime).getTime() + Number(duration) * 60000
  );
};

// Check whether two sessions overlap.
const isOverlapping = (
  firstStart,
  firstEnd,
  secondStart,
  secondEnd
) => {
  return (
    new Date(firstStart) < new Date(secondEnd) &&
    new Date(firstEnd) > new Date(secondStart)
  );
};

export const manualRescheduleSession = async (req, res) => {
  let mongoSession;

  try {
    const { sessionId } = req.params;
    const { startTime } = req.body;

    // Validate session ID.
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid session ID.",
      });
    }

    // Validate selected start time.
    if (!startTime) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid start time.",
      });
    }

    const newStart = new Date(startTime);

    if (Number.isNaN(newStart.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid start time.",
      });
    }

    // Find original session.
    const original = await Session.findOne({
      _id: sessionId,
      userId: req.userId,
    });

    if (!original) {
      return res.status(404).json({
        success: false,
        message: "Session not found.",
      });
    }

    if (original.status !== "not-started") {
      return res.status(400).json({
        success: false,
        message:
          "Only sessions that have not started can be rescheduled.",
      });
    }

    // Availability is optional.
    // We only use its timezone if it exists.
    // Its configured working hours are NOT enforced.
    const availability = await Availability.findOne({
      userId: req.userId,
    })
      .select("timezone")
      .lean();

    const timezone = availability?.timezone || "Asia/Kolkata";

    // FUTURE DATE AND TIME VALIDATION.
    const now = new Date();

    const selectedDateKey = getDateKey(newStart, timezone);
    const todayDateKey = getDateKey(now, timezone);

    if (selectedDateKey < todayDateKey || newStart <= now) {
      return res.status(400).json({
        success: false,
        message: "Please select a future date and time.",
      });
    }

    // Calculate new session end time.
    const durationMs = original.plannedDuration * 60000;

    const newEnd = new Date(
      newStart.getTime() + durationMs
    );

    // TRANSACTION STARTS.
    mongoSession = await mongoose.startSession();

    let createdSession;

    await mongoSession.withTransaction(async () => {
      // Recheck original session inside transaction.
      const currentOriginal = await Session.findOne({
        _id: sessionId,
        userId: req.userId,
        status: "not-started",
      }).session(mongoSession);

      if (!currentOriginal) {
        const error = new Error(
          "This session is no longer eligible for rescheduling."
        );

        error.statusCode = 409;
        throw error;
      }

      // Check other standalone sessions for conflicts.
      // Paused sessions are also considered occupied.
      const occupied = await Session.find({
        userId: req.userId,
        _id: { $ne: currentOriginal._id },
        status: {
          $in: ["not-started", "in-progress", "paused"],
        },
        startTime: { $lt: newEnd },
      }).session(mongoSession);

      const standaloneConflict = occupied.some((item) => {
        const itemStart = new Date(item.startTime);

        const itemEnd = item.endTime
          ? new Date(item.endTime)
          : calculateEndTime(
              item.startTime,
              item.plannedDuration
            );

        return isOverlapping(
          itemStart,
          itemEnd,
          newStart,
          newEnd
        );
      });

      if (standaloneConflict) {
        const error = new Error(
          "Another session already occupies this time. Please choose a different time."
        );

        error.statusCode = 409;
        throw error;
      }

      // Find or create schedule for selected date.
      const scheduleDate = zonedDateTimeToDate(
        selectedDateKey,
        "00:00",
        timezone
      );

      let schedule = await Schedule.findOne({
        userId: req.userId,
        date: scheduleDate,
      }).session(mongoSession);

      if (!schedule) {
        schedule = new Schedule({
          userId: req.userId,
          date: scheduleDate,
          title: "My Study Schedule",
          sessions: [],
          status: "active",
        });
      }

      // Check embedded sessions for conflicts.
      const embeddedConflict = schedule.sessions.some((item) => {
        // Ignore completed and rescheduled entries.
        if (
          item.status === "completed" ||
          item.status === "rescheduled"
        ) {
          return false;
        }

        // Ignore the original session being moved.
        if (
          item.sessionId?.toString() ===
          currentOriginal._id.toString()
        ) {
          return false;
        }

        // Only active scheduled entries occupy a slot.
        if (
          !["scheduled", "not-started", "in-progress", "paused"].includes(
            item.status
          )
        ) {
          return false;
        }

        const itemStart = new Date(item.startTime);

        const itemEnd = item.endTime
          ? new Date(item.endTime)
          : calculateEndTime(
              item.startTime,
              item.plannedDuration
            );

        return isOverlapping(
          itemStart,
          itemEnd,
          newStart,
          newEnd
        );
      });

      if (embeddedConflict) {
        const error = new Error(
          "Another scheduled session already occupies this time."
        );

        error.statusCode = 409;
        throw error;
      }

      // Mark old standalone session as rescheduled.
      currentOriginal.status = "rescheduled";

      await currentOriginal.save({
        session: mongoSession,
      });

      // Update original embedded entry, if available.
      if (currentOriginal.scheduleId) {
        const oldSchedule = await Schedule.findOne({
          _id: currentOriginal.scheduleId,
          userId: req.userId,
        }).session(mongoSession);

        if (oldSchedule) {
          const oldEntry = oldSchedule.sessions.find(
            (item) =>
              item.sessionId?.toString() ===
              currentOriginal._id.toString()
          );

          if (oldEntry) {
            oldEntry.status = "rescheduled";

            oldSchedule.totalPlannedDuration =
              oldSchedule.sessions.reduce(
                (total, item) =>
                  total + (Number(item.plannedDuration) || 0),
                0
              );

            await oldSchedule.save({
              session: mongoSession,
            });
          }
        }
      }

      // Create new standalone session.
      const documents = await Session.create(
        [
          {
            userId: req.userId,
            scheduleId: schedule._id,
            sessionType: currentOriginal.sessionType,
            taskId: currentOriginal.taskId,
            title: currentOriginal.title,
            subject: currentOriginal.subject,
            notes: currentOriginal.notes,
            rescheduledFrom: currentOriginal._id,
            status: "not-started",
            startTime: newStart,
            endTime: newEnd,
            plannedDuration: currentOriginal.plannedDuration,
            remainingDuration: currentOriginal.plannedDuration,
            completedDuration: 0,
          },
        ],
        { session: mongoSession }
      );

      createdSession = documents[0];

      // Add new session to selected schedule.
      schedule.sessions.push({
        sessionId: createdSession._id,
        sessionType: createdSession.sessionType,
        taskId: createdSession.taskId,
        title: createdSession.title,
        subject: createdSession.subject,
        rescheduledFrom: currentOriginal._id,
        startTime: newStart,
        endTime: newEnd,
        plannedDuration: createdSession.plannedDuration,
        status: "scheduled",
      });

      schedule.totalPlannedDuration =
        schedule.sessions.reduce(
          (total, item) =>
            total + (Number(item.plannedDuration) || 0),
          0
        );

      schedule.status = "active";

      await schedule.save({
        session: mongoSession,
      });
    });

    return res.status(200).json({
      success: true,
      message: "Session rescheduled successfully.",
      session: createdSession,
    });
  } catch (error) {
    console.error("Manual reschedule error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message || "Unable to reschedule session.",
    });
  } finally {
    if (mongoSession) {
      await mongoSession.endSession();
    }
  }
};
