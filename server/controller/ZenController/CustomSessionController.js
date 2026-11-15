
import Session from "../../models/Session.js";

// POST: Create an independent Zen study session
export const createCustomSession = async (req, res) => {
  try {
    const {
      title,
      subject,
      startTime,
      plannedDuration,
      notes,
    } = req.body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        message: "Session title is required",
      });
    }

    if (title.trim().length > 120) {
      return res.status(400).json({
        message: "Title cannot exceed 120 characters",
      });
    }

    const parsedStartTime = new Date(startTime);

    if (!startTime || Number.isNaN(parsedStartTime.getTime())) {
      return res.status(400).json({
        message: "Please provide a valid start time",
      });
    }

    const duration = Number(plannedDuration);

    if (
      !Number.isFinite(duration) ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 1440
    ) {
      return res.status(400).json({
        message:
          "Duration must be a whole number between 1 and 1440 minutes",
      });
    }

    if (
      subject !== undefined &&
      (typeof subject !== "string" || subject.trim().length > 100)
    ) {
      return res.status(400).json({
        message: "Subject must be a string of at most 100 characters",
      });
    }

    if (
      notes !== undefined &&
      (typeof notes !== "string" || notes.length > 500)
    ) {
      return res.status(400).json({
        message: "Notes cannot exceed 500 characters",
      });
    }

    // Calculate planned ending time.
    const calculatedEndTime = new Date(
      parsedStartTime.getTime() + duration * 60000
    );

    const customSession = await Session.create({
      userId: req.userId,
      sessionType: "custom",
      scheduleId: null,
      taskId: null,

      title: title.trim(),
      subject: subject?.trim() || "",

      startTime: parsedStartTime,
      actualStartTime: null,
      pausedAt: null,
      lastResumedAt: null,
      endTime: calculatedEndTime,

      plannedDuration: duration,
      actualDuration: 0,
      completedDuration: 0,
      remainingDuration: duration,

      interruptionCount: 0,
      status: "not-started",
      notes: notes?.trim() || "",
    });

    return res.status(201).json({
      message: "Custom study session created successfully",
      session: customSession,
    });
  } catch (error) {
    console.error("Create custom session error:", error);

    return res.status(500).json({
      message: "Unable to create custom study session",
    });
  }
};
