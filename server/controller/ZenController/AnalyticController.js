
import Session from "../../models/Session.js";

// GET /api/zen/analytics?period=week
export const getAnalytics = async (req, res) => {
  try {
    const { period = "week" } = req.query;

    const now = new Date();
    let startDate = null;

    if (period === "week") {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
    } else if (period === "month") {
      startDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      );
    } else if (period !== "all") {
      return res.status(400).json({
        success: false,
        message: "Invalid period. Use week, month or all.",
      });
    }

    const dateFilter = startDate
      ? { $gte: startDate, $lte: now }
      : { $lte: now };

    // Fetch sessions using both planned and actual dates.
    const sessions = await Session.find({
      userId: req.userId,

      $or: [
        { startTime: dateFilter },
        { endTime: dateFilter },
      ],

      status: {
        $in: [
          "completed",
          "partially-completed",
          "interrupted",
          "missed",
          "in-progress",
          "paused",
          "not-started",
        ],
      },
    })
      .populate("taskId")
      .sort({ startTime: -1 })
      .lean();

    // Separate sessions by status.
    const completedSessions = sessions.filter(
      (session) => session.status === "completed"
    );

    const partiallyCompletedSessions = sessions.filter(
      (session) =>
        session.status === "partially-completed"
    );

    const studiedSessions = sessions.filter(
      (session) => Number(session.actualDuration) > 0
    );

    // Total actual study time.
    const totalActualMinutes = studiedSessions.reduce(
      (total, session) =>
        total + (Number(session.actualDuration) || 0),
      0
    );

    // Total planned study time.
    const totalPlannedMinutes = sessions.reduce(
      (total, session) =>
        total + (Number(session.plannedDuration) || 0),
      0
    );

    const completedPlannedMinutes =
      completedSessions.reduce(
        (total, session) =>
          total + (Number(session.plannedDuration) || 0),
        0
      );

    const totalRemainingMinutes =
      partiallyCompletedSessions.reduce(
        (total, session) =>
          total + (Number(session.remainingDuration) || 0),
        0
      );

    const partiallyCompletedPlannedMinutes =
      partiallyCompletedSessions.reduce(
        (total, session) =>
          total + (Number(session.plannedDuration) || 0),
        0
      );

    const completionRate = sessions.length
      ? Math.round(
          (completedSessions.length / sessions.length) * 100
        )
      : 0;

    // Generate date keys.
    const getDateKey = (date) => {
      const d = new Date(date);

      return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
      ].join("-");
    };

    // Daily activity based on actual study date.
    const dailyActivity = {};

    studiedSessions.forEach((session) => {
      const activityDate =
        session.endTime || session.startTime;

      const key = getDateKey(activityDate);

      dailyActivity[key] =
        (dailyActivity[key] || 0) +
        (Number(session.actualDuration) || 0);
    });

    // Weekly activity: Monday to Sunday.
    const weeklyActivity = [];

    const today = new Date();
    const monday = new Date(today);
    const day = monday.getDay();

    monday.setDate(
      monday.getDate() - (day === 0 ? 6 : day - 1)
    );

    monday.setHours(0, 0, 0, 0);

    const weekdays = [
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ];

    for (let i = 0; i < 7; i++) {
      const date = new Date(monday);

      date.setDate(monday.getDate() + i);

      const key = getDateKey(date);

      weeklyActivity.push({
        day: weekdays[i],
        date: key,
        minutes: dailyActivity[key] || 0,
      });
    }

    // Calculate study streak.
    const studyDates = new Set(
      Object.keys(dailyActivity)
    );

    let streak = 0;

    const streakDate = new Date();
    streakDate.setHours(0, 0, 0, 0);

    // If user hasn't studied today, check from yesterday.
    if (!studyDates.has(getDateKey(streakDate))) {
      streakDate.setDate(streakDate.getDate() - 1);
    }

    while (studyDates.has(getDateKey(streakDate))) {
      streak++;

      streakDate.setDate(
        streakDate.getDate() - 1
      );
    }

    // Subject analysis.
    const subjectMap = {};

    studiedSessions.forEach((session) => {
      const subject =
        session.subject?.trim() || "General study";

      subjectMap[subject] =
        (subjectMap[subject] || 0) +
        (Number(session.actualDuration) || 0);
    });

    const subjectAnalysis = Object.entries(
      subjectMap
    ).map(([subject, minutes]) => ({
      subject,
      minutes,
    }));

    // Study history with linked task names.
    const history = sessions.map((session) => {
      const task = session.taskId;

      const taskTitle =
        typeof task === "object" && task !== null
          ? task.title || task.name
          : null;

      return {
        _id: session._id,

        title:
          session.sessionType === "task"
            ? taskTitle ||
              session.title ||
              "Study Session"
            : session.title || "Study Session",

        subject:
          session.subject || "General study",

        sessionType: session.sessionType,
        taskId: task?._id || task || null,

        status: session.status,
        startTime: session.startTime,
        actualStartTime: session.actualStartTime,
        endTime: session.endTime,

        plannedDuration: session.plannedDuration,
        actualDuration: session.actualDuration || 0,
        completedDuration: session.completedDuration || 0,
        remainingDuration: session.remainingDuration || 0,

        interruptionCount:
          session.interruptionCount || 0,
      };
    });

    return res.status(200).json({
      success: true,
      period,

      stats: {
        totalStudyMinutes: totalActualMinutes,
        actualMinutes: totalActualMinutes,

        completedSessions: completedSessions.length,
        partiallyCompletedSessions:
          partiallyCompletedSessions.length,

        totalSessions: sessions.length,
        completionRate,

        studyStreak: streak,

        plannedMinutes: totalPlannedMinutes,
        completedPlannedMinutes,

        partiallyCompletedPlannedMinutes,
        remainingMinutes: totalRemainingMinutes,
      },

      weeklyActivity,
      subjectAnalysis,
      history,
    });
  } catch (error) {
    console.error("Analytics Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate study analytics.",
    });
  }
};
