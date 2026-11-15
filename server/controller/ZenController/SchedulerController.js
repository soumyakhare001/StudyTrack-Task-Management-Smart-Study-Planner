
import mongoose from "mongoose";

import { Task } from "../../models/TaskModel.js";
import ZenTaskDetails from "../../models/ZenTaskDetails.js";
import Availability from "../../models/Availability.js";
import Schedule from "../../models/Schedule.js";
import Session from "../../models/Session.js";

import { generateWeeklySchedule } from "../../services/Zen/SchedulerService.js";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

// Find embedded session using sessionId first,
// then fall back to taskId + startTime for older sessions.
const findEmbeddedSession = (schedule, session) => {
  if (!schedule || !session) return null;

  if (session._id) {
    const matchedById = schedule.sessions.find(
      (item) =>
        item.sessionId &&
        item.sessionId.toString() === session._id.toString()
    );

    if (matchedById) return matchedById;
  }

  if (session.sessionType === "task" && session.taskId) {
    return (
      schedule.sessions.find(
        (item) =>
          item.taskId &&
          item.taskId.toString() === session.taskId.toString() &&
          new Date(item.startTime).getTime() ===
            new Date(session.startTime).getTime()
      ) || null
    );
  }

  return null;
};

// Calculate planned end time.
const calculateEndTime = (startTime, duration) => {
  return new Date(
    new Date(startTime).getTime() + duration * 60000
  );
};

// Get a calendar date in the user's timezone.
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

// Add calendar days without depending on server timezone.
const addDays = (dateKey, amount) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(
    Date.UTC(year, month - 1, day + amount)
  )
    .toISOString()
    .slice(0, 10);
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

// Convert a local date and clock time into a UTC Date.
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

// Get tomorrow's configured availability windows.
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

// Find the earliest available slot that fits the complete duration.
const findAvailableSlot = ({
  duration,
  windows,
  occupied,
  breakDuration,
}) => {
  const durationMs = duration * 60000;
  const breakMs = breakDuration * 60000;

  for (const window of windows) {
    let cursor = new Date(window.start);

    const conflicts = occupied
      .filter(
        (item) =>
          item.start < window.end &&
          item.end > window.start
      )
      .sort((a, b) => a.start - b.start);

    for (const conflict of conflicts) {
      const proposedEnd = new Date(
        cursor.getTime() + durationMs
      );

      if (proposedEnd <= conflict.start) {
        return {
          startTime: cursor,
          endTime: proposedEnd,
        };
      }

      if (cursor < conflict.end) {
        cursor = new Date(
          conflict.end.getTime() + breakMs
        );
      }
    }

    const proposedEnd = new Date(
      cursor.getTime() + durationMs
    );

    if (proposedEnd <= window.end) {
      return {
        startTime: cursor,
        endTime: proposedEnd,
      };
    }
  }

  return null;
};

// --------------------------------------------------
// GENERATE WEEKLY SCHEDULE
// --------------------------------------------------

