
const MIN_SESSION_DURATION = 60;

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const MAX_DAILY_EXTENSION = 60;

// Format a date in the user's timezone as YYYY-MM-DD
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

// Add days without depending on the server's local timezone
const addDays = (dateKey, amount) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + amount)
  );

  return date.toISOString().slice(0, 10);
};

// Convert a local date and time into a real Date
const zonedDateTimeToDate = (dateKey, time, timezone) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);

  const target = Date.UTC(
    year,
    month - 1,
    day,
    hours,
    minutes
  );

  let timestamp = target;

  for (let i = 0; i < 3; i++) {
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

    const representedTime = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute)
    );

    timestamp += target - representedTime;
  }

  return new Date(timestamp);
};

// Calculate difference between two calendar dates
const daysBetween = (firstDate, secondDate) => {
  const first = new Date(`${firstDate}T00:00:00Z`);
  const second = new Date(`${secondDate}T00:00:00Z`);

  return Math.round(
    (second - first) / (1000 * 60 * 60 * 24)
  );
};

// Check whether a task is urgent on a particular day
const isUrgentTask = (task, dateKey, timezone) => {
  if (!task.dueDate) {
    return false;
  }

  const dueDate = new Date(task.dueDate);

  if (Number.isNaN(dueDate.getTime())) {
    return false;
  }

  const dueDateKey = getDateKey(dueDate, timezone);

  return daysBetween(dateKey, dueDateKey) <= 1;
};

// Calculate task urgency for a particular day
const calculateUrgency = (task, dateKey, timezone) => {
  const priorityScores = {
    high: 300,
    medium: 200,
    low: 100,
  };

  let score = priorityScores[task.periority] ?? 100;

  if (task.dueDate) {
    const dueDate = new Date(task.dueDate);

    if (!Number.isNaN(dueDate.getTime())) {
      const dueDateKey = getDateKey(
        dueDate,
        timezone
      );

      const daysLeft = daysBetween(dateKey, dueDateKey);

      if (daysLeft < 0) {
        score += 500;
      } else if (daysLeft <= 1) {
        score += 400;
      } else if (daysLeft <= 3) {
        score += 300;
      } else if (daysLeft <= 7) {
        score += 200;
      }
    }
  }

  return score;
};

