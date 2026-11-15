import test from "node:test";
import assert from "node:assert/strict";
import { generateWeeklySchedule } from "./SchedulerService.js";

test("Scheduler generates a weekly schedule", () => {
  const availability = {
    timezone: "Asia/Kolkata",
    dailyStudyGoal: 6,
    preferredSessionDuration: 60,
    breakDuration: 10,
    availability: [
      {
        day: "Wednesday",
        startTime: "09:00",
        endTime: "13:00",
      },
    ],
  };

  const tasks = [
    {
      _id: "task123",
      TaskTittle: "DSA Practice",
      periority: "high",
      dueDate: null,
      zenDetails: {
        remainingDuration: 120,
      },
    },
  ];

  const result = generateWeeklySchedule({
    tasks,
    availability,
  });

  assert.ok(Array.isArray(result.schedules));
  assert.ok(result.totalPlannedDuration >= 0);
});

test("Splits a 120-minute task into two sessions", () => {
  const availability = {
    timezone: "Asia/Kolkata",
    dailyStudyGoal: 6,
    preferredSessionDuration: 60,
    breakDuration: 10,
    availability: [
      {
        day: "Wednesday",
        startTime: "09:00",
        endTime: "12:00",
      },
    ],
  };

  const tasks = [
    {
      _id: "task123",
      TaskTittle: "DSA Practice",
      periority: "high",
      dueDate: null,
      zenDetails: {
        remainingDuration: 120,
      },
    },
  ];

  // Start from a known Wednesday.
  const result = generateWeeklySchedule({
    tasks,
    availability,
    startDate: new Date("2026-11-04T00:00:00+05:30"),
  });

  const sessions = result.schedules.flatMap(
    (schedule) => schedule.sessions
  );

  assert.equal(sessions.length, 2);
  assert.equal(sessions[0].plannedDuration, 60);
  assert.equal(sessions[1].plannedDuration, 60);
  assert.equal(result.totalPlannedDuration, 120);

  // Verify that sessions do not overlap.
  for (let i = 1; i < sessions.length; i++) {
    assert.ok(
      sessions[i].startTime >= sessions[i - 1].endTime
    );
  }
});

test("Merges overlapping availability slots without duplicate scheduling", () => {
  const availability = {
    timezone: "Asia/Kolkata",
    dailyStudyGoal: 6,
    preferredSessionDuration: 60,
    breakDuration: 10,
    availability: [
      {
        day: "Wednesday",
        startTime: "09:00",
        endTime: "11:00",
      },
      {
        day: "Wednesday",
        startTime: "10:00",
        endTime: "12:00",
      },
    ],
  };

  const tasks = [
    {
      _id: "task123",
      TaskTittle: "DSA Practice",
      periority: "high",
      dueDate: null,
      zenDetails: {
        remainingDuration: 180,
      },
    },
  ];

  const result = generateWeeklySchedule({
    tasks,
    availability,
    startDate: new Date("2026-11-04T00:00:00+05:30"),
  });

  const sessions = result.schedules.flatMap(
    (schedule) => schedule.sessions
  );
  
assert.equal(result.totalPlannedDuration, 120);
assert.equal(result.unscheduledTasks[0].remainingDuration, 60);

  for (let i = 1; i < sessions.length; i++) {
    assert.ok(
      sessions[i].startTime >= sessions[i - 1].endTime
    );
  }

  assert.ok(
    sessions.every(
      (session) =>
        session.startTime >= new Date("2026-11-04T03:30:00.000Z") &&
        session.endTime <= new Date("2026-11-04T06:30:00.000Z")
    )
  );
});

test("Does not exceed the daily study goal for normal tasks", () => {
  const availability = {
    timezone: "Asia/Kolkata",
    dailyStudyGoal: 2,
    preferredSessionDuration: 60,
    breakDuration: 10,
    availability: [
      {
        day: "Wednesday",
        startTime: "09:00",
        endTime: "14:00",
      },
    ],
  };

  const tasks = [
    {
      _id: "task123",
      TaskTittle: "Normal Task",
      periority: "medium",
      dueDate: null,
      zenDetails: {
        remainingDuration: 240,
      },
    },
  ];

  const result = generateWeeklySchedule({
    tasks,
    availability,
    startDate: new Date("2026-11-04T00:00:00+05:30"),
  });

  const firstDaySchedule = result.schedules[0];

  assert.equal(firstDaySchedule.totalPlannedDuration, 120);
});

test("Allows urgent tasks to use the additional 60-minute extension", () => {
  const availability = {
    timezone: "Asia/Kolkata",
    dailyStudyGoal: 2,
    preferredSessionDuration: 60,
    breakDuration: 10,
    availability: [
      {
        day: "Wednesday",
        startTime: "09:00",
        endTime: "14:00",
      },
    ],
  };

  const tasks = [
    {
      _id: "urgent123",
      TaskTittle: "Urgent Assignment",
      periority: "high",
     dueDate: new Date("2026-11-04T18:30:00.000Z"),
      zenDetails: {
        remainingDuration: 240,
      },
    },
  ];

  const result = generateWeeklySchedule({
    tasks,
    availability,
    startDate: new Date("2026-11-04T00:00:00+05:30"),
  });

  assert.equal(
    result.schedules[0].totalPlannedDuration,
    180
  );
});