export const generateSchedule = async (req, res) => {
  try {
    const availability = await Availability.findOne({
      userId: req.userId,
    });

    if (!availability) {
      return res.status(404).json({
        message:
          "Please configure your availability before generating a schedule",
      });
    }

    const tasks = await Task.find({
      owner: req.userId,
      status: "pending",
    }).sort({ dueDate: 1 });

    const taskIds = tasks.map((task) => task._id);

    const details = await ZenTaskDetails.find({
      userId: req.userId,
      taskId: { $in: taskIds },
    });

    const detailsMap = new Map(
      details.map((item) => [item.taskId.toString(), item])
    );

    const tasksWithDetails = tasks.map((task) => ({
      ...task.toObject(),
      zenDetails: detailsMap.get(task._id.toString()) || null,
    }));

    const result = generateWeeklySchedule({
      tasks: tasksWithDetails,
      availability,
    });

    // Only delete pending task sessions originally generated
    // by the weekly scheduler. Carried-forward sessions remain.
    const replaceableSessions = await Session.find({
      userId: req.userId,
      status: "not-started",
      sessionType: "task",
      scheduleId: { $ne: null },
      rescheduledFrom: null,
    }).select("_id scheduleId taskId startTime");

    const scheduleIds = [
      ...new Set(
        replaceableSessions.map((session) =>
          session.scheduleId.toString()
        )
      ),
    ];

    // Remove replaceable sessions from their Schedule documents.
    for (const scheduleId of scheduleIds) {
      const existingSchedule = await Schedule.findOne({
        _id: scheduleId,
        userId: req.userId,
      });

      if (!existingSchedule) continue;

      existingSchedule.sessions =
        existingSchedule.sessions.filter((embeddedSession) => {
          const shouldRemove = replaceableSessions.some((session) => {
            return (
              session.scheduleId.toString() === scheduleId &&
              embeddedSession.taskId &&
              session.taskId &&
              session.taskId.toString() ===
                embeddedSession.taskId.toString() &&
              new Date(session.startTime).getTime() ===
                new Date(embeddedSession.startTime).getTime()
            );
          });

          return !shouldRemove;
        });

      existingSchedule.totalPlannedDuration =
        existingSchedule.sessions.reduce(
          (total, session) => total + session.plannedDuration,
          0
        );

      await existingSchedule.save();
    }

    // Delete corresponding standalone Session records.
    if (replaceableSessions.length > 0) {
      await Session.deleteMany({
        _id: {
          $in: replaceableSessions.map((session) => session._id),
        },
        userId: req.userId,
      });
    }

    // Save each generated day and its individual sessions.
    const savedSchedules = [];

    for (const generatedSchedule of result.schedules) {
      let schedule = await Schedule.findOne({
        userId: req.userId,
        date: generatedSchedule.date,
      });

      if (!schedule) {
        schedule = new Schedule({
          ...generatedSchedule,
          userId: req.userId,
        });
      } else {
        schedule.sessions.push(...generatedSchedule.sessions);

        schedule.totalPlannedDuration =
          schedule.sessions.reduce(
            (total, session) => total + session.plannedDuration,
            0
          );

        if (schedule.status === "completed") {
          schedule.status = "active";
        }
      }

      await schedule.save();

      // Create standalone Session records for tracking.
      const sessionDocuments = generatedSchedule.sessions.map(
        (session) => ({
          userId: req.userId,
          sessionType: "task",
          scheduleId: schedule._id,
          taskId: session.taskId,
          startTime: session.startTime,
          endTime: session.endTime,
          plannedDuration: session.plannedDuration,
          actualDuration: 0,
          completedDuration: 0,
          remainingDuration: session.plannedDuration,
          status: "not-started",
        })
      );

      if (sessionDocuments.length > 0) {
        const createdSessions = await Session.insertMany(
          sessionDocuments
        );

        // Link standalone sessions to their embedded schedule entries.
        for (const createdSession of createdSessions) {
          const embeddedSession = schedule.sessions.find(
            (item) =>
              item.taskId &&
              item.taskId.toString() ===
                createdSession.taskId.toString() &&
              new Date(item.startTime).getTime() ===
                new Date(createdSession.startTime).getTime()
          );

          if (embeddedSession) {
            embeddedSession.sessionId = createdSession._id;
          }
        }

        await schedule.save();
      }

      savedSchedules.push(schedule);
    }

    return res.status(200).json({
      message: "Weekly schedule generated successfully",
      schedules: savedSchedules,
      unscheduledTasks: result.unscheduledTasks,
      totalScheduledDays: result.totalScheduledDays,
      totalPlannedDuration: result.totalPlannedDuration,
    });
  } catch (error) {
    console.error("Generate schedule error:", error);

    return res.status(500).json({
      message: "Unable to generate weekly schedule",
    });
  }
};

// --------------------------------------------------
// GET SESSIONS
// --------------------------------------------------