// Main weekly scheduling function
export const generateWeeklySchedule = ({
  tasks,
  availability,
  startDate = new Date(),
}) => {
  if (!Array.isArray(tasks) || !availability) {
    throw new Error("Tasks and availability are required");
  }

  const timezone = availability.timezone || "Asia/Kolkata";

  // Validate timezone
  try {
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
    });
  } catch {
    throw new Error("Invalid timezone");
  }

  const dailyGoal = availability.dailyStudyGoal;

  const preferredDuration =
    availability.preferredSessionDuration;

  const breakDuration = availability.breakDuration;

  if (
    !Number.isFinite(dailyGoal) ||
    dailyGoal < 1 ||
    dailyGoal > 24 ||
    !Number.isFinite(preferredDuration) ||
    preferredDuration < 15 ||
    preferredDuration > 180 ||
    !Number.isFinite(breakDuration) ||
    breakDuration < 0 ||
    breakDuration > 60
  ) {
    throw new Error("Invalid availability settings");
  }

  // Convert daily study goal from hours into minutes
  const dailyGoalMinutes = dailyGoal * 60;

  const slots = availability.availability;

  if (!Array.isArray(slots)) {
    throw new Error("Availability slots must be an array");
  }

  // Validate tasks and prepare their remaining durations
  const taskList = tasks.map((task) => {
    const remaining = task.zenDetails?.remainingDuration;

    if (
      !Number.isFinite(remaining) ||
      remaining < 0
    ) {
      return {
        task,
        remaining: 0,
        invalid: true,
      };
    }

    return {
      task,
      remaining,
      invalid: false,
    };
  });

  const unscheduledTasks = taskList
    .filter((item) => item.invalid)
    .map((item) => ({
      taskId: item.task._id,
      title: item.task.TaskTittle,
      reason: "Duration details are missing or invalid",
    }));

  const validTasks = taskList.filter(
    (item) => !item.invalid && item.remaining > 0
  );

  const schedules = [];

  const now = new Date();

  const todayKey = getDateKey(now, timezone);

  const requestedStartDate = new Date(startDate);

  if (Number.isNaN(requestedStartDate.getTime())) {
    throw new Error("Invalid schedule start date");
  }

  const requestedDateKey = getDateKey(
    requestedStartDate,
    timezone
  );

  // Never generate schedules for dates before today
  const firstDateKey =
    requestedDateKey < todayKey
      ? todayKey
      : requestedDateKey;

  // Generate seven days
  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    const dateKey = addDays(firstDateKey, dayIndex);

    const [year, month, day] = dateKey.split("-").map(Number);

    const weekday = DAYS[
      new Date(Date.UTC(year, month - 1, day)).getUTCDay()
    ];

    // Get and validate availability slots for this day
    const dailySlots = slots
      .filter((slot) => {
        return (
          slot.day === weekday &&
          /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(slot.startTime) &&
          /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(slot.endTime) &&
          slot.startTime < slot.endTime
        );
      })
      .map((slot) => ({
        start: slot.startTime,
        end: slot.endTime,
      }))
      .sort((a, b) => a.start.localeCompare(b.start));

    // Merge overlapping or adjacent availability slots
    const mergedSlots = [];

    for (const slot of dailySlots) {
      const lastSlot = mergedSlots[mergedSlots.length - 1];

      if (!lastSlot || slot.start > lastSlot.end) {
        mergedSlots.push({
          start: slot.start,
          end: slot.end,
        });
      } else if (slot.end > lastSlot.end) {
        lastSlot.end = slot.end;
      }
    }

    const dailySessions = [];

    let totalPlannedDuration = 0;

    // Check whether urgent work justifies an extension
    const hasUrgentTask = validTasks.some((item) => {
      return (
        item.remaining > 0 &&
        isUrgentTask(item.task, dateKey, timezone)
      );
    });

    const dailyLimit =
      dailyGoalMinutes +
      (hasUrgentTask ? MAX_DAILY_EXTENSION : 0);

    // Sort tasks by urgency for this particular day
    const sortedTasks = [...validTasks].sort((a, b) => {
      const scoreA = calculateUrgency(
        a.task,
        dateKey,
        timezone
      );

      const scoreB = calculateUrgency(
        b.task,
        dateKey,
        timezone
      );

      if (scoreA !== scoreB) {
        return scoreB - scoreA;
      }

      const dueA = a.task.dueDate
        ? new Date(a.task.dueDate).getTime()
        : Infinity;

      const dueB = b.task.dueDate
        ? new Date(b.task.dueDate).getTime()
        : Infinity;

      return dueA - dueB;
    });

    // Allocate sessions inside each merged availability slot
    for (const slot of mergedSlots) {
      let slotStart = zonedDateTimeToDate(
        dateKey,
        slot.start,
        timezone
      );

      const slotEnd = zonedDateTimeToDate(
        dateKey,
        slot.end,
        timezone
      );

      // Never schedule a session in the past
      if (dateKey === todayKey && slotStart < now) {
        slotStart = new Date(now);
      }

      let cursor = slotStart;

      for (const item of sortedTasks) {
        const taskIsUrgent = isUrgentTask(
          item.task,
          dateKey,
          timezone
        );

        // Only urgent tasks can use the additional 60 minutes
        const taskDailyLimit = taskIsUrgent
          ? dailyLimit
          : dailyGoalMinutes;

        while (
          item.remaining > 0 &&
          totalPlannedDuration < taskDailyLimit
        ) {
          const availableMinutes = Math.floor(
            (slotEnd - cursor) / 60000
          );

          const dailyRemaining =
            taskDailyLimit - totalPlannedDuration;

          // Preserve the preferred duration and 60-minute minimum
          // for normal sessions.
          const sessionPreference = Math.max(
            preferredDuration,
            MIN_SESSION_DURATION
          );

          const duration = Math.min(
            sessionPreference,
            item.remaining,
            availableMinutes,
            dailyRemaining
          );

          // Stop if no usable time remains
          if (duration <= 0) {
            break;
          }

          // A session shorter than 60 minutes is allowed only
          // when it completes the task's remaining duration.
          if (
            duration < MIN_SESSION_DURATION &&
            duration < item.remaining
          ) {
            break;
          }

          const sessionStart = new Date(cursor);

          const sessionEnd = new Date(
            cursor.getTime() + duration * 60000
          );

          dailySessions.push({
            taskId: item.task._id,
            startTime: sessionStart,
            endTime: sessionEnd,
            plannedDuration: duration,
            status: "scheduled",
          });

          item.remaining -= duration;

          totalPlannedDuration += duration;

          // Add a break before the next session
          cursor = new Date(
            sessionEnd.getTime() + breakDuration * 60000
          );
        }

        if (totalPlannedDuration >= dailyLimit) {
          break;
        }
      }
    }

    if (dailySessions.length > 0) {
      schedules.push({
        date: zonedDateTimeToDate(
          dateKey,
          "00:00",
          timezone
        ),
        title: "My Study Schedule",
        sessions: dailySessions,
        totalPlannedDuration,
        status: "draft",
      });
    }
  }

  // Report tasks that still have work remaining
  for (const item of validTasks) {
    if (item.remaining > 0) {
      unscheduledTasks.push({
        taskId: item.task._id,
        title: item.task.TaskTittle,
        remainingDuration: item.remaining,
        reason: "Insufficient available time in the weekly schedule",
      });
    }
  }

  return {
    schedules,
    unscheduledTasks,
    totalScheduledDays: schedules.length,
    totalPlannedDuration: schedules.reduce(
      (total, schedule) =>
        total + schedule.totalPlannedDuration,
      0
    ),
  };
};
