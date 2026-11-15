
import mongoose from "mongoose";
import Session from "../../models/Session.js";
import Schedule from "../../models/Schedule.js";
import Availability from "../../models/Availability.js";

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

const addDays = (dateKey, amount) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(
    Date.UTC(year, month - 1, day + amount)
  ).toISOString().slice(0, 10);
};

const getWeekday = (dateKey) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  return [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ][new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
};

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

const getAvailabilityWindows = (dateKey, availability) => {
  const weekday = getWeekday(dateKey);

  return availability.availability
    .filter(
      (slot) =>
        slot.day === weekday &&
        /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(slot.startTime) &&
        /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(slot.endTime) &&
        slot.startTime < slot.endTime
    )
    .map((slot) => ({
      start: zonedDateTimeToDate(
        dateKey,
        slot.startTime,
        availability.timezone
      ),
      end: zonedDateTimeToDate(
        dateKey,
        slot.endTime,
        availability.timezone
      ),
    }))
    .sort((a, b) => a.start - b.start);
};

// Find the earliest free slot that fits the complete session.
const findAvailableSlot = ({
  duration,
  windows,
  occupied,
  breakDuration,
  now,
}) => {
  const durationMs = duration * 60000;
  const breakMs = breakDuration * 60000;

  for (const window of windows) {
    let cursor = new Date(
      Math.max(window.start.getTime(), now.getTime())
    );

    const conflicts = occupied
      .filter(
        (item) =>
          item.start < window.end &&
          item.end > window.start
      )
      .sort((a, b) => a.start - b.start);

    for (const conflict of conflicts) {
      const proposedEnd = new Date(cursor.getTime() + durationMs);

      if (proposedEnd <= conflict.start) {
        return {
          startTime: cursor,
          endTime: proposedEnd,
        };
      }

      if (cursor < conflict.end) {
        cursor = new Date(conflict.end.getTime() + breakMs);
      }
    }

    const proposedEnd = new Date(cursor.getTime() + durationMs);

    if (proposedEnd <= window.end) {
      return {
        startTime: cursor,
        endTime: proposedEnd,
      };
    }
  }

  return null;
};


// GET: Find unfinished sessions from the previous calendar day.
export const getCarryForwardSessions = async (req, res) => {
  try {
    const availability = await Availability.findOne({
      userId: req.userId,
    });

    if (!availability) {
      return res.status(404).json({
        success: false,
        message: "Please configure your availability first.",
      });
    }

    const timezone = availability.timezone || "Asia/Kolkata";
    const todayKey = getDateKey(new Date(), timezone);
    const yesterdayKey = addDays(todayKey, -1);

    const startOfYesterday = zonedDateTimeToDate(
      yesterdayKey,
      "00:00",
      timezone
    );

    const startOfToday = zonedDateTimeToDate(
      todayKey,
      "00:00",
      timezone
    );

    const sessions = await Session.find({
      userId: req.userId,
      startTime: {
        $gte: startOfYesterday,
        $lt: startOfToday,
      },
      status: {
        $in: ["not-started", "in-progress"],
      },
    })
      .sort({ startTime: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      date: todayKey,
      total: sessions.length,
      sessions,
    });
  } catch (error) {
    console.error("Get carry-forward sessions error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch unfinished sessions.",
    });
  }
};