export const getSessions = async (req, res) => {
  try {
    const sessions = await Session.find({
      userId: req.userId,
    })
      .sort({ startTime: 1 })
      .populate("scheduleId", "date title")
      .populate("taskId", "TaskTittle subject periority dueDate");

    return res.status(200).json({
      message: "Sessions fetched successfully",
      totalSessions: sessions.length,
      sessions,
    });
  } catch (error) {
    console.error("Get sessions error:", error);

    return res.status(500).json({
      message: "Unable to fetch sessions",
    });
  }
};

// --------------------------------------------------
// GET WEEKLY SCHEDULE
// --------------------------------------------------

export const getSchedule = async (req, res) => {
  try {
    const schedules = await Schedule.find({
      userId: req.userId,
    })
      .sort({ date: 1 })
      .populate("sessions.taskId", "TaskTittle subject periority dueDate");

    return res.status(200).json({
      message: "Schedules fetched successfully",
      totalSchedules: schedules.length,
      schedules,
    });
  } catch (error) {
    console.error("Get schedule error:", error);

    return res.status(500).json({
      message: "Unable to fetch schedules",
    });
  }
};

// --------------------------------------------------
// UPDATE SESSION
// --------------------------------------------------
export const updateSession = async (req, res) => {
  let mongoSession;

  try {
    const { sessionId } = req.params;
    const { title, subject, startTime, plannedDuration, notes } = req.body;

    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({
        message: "Invalid session ID",
      });
    }

    if (
      !startTime ||
      !Number.isFinite(Number(plannedDuration)) ||
      Number(plannedDuration) < 1
    ) {
      return res.status(400).json({
        message: "A valid start time and planned duration are required",
      });
    }

    const parsedStartTime = new Date(startTime);

    if (Number.isNaN(parsedStartTime.getTime())) {
      return res.status(400).json({
        message: "Invalid start time",
      });
    }

    const duration = Number(plannedDuration);

    if (!Number.isInteger(duration) || duration > 1440) {
      return res.status(400).json({
        message: "Planned duration must be a whole number between 1 and 1440 minutes",
      });
    }

    if (title !== undefined && typeof title !== "string") {
      return res.status(400).json({
        message: "Session title must be text",
      });
    }

    if (subject !== undefined && typeof subject !== "string") {
      return res.status(400).json({
        message: "Subject must be text",
      });
    }

    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({
        message: "Notes must be text",
      });
    }

    if (title !== undefined && title.trim().length > 120) {
      return res.status(400).json({
        message: "Session title cannot exceed 120 characters",
      });
    }

    if (subject !== undefined && subject.trim().length > 100) {
      return res.status(400).json({
        message: "Subject cannot exceed 100 characters",
      });
    }

    if (notes !== undefined && notes.trim().length > 500) {
      return res.status(400).json({
        message: "Notes cannot exceed 500 characters",
      });
    }

    // A session must always start in the future.
    if (parsedStartTime.getTime() <= Date.now()) {
      return res.status(400).json({
        message: "Please select a future date and time.",
      });
    }

    const newEndTime = calculateEndTime(parsedStartTime, duration);

    // Availability is used only to obtain the user's timezone.
    // It does NOT restrict the session's allowed time.
    const availability = await Availability.findOne({
      userId: req.userId,
    }).select("timezone").lean();

    const timezone = availability?.timezone || "Asia/Kolkata";

    mongoSession = await mongoose.startSession();

    let updatedSession;

    await mongoSession.withTransaction(async () => {
      const session = await Session.findOne({
        _id: sessionId,
        userId: req.userId,
      }).session(mongoSession);

      if (!session) {
        const error = new Error("Session not found");
        error.statusCode = 404;
        throw error;
      }

      if (session.status !== "not-started") {
        const error = new Error("Only pending sessions can be edited");
        error.statusCode = 400;
        throw error;
      }

      // This endpoint handles edits on the same calendar date.
      // Moving to another date is handled by manualRescheduleSession.
      const originalDateKey = getDateKey(
        new Date(session.startTime),
        timezone
      );

      const updatedDateKey = getDateKey(
        parsedStartTime,
        timezone
      );

      if (originalDateKey !== updatedDateKey) {
        const error = new Error(
          "Use manual rescheduling to move a session to another date"
        );
        error.statusCode = 400;
        throw error;
      }

      let schedule = null;
      let embeddedSession = null;

      if (session.scheduleId) {
        schedule = await Schedule.findOne({
          _id: session.scheduleId,
          userId: req.userId,
        }).session(mongoSession);

        if (!schedule) {
          const error = new Error("Schedule not found");
          error.statusCode = 404;
          throw error;
        }

        embeddedSession = findEmbeddedSession(schedule, session);

        if (!embeddedSession) {
          const error = new Error(
            "Session not found in the schedule"
          );
          error.statusCode = 404;
          throw error;
        }
      }

      // Find other standalone sessions that could overlap.
      const otherSessions = await Session.find({
        userId: req.userId,
        _id: { $ne: session._id },
        status: {
          $in: ["not-started", "in-progress", "paused"],
        },
        startTime: { $lt: newEndTime },
      }).session(mongoSession);

      const hasStandaloneConflict = otherSessions.some((item) => {
        const itemStart = new Date(item.startTime);

        const itemEnd = item.endTime
          ? new Date(item.endTime)
          : calculateEndTime(
              itemStart,
              item.plannedDuration
            );

        return (
          itemStart < newEndTime &&
          itemEnd > parsedStartTime
        );
      });

      if (hasStandaloneConflict) {
        const error = new Error(
          "This time slot is already occupied by another session. Please choose a different time."
        );
        error.statusCode = 409;
        throw error;
      }

      // Also check embedded schedule entries.
      if (schedule) {
        const hasEmbeddedConflict = schedule.sessions.some((item) => {
          // Ignore the session currently being edited.
          if (
            embeddedSession &&
            item === embeddedSession
          ) {
            return false;
          }

          if (
            embeddedSession?._id &&
            item._id?.toString() === embeddedSession._id.toString()
          ) {
            return false;
          }

          // Ignore inactive entries.
          if (
            ["completed", "rescheduled", "cancelled"].includes(
              item.status
            )
          ) {
            return false;
          }

          const itemStart = new Date(item.startTime);

          const itemEnd = item.endTime
            ? new Date(item.endTime)
            : calculateEndTime(
                itemStart,
                item.plannedDuration
              );

          return (
            itemStart < newEndTime &&
            itemEnd > parsedStartTime
          );
        });

        if (hasEmbeddedConflict) {
          const error = new Error(
            "This time slot is already occupied by another session. Please choose a different time."
          );
          error.statusCode = 409;
          throw error;
        }
      }

      // Update standalone session details.
      if (title !== undefined) {
        session.title = title.trim();
      }

      if (subject !== undefined) {
        session.subject = subject.trim();
      }

      if (notes !== undefined) {
        session.notes = notes.trim();
      }

      session.startTime = parsedStartTime;
      session.endTime = newEndTime;
      session.plannedDuration = duration;
      session.remainingDuration = duration;
      session.completedDuration = 0;

      // Update the corresponding embedded schedule entry.
      if (embeddedSession) {
        embeddedSession.title = session.title;
        embeddedSession.subject = session.subject;
        embeddedSession.startTime = parsedStartTime;
        embeddedSession.endTime = newEndTime;
        embeddedSession.plannedDuration = duration;

        schedule.totalPlannedDuration =
          schedule.sessions.reduce(
            (total, item) =>
              total + (Number(item.plannedDuration) || 0),
            0
          );

        await schedule.save({ session: mongoSession });
      }

      await session.save({ session: mongoSession });

      updatedSession = session;
    });

    return res.status(200).json({
      message: "Study session updated successfully",
      session: updatedSession,
    });
  } catch (error) {
    console.error("Update session error:", error);

    return res.status(error.statusCode || 500).json({
      message: error.message || "Unable to update session",
    });
  } finally {
    if (mongoSession) {
      await mongoSession.endSession();
    }
  }
};