test("Normal tasks cannot consume the urgent extension", () => {
  const availability = {
    timezone: "Asia/Kolkata",
    dailyStudyGoal: 2,
    preferredSessionDuration: 60,
    breakDuration: 10,
    availability: [
      {
        day: "Wednesday",
        startTime: "09:00",
        endTime: "14:00",
      },
    ],
  };

  const tasks = [
    {
      _id: "normal123",
      TaskTittle: "Normal Assignment",
      periority: "medium",
      dueDate: null,
      zenDetails: {
        remainingDuration: 240,
      },
    },
    {
      _id: "urgent123",
      TaskTittle: "Urgent Assignment",
      periority: "high",
      dueDate: new Date("2026-11-04T18:30:00.000Z"),
      zenDetails: {
        remainingDuration: 120,
      },
    },
  ];

  const result = generateWeeklySchedule({
    tasks,
    availability,
    startDate: new Date("2026-11-04T00:00:00+05:30"),
  });

  const sessions = result.schedules.flatMap(
    (schedule) => schedule.sessions
  );

  const urgentDuration = sessions
    .filter((session) => session.taskId === "urgent123")
    .reduce((total, session) => total + session.plannedDuration, 0);

  const normalDuration = sessions
    .filter((session) => session.taskId === "normal123")
    .reduce((total, session) => total + session.plannedDuration, 0);

  assert.equal(urgentDuration, 120);
  assert.equal(normalDuration, 0);
  assert.equal(result.totalPlannedDuration, 120);
});

test("Carries remaining task duration into subsequent days", () => {
  const availability = {
    timezone: "Asia/Kolkata",
    dailyStudyGoal: 2,
    preferredSessionDuration: 60,
    breakDuration: 10,
    availability: [
      {
        day: "Wednesday",
        startTime: "09:00",
        endTime: "14:00",
      },
      {
        day: "Thursday",
        startTime: "09:00",
        endTime: "14:00",
      },
      {
        day: "Friday",
        startTime: "09:00",
        endTime: "14:00",
      },
    ],
  };

  const tasks = [
    {
      _id: "task123",
      TaskTittle: "DSA Practice",
      periority: "medium",
      dueDate: null,
      zenDetails: {
        remainingDuration: 300,
      },
    },
  ];

  const result = generateWeeklySchedule({
    tasks,
    availability,
    startDate: new Date("2026-11-04T00:00:00+05:30"),
  });

  assert.equal(result.totalPlannedDuration, 300);
  assert.equal(result.schedules.length, 3);

  for (const schedule of result.schedules) {
    assert.ok(schedule.totalPlannedDuration <= 120);
  }
});


test("Reports tasks without Zen duration details as unscheduled", () => {
  const availability = {
    timezone: "Asia/Kolkata",
    dailyStudyGoal: 2,
    preferredSessionDuration: 60,
    breakDuration: 10,
    availability: [
      {
        day: "Wednesday",
        startTime: "09:00",
        endTime: "14:00",
      },
    ],
  };

  const tasks = [
    {
      _id: "task123",
      TaskTittle: "Assignment",
      periority: "medium",
      dueDate: null,
      zenDetails: null,
    },
  ];

  const result = generateWeeklySchedule({
    tasks,
    availability,
    startDate: new Date("2026-11-04T00:00:00+05:30"),
  });

  assert.equal(result.schedules.length, 0);
  assert.equal(result.unscheduledTasks.length, 1);

  assert.equal(
    result.unscheduledTasks[0].reason,
    "Duration details are missing or invalid"
  );
});

test("Does not schedule sessions in past availability slots", () => {
  const now = new Date();

  const timezone = "Asia/Kolkata";

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  const availability = {
    timezone,
    dailyStudyGoal: 2,
    preferredSessionDuration: 60,
    breakDuration: 10,
    availability: [
      {
        day: new Intl.DateTimeFormat("en-US", {
          timeZone: timezone,
          weekday: "long",
        }).format(now),
        startTime: "00:00",
        endTime: `${values.hour}:${values.minute}`,
      },
    ],
  };

  const tasks = [
    {
      _id: "task123",
      TaskTittle: "Past Slot Task",
      periority: "medium",
      dueDate: null,
      zenDetails: {
        remainingDuration: 120,
      },
    },
  ];

  const result = generateWeeklySchedule({
    tasks,
    availability,
    startDate: now,
  });

  assert.equal(result.totalPlannedDuration, 0);
});

test("Generates schedule dates correctly in Asia/Kolkata", () => {
  const availability = {
    timezone: "Asia/Kolkata",
    dailyStudyGoal: 2,
    preferredSessionDuration: 60,
    breakDuration: 10,
    availability: [
      {
        day: "Wednesday",
        startTime: "09:00",
        endTime: "12:00",
      },
    ],
  };

  const tasks = [
    {
      _id: "task123",
      TaskTittle: "Timezone Test",
      periority: "medium",
      dueDate: null,
      zenDetails: {
        remainingDuration: 60,
      },
    },
  ];

  const result = generateWeeklySchedule({
    tasks,
    availability,
    startDate: new Date("2026-11-04T00:00:00+05:30"),
  });

  assert.equal(result.schedules.length, 1);

  const schedule = result.schedules[0];

  const localDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(schedule.date);

  assert.equal(localDate, "2026-11-04");

  const session = schedule.sessions[0];

  const localStart = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(session.startTime);

  assert.equal(localStart, "09:00");
});