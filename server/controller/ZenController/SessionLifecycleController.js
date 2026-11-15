
import mongoose from "mongoose";
import Session from "../../models/Session.js";
import { createNotification } from "../../services/NotificationService.js";

// Convert elapsed active time into minutes.
const getUpdatedDuration = (session, now) => {
  let actualDuration = session.actualDuration || 0;

  if (session.lastResumedAt) {
    const elapsedMilliseconds = Math.max(
      0,
      now.getTime() -
        new Date(session.lastResumedAt).getTime()
    );

    actualDuration += elapsedMilliseconds / 60000;
  }

  actualDuration = Math.round(actualDuration * 100) / 100;

  const completedDuration = Math.min(
    actualDuration,
    session.plannedDuration
  );

  const remainingDuration = Math.max(
    0,
    session.plannedDuration - completedDuration
  );

  return {
    actualDuration,
    completedDuration:
      Math.round(completedDuration * 100) / 100,
    remainingDuration:
      Math.round(remainingDuration * 100) / 100,
  };
};

// Notification failure must not undo a successful session action.
const notifySessionEvent = async ({
  userId,
  session,
  event,
}) => {
  try {
    const notificationDetails = {
      started: {
        type: "session-start",
        title: "Study session started",
        message: `Your study session "${session.title}" has started. Stay focused!`,
      },
      completed: {
        type: "session-completed",
        title: "Study session completed",
        message: `You finished your study session "${session.title}". Great work!`,
      },
      interrupted: {
        type: "session-interrupted",
        title: "Study session interrupted",
        message: `Your study session "${session.title}" was interrupted.`,
      },
    };

    const details = notificationDetails[event];

    if (!details) return;

    await createNotification({
      userId,
      eventKey: `session:${session._id}:${event}`,
      type: details.type,
      title: details.title,
      message: details.message,
      priority: "normal",
      relatedSessionId: session._id,
      actionUrl: `/zen/sessions/${session._id}`,
    });
  } catch (error) {
    console.error(
      `Session ${event} notification error:`,
      error.message
    );
  }
};

// Get a session belonging to the authenticated user.
const getOwnedSession = async (sessionId, userId) => {
  if (!mongoose.isValidObjectId(sessionId)) {
    return null;
  }

  return Session.findOne({
    _id: sessionId,
    userId,
  });
};

// PATCH: Start a session
export const startSession = async (req, res) => {
  try {
    const session = await getOwnedSession(
      req.params.sessionId,
      req.userId
    );

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    if (session.status !== "not-started") {
      return res.status(400).json({
        message: "Only a not-started session can be started",
      });
    }

    const now = new Date();

    session.status = "in-progress";
    session.actualStartTime = now;
    session.lastResumedAt = now;
    session.pausedAt = null;

    // Preserve the planned endTime.
    // Actual completion time will be handled separately.

    await session.save();

    await notifySessionEvent({
      userId: req.userId,
      session,
      event: "started",
    });

    return res.status(200).json({
      message: "Study session started successfully",
      session,
    });
  } catch (error) {
    console.error("Start session error:", error);

    return res.status(500).json({
      message: "Unable to start study session",
    });
  }
};

// PATCH: Pause a running session
export const pauseSession = async (req, res) => {
  try {
    const session = await getOwnedSession(
      req.params.sessionId,
      req.userId
    );

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    if (session.status !== "in-progress") {
      return res.status(400).json({
        message: "Only an in-progress session can be paused",
      });
    }

    const now = new Date();
    const duration = getUpdatedDuration(session, now);

    session.actualDuration = duration.actualDuration;
    session.completedDuration = duration.completedDuration;
    session.remainingDuration = duration.remainingDuration;

    session.status = "paused";
    session.pausedAt = now;
    session.lastResumedAt = null;

    await session.save();

    return res.status(200).json({
      message: "Study session paused successfully",
      session,
    });
  } catch (error) {
    console.error("Pause session error:", error);

    return res.status(500).json({
      message: "Unable to pause study session",
    });
  }
};

// PATCH: Resume a paused session
export const resumeSession = async (req, res) => {
  try {
    const session = await getOwnedSession(
      req.params.sessionId,
      req.userId
    );

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    if (session.status !== "paused") {
      return res.status(400).json({
        message: "Only a paused session can be resumed",
      });
    }

    const now = new Date();

    session.status = "in-progress";
    session.lastResumedAt = now;
    session.pausedAt = null;

    await session.save();

    return res.status(200).json({
      message: "Study session resumed successfully",
      session,
    });
  } catch (error) {
    console.error("Resume session error:", error);

    return res.status(500).json({
      message: "Unable to resume study session",
    });
  }
};

// PATCH: Complete a running or paused session
export const completeSession = async (req, res) => {
  try {
    const session = await getOwnedSession(
      req.params.sessionId,
      req.userId
    );

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    if (!["in-progress", "paused"].includes(session.status)) {
      return res.status(400).json({
        message: "Only an active or paused session can be completed",
      });
    }

    const now = new Date();
    const duration = getUpdatedDuration(session, now);

    session.actualDuration = duration.actualDuration;
    session.completedDuration = duration.completedDuration;
    session.remainingDuration = duration.remainingDuration;

    session.status =
      session.remainingDuration === 0
        ? "completed"
        : "partially-completed";

    // Actual completion time.
    session.endTime = now;
    session.lastResumedAt = null;
    session.pausedAt = null;

    await session.save();

    await notifySessionEvent({
      userId: req.userId,
      session,
      event: "completed",
    });

    return res.status(200).json({
      message:
        session.status === "completed"
          ? "Study session completed successfully"
          : "Study session marked as partially completed",
      session,
    });
  } catch (error) {
    console.error("Complete session error:", error);

    return res.status(500).json({
      message: "Unable to complete study session",
    });
  }
};

// PATCH: Interrupt a running or paused session
export const interruptSession = async (req, res) => {
  try {
    const session = await getOwnedSession(
      req.params.sessionId,
      req.userId
    );

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    if (!["in-progress", "paused"].includes(session.status)) {
      return res.status(400).json({
        message: "Only an active or paused session can be interrupted",
      });
    }

    const now = new Date();
    const duration = getUpdatedDuration(session, now);

    session.actualDuration = duration.actualDuration;
    session.completedDuration = duration.completedDuration;
    session.remainingDuration = duration.remainingDuration;

    session.status = "interrupted";
    session.endTime = now;
    session.lastResumedAt = null;
    session.pausedAt = null;
    session.interruptionCount += 1;

    await session.save();

    await notifySessionEvent({
      userId: req.userId,
      session,
      event: "interrupted",
    });

    return res.status(200).json({
      message: "Study session interrupted successfully",
      session,
    });
  } catch (error) {
    console.error("Interrupt session error:", error);

    return res.status(500).json({
      message: "Unable to interrupt study session",
    });
  }
};