// --------------------------------------------------
// START SESSION
// --------------------------------------------------

export const startSession = async (req, res) => {
  let mongoSession;

  try {
    const { sessionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({
        message: "Invalid session ID",
      });
    }

    mongoSession = await mongoose.startSession();

    let startedSession;

    await mongoSession.withTransaction(async () => {
      const session = await Session.findOne({
        _id: sessionId,
        userId: req.userId,
      }).session(mongoSession);

      if (!session) {
        const error = new Error("Session not found");
        error.statusCode = 404;
        throw error;
      }

      if (
        session.status !== "not-started" &&
        session.status !== "in-progress"
      ) {
        const error = new Error(
          "Only pending or in-progress sessions can be started"
        );
        error.statusCode = 400;
        throw error;
      }

      // Reset timer on every start/restart.
      session.status = "in-progress";
      session.actualStartTime = new Date();
      session.actualDuration = 0;

      // Preserve the planned endTime.
      // Actual completion time is saved when the session is completed.

      if (!session.scheduleId) {
        await session.save({ session: mongoSession });
        startedSession = session;
        return;
      }

      const schedule = await Schedule.findOne({
        _id: session.scheduleId,
        userId: req.userId,
      }).session(mongoSession);

      if (!schedule) {
        const error = new Error("Schedule not found");
        error.statusCode = 404;
        throw error;
      }

      const embeddedSession = findEmbeddedSession(schedule, session);

      if (!embeddedSession) {
        const error = new Error(
          "Session not found in the schedule"
        );
        error.statusCode = 404;
        throw error;
      }

      embeddedSession.status = "in-progress";
      schedule.status = "active";

      await session.save({ session: mongoSession });
      await schedule.save({ session: mongoSession });

      startedSession = session;
    });

    return res.status(200).json({
      message: "Study session started successfully",
      session: startedSession,
    });
  } catch (error) {
    console.error("Start session error:", error);

    return res.status(error.statusCode || 500).json({
      message: error.message || "Unable to start session",
    });
  } finally {
    if (mongoSession) {
      await mongoSession.endSession();
    }
  }
};