// POST: Carry selected sessions forward after user approval.
export const carryForwardSessions = async (req, res) => {
  let mongoSession;

  try {
    const { sessionIds } = req.body;

    if (
      !Array.isArray(sessionIds) ||
      sessionIds.length === 0 ||
      sessionIds.length > 20 ||
      !sessionIds.every((id) => mongoose.Types.ObjectId.isValid(id)) ||
      new Set(sessionIds).size !== sessionIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid session IDs.",
      });
    }

    const availability = await Availability.findOne({
      userId: req.userId,
    }).lean();

    if (!availability) {
      return res.status(404).json({
        success: false,
        message: "Please configure your availability first.",
      });
    }

    const timezone = availability.timezone || "Asia/Kolkata";
    const now = new Date();
    const todayKey = getDateKey(now, timezone);
    const yesterdayKey = addDays(todayKey, -1);

    const startOfYesterday = zonedDateTimeToDate(
      yesterdayKey,
      "00:00",
      timezone
    );

    const startOfToday = zonedDateTimeToDate(
      todayKey,
      "00:00",
      timezone
    );

    const windows = getAvailabilityWindows(
      todayKey,
      availability
    );

    if (windows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "You have no study availability today.",
      });
    }

    mongoSession = await mongoose.startSession();

    let createdSessions = [];
    let skippedSessions = [];

    await mongoSession.withTransaction(async () => {
      // Recheck eligibility inside the transaction.
      const originals = await Session.find({
        _id: { $in: sessionIds },
        userId: req.userId,
        startTime: {
          $gte: startOfYesterday,
          $lt: startOfToday,
        },
        status: {
          $in: ["not-started", "in-progress"],
        },
      }).session(mongoSession);

      if (originals.length !== sessionIds.length) {
        const error = new Error(
          "Some sessions are no longer eligible. Refresh and try again."
        );
        error.statusCode = 409;
        throw error;
      }

      let schedule = await Schedule.findOne({
        userId: req.userId,
        date: startOfToday,
      }).session(mongoSession);

      if (!schedule) {
        schedule = new Schedule({
          userId: req.userId,
          date: startOfToday,
          title: "My Study Schedule",
          sessions: [],
          totalPlannedDuration: 0,
          status: "active",
        });
      }

      // Include existing scheduled sessions and sessions
      // already planned for today when checking overlaps.
      const existingToday = await Session.find({
        userId: req.userId,
        startTime: {
          $gte: startOfToday,
        },
        status: {
          $in: ["not-started", "in-progress"],
        },
      }).session(mongoSession);

      const occupied = existingToday.map((item) => ({
        start: new Date(item.startTime),
        end: new Date(
          item.endTime ||
          new Date(
            item.startTime.getTime() +
            item.plannedDuration * 60000
          )
        ),
      }));

      // Also include embedded schedule sessions.
      for (const item of schedule.sessions) {
        if (!item.startTime || !item.endTime) continue;

        occupied.push({
          start: new Date(item.startTime),
          end: new Date(item.endTime),
        });
      }

      const newDocuments = [];

      for (const original of originals) {
        const slot = findAvailableSlot({
          duration: original.plannedDuration,
          windows,
          occupied,
          breakDuration: availability.breakDuration || 0,
          now,
        });

        if (!slot) {
          skippedSessions.push({
            sessionId: original._id,
            title: original.title || "Study session",
            reason: "No available time slot today.",
          });
          continue;
        }

        const newDocument = {
          userId: req.userId,
          scheduleId: schedule._id,
          sessionType: original.sessionType,
          taskId: original.taskId,
          title: original.title,
          subject: original.subject,
          rescheduledFrom: original._id,
          status: "not-started",
          startTime: slot.startTime,
          endTime: slot.endTime,
          plannedDuration: original.plannedDuration,
          actualDuration: 0,
          interruptionCount: 0,
          notes: original.notes,
        };

        newDocuments.push(newDocument);

        occupied.push({
          start: slot.startTime,
          end: slot.endTime,
        });

        // Preserve original history, but mark it rescheduled.
        original.status = "rescheduled";
        await original.save({ session: mongoSession });

        // Update its original embedded schedule entry if present.
        if (original.scheduleId) {
          const oldSchedule = await Schedule.findOne({
            _id: original.scheduleId,
            userId: req.userId,
          }).session(mongoSession);

          if (oldSchedule) {
            const oldEmbedded = oldSchedule.sessions.find(
              (item) =>
                item.sessionId?.toString() === original._id.toString() ||
                (
                  item.taskId?.toString() === original.taskId?.toString() &&
                  new Date(item.startTime).getTime() ===
                    new Date(original.startTime).getTime()
                )
            );

            if (oldEmbedded) {
              oldEmbedded.status = "rescheduled";
              await oldSchedule.save({ session: mongoSession });
            }
          }
        }
      }

      if (newDocuments.length > 0) {
        const inserted = await Session.insertMany(newDocuments, {
          session: mongoSession,
        });

        for (const item of inserted) {
          schedule.sessions.push({
            sessionId: item._id,
            sessionType: item.sessionType,
            taskId: item.taskId,
            title: item.title,
            subject: item.subject,
            rescheduledFrom: item.rescheduledFrom,
            startTime: item.startTime,
            endTime: item.endTime,
            plannedDuration: item.plannedDuration,
            status: "scheduled",
          });
        }

        schedule.totalPlannedDuration =
          schedule.sessions.reduce(
            (total, item) => total + item.plannedDuration,
            0
          );

        schedule.status = "active";

        await schedule.save({ session: mongoSession });

        createdSessions = inserted;
      }
    });

    return res.status(200).json({
      success: true,
      message: "Carry-forward request processed.",
      carriedForward: createdSessions.length,
      skipped: skippedSessions,
      sessions: createdSessions,
    });
  } catch (error) {
    console.error("Carry forward error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to carry forward sessions.",
    });
  } finally {
    if (mongoSession) {
      await mongoSession.endSession();
    }
  }
};