// --------------------------------------------------
// COMPLETE SESSION - MANUAL STUDY TIME + CARRY FORWARD
// --------------------------------------------------

export const completeSession = async (req, res) => {
  let mongoSession;

  try {
    const { sessionId } = req.params;
    const { actualDuration, carryForward = false } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({
        message: "Invalid session ID",
      });
    }

    if (
      actualDuration === undefined ||
      actualDuration === null ||
      actualDuration === "" ||
      !Number.isFinite(Number(actualDuration)) ||
      Number(actualDuration) < 0
    ) {
      return res.status(400).json({
        message: "Please provide valid actual studied minutes",
      });
    }

    if (typeof carryForward !== "boolean") {
      return res.status(400).json({
        message: "Carry-forward choice must be true or false",
      });
    }

    const studiedMinutes = Number(actualDuration);

    mongoSession = await mongoose.startSession();

    let completedSession;
    let carriedForwardSession = null;

    await mongoSession.withTransaction(async () => {
      const session = await Session.findOne({
        _id: sessionId,
        userId: req.userId,
      }).session(mongoSession);

      if (!session) {
        const error = new Error("Session not found");
        error.statusCode = 404;
        throw error;
      }

      // Timer is optional: pending, running and paused sessions
      // can all be completed using manually entered study time.
      if (
        !["not-started", "in-progress", "paused"].includes(
          session.status
        )
      ) {
        const error = new Error(
          "This session cannot be completed in its current status"
        );
        error.statusCode = 400;
        throw error;
      }

      const plannedDuration = session.plannedDuration;

      // Actual time can exceed planned time.
      // Task progress credit is capped at planned duration.
      const completedDuration = Math.min(
        studiedMinutes,
        plannedDuration
      );

      const remainingDuration = Math.max(
        0,
        plannedDuration - completedDuration
      );

      const actualEndTime = new Date();

      session.actualDuration = studiedMinutes;
      session.completedDuration = completedDuration;
      session.remainingDuration = remainingDuration;
      session.endTime = actualEndTime;

      session.status =
        remainingDuration === 0
          ? "completed"
          : "partially-completed";

      // Clear optional timer state.
      session.pausedAt = null;
      session.lastResumedAt = null;

      // Update corresponding StudyTrack task progress.
      if (session.sessionType === "task" && session.taskId) {
        const taskDetails = await ZenTaskDetails.findOne({
          userId: req.userId,
          taskId: session.taskId,
        }).session(mongoSession);

        if (!taskDetails) {
          const error = new Error(
            "Zen task details not found for this session"
          );
          error.statusCode = 404;
          throw error;
        }

        const taskCredit = Math.min(
          taskDetails.remainingDuration,
          completedDuration
        );

        taskDetails.completedDuration += taskCredit;

        taskDetails.remainingDuration = Math.max(
          0,
          taskDetails.remainingDuration - taskCredit
        );

        await taskDetails.save({ session: mongoSession });

        if (taskDetails.remainingDuration <= 0) {
          await Task.updateOne(
            {
              _id: session.taskId,
              owner: req.userId,
            },
            {
              $set: { status: "completed" },
            },
            { session: mongoSession }
          );
        }
      }

      // Find original schedule and its embedded session.
      let originalSchedule = null;

      if (session.scheduleId) {
        originalSchedule = await Schedule.findOne({
          _id: session.scheduleId,
          userId: req.userId,
        }).session(mongoSession);

        if (!originalSchedule) {
          const error = new Error("Schedule not found");
          error.statusCode = 404;
          throw error;
        }

        const embeddedSession = findEmbeddedSession(
          originalSchedule,
          session
        );

        if (!embeddedSession) {
          const error = new Error(
            "Session not found in the schedule"
          );
          error.statusCode = 404;
          throw error;
        }

        embeddedSession.status = session.status;
      }

      // Carry only the remaining duration into tomorrow.
      if (carryForward && remainingDuration > 0) {
        const availability = await Availability.findOne({
          userId: req.userId,
        }).session(mongoSession);

        if (!availability) {
          const error = new Error(
            "Please configure your availability before carrying forward remaining time"
          );
          error.statusCode = 400;
          throw error;
        }

        const timezone =
          availability.timezone || "Asia/Kolkata";

        const tomorrowKey = addDays(
          getDateKey(new Date(), timezone),
          1
        );

        const tomorrowStart = zonedDateTimeToDate(
          tomorrowKey,
          "00:00",
          timezone
        );

        const windows = getAvailabilityWindows(
          tomorrowKey,
          availability
        );

        if (windows.length === 0) {
          const error = new Error(
            "You have no study availability tomorrow"
          );
          error.statusCode = 409;
          throw error;
        }

        let nextSchedule = await Schedule.findOne({
          userId: req.userId,
          date: tomorrowStart,
        }).session(mongoSession);

        if (!nextSchedule) {
          nextSchedule = new Schedule({
            userId: req.userId,
            date: tomorrowStart,
            title: "My Study Schedule",
            sessions: [],
            totalPlannedDuration: 0,
            status: "active",
          });
        }

        // Find existing sessions that occupy tomorrow.
        const existingSessions = await Session.find({
          userId: req.userId,
          startTime: {
            $gte: tomorrowStart,
          },
          status: {
            $in: ["not-started", "in-progress", "paused"],
          },
        }).session(mongoSession);

        const occupied = existingSessions.map((item) => ({
          start: new Date(item.startTime),
          end: new Date(
            item.endTime ||
              calculateEndTime(
                item.startTime,
                item.plannedDuration
              )
          ),
        }));

        // Include embedded schedule entries as well.
        for (const item of nextSchedule.sessions) {
          if (!item.startTime || !item.endTime) continue;

          occupied.push({
            start: new Date(item.startTime),
            end: new Date(item.endTime),
          });
        }

        const slot = findAvailableSlot({
          duration: remainingDuration,
          windows,
          occupied,
          breakDuration: availability.breakDuration || 0,
        });

        if (!slot) {
          const error = new Error(
            "No suitable study slot is available tomorrow for the remaining time"
          );
          error.statusCode = 409;
          throw error;
        }

        const [newSession] = await Session.create(
          [
            {
              userId: req.userId,
              scheduleId: nextSchedule._id,
              sessionType: session.sessionType,
              taskId: session.taskId,
              title: session.title,
              subject: session.subject,
              rescheduledFrom: session._id,
              status: "not-started",
              startTime: slot.startTime,
              endTime: slot.endTime,
              plannedDuration: remainingDuration,
              actualDuration: 0,
              completedDuration: 0,
              remainingDuration,
              interruptionCount: 0,
              notes: session.notes,
            },
          ],
          { session: mongoSession }
        );

        nextSchedule.sessions.push({
          sessionId: newSession._id,
          sessionType: newSession.sessionType,
          taskId: newSession.taskId,
          title: newSession.title,
          subject: newSession.subject,
          rescheduledFrom: newSession.rescheduledFrom,
          startTime: newSession.startTime,
          endTime: newSession.endTime,
          plannedDuration: newSession.plannedDuration,
          status: "scheduled",
        });

        nextSchedule.totalPlannedDuration =
          nextSchedule.sessions.reduce(
            (total, item) => total + item.plannedDuration,
            0
          );

        nextSchedule.status = "active";

        await nextSchedule.save({ session: mongoSession });

        carriedForwardSession = newSession;
      }

      await session.save({ session: mongoSession });

      if (originalSchedule) {
        const allCompleted = originalSchedule.sessions.every(
          (item) => item.status === "completed"
        );

        originalSchedule.status = allCompleted
          ? "completed"
          : "active";

        await originalSchedule.save({ session: mongoSession });
      }

      completedSession = session;
    });

    return res.status(200).json({
      success: true,
      message:
        carryForward && carriedForwardSession
          ? "Session completed and remaining time carried forward"
          : "Study session completed successfully",
      session: completedSession,
      carriedForwardSession,
    });
  } catch (error) {
    console.error("Complete session error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to complete session",
    });
  } finally {
    if (mongoSession) {
      await mongoSession.endSession();
    }
  }
};

// --------------------------------------------------
// DELETE PENDING SESSION
// --------------------------------------------------

export const deleteSession = async (req, res) => {
  let mongoSession;

  try {
    const { sessionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({
        message: "Invalid session ID",
      });
    }

    mongoSession = await mongoose.startSession();

    await mongoSession.withTransaction(async () => {
      const session = await Session.findOne({
        _id: sessionId,
        userId: req.userId,
      }).session(mongoSession);

      if (!session) {
        const error = new Error("Session not found");
        error.statusCode = 404;
        throw error;
      }

      // Only pending sessions can be deleted.
      if (session.status !== "not-started") {
        const error = new Error(
          "Only pending sessions can be deleted"
        );
        error.statusCode = 400;
        throw error;
      }

      if (session.scheduleId) {
        const schedule = await Schedule.findOne({
          _id: session.scheduleId,
          userId: req.userId,
        }).session(mongoSession);

        if (!schedule) {
          const error = new Error("Schedule not found");
          error.statusCode = 404;
          throw error;
        }

        const embeddedSession = findEmbeddedSession(
          schedule,
          session
        );

        if (embeddedSession) {
          schedule.sessions = schedule.sessions.filter(
            (item) =>
              item._id.toString() !== embeddedSession._id.toString()
          );
        }

        schedule.totalPlannedDuration =
          schedule.sessions.reduce(
            (total, item) =>
              total + (Number(item.plannedDuration) || 0),
            0
          );

        schedule.status =
          schedule.sessions.length === 0
            ? "draft"
            : schedule.sessions.every(
                (item) => item.status === "completed"
              )
              ? "completed"
              : "active";

        await schedule.save({ session: mongoSession });
      }

      await Session.deleteOne(
        {
          _id: session._id,
          userId: req.userId,
        },
        { session: mongoSession }
      );
    });

    return res.status(200).json({
      success: true,
      message: "Study session deleted successfully",
    });
  } catch (error) {
    console.error("Delete session error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to delete session",
    });
  } finally {
    if (mongoSession) {
      await mongoSession.endSession();
    }
  }
};