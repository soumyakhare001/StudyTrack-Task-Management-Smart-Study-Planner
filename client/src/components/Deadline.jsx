
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { Link } from "react-router";
import {
  CalendarClock,
  CheckCircle,
  Clock,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { serverurl } from "../App";

function DeadlineManager() {
  const [deadlines, setDeadlines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDeadlines = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(`${serverurl}/api/deadlines`, {
        withCredentials: true,
      });

      const data = response.data;

      let tasks = [];

      if (Array.isArray(data)) {
        tasks = data;
      } else if (Array.isArray(data?.tasks)) {
        tasks = data.tasks;
      } else if (Array.isArray(data?.deadlines)) {
        tasks = data.deadlines;
      }

      setDeadlines(tasks);
    } catch (err) {
      console.error("Error fetching deadlines:", err);

      setDeadlines([]);
      setError(
        err.response?.data?.message ||
          "Unable to load deadlines. Please check your server and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDeadlines();
  }, [fetchDeadlines]);

  const getDeadlineStatus = (dueDate, status) => {
    if (status?.toLowerCase() === "completed") {
      return {
        label: "Completed",
        style: "bg-green-100 text-green-700",
      };
    }

    if (!dueDate) {
      return {
        label: "No deadline",
        style: "bg-gray-100 text-gray-600",
      };
    }

    const due = new Date(dueDate);
    const today = new Date();

    if (Number.isNaN(due.getTime())) {
      return {
        label: "Invalid date",
        style: "bg-gray-100 text-gray-600",
      };
    }

    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);

    if (due < today) {
      return {
        label: "Overdue",
        style: "bg-red-100 text-red-700",
      };
    }

    if (due.getTime() === today.getTime()) {
      return {
        label: "Due today",
        style: "bg-amber-100 text-amber-700",
      };
    }

    return {
      label: "Upcoming",
      style: "bg-purple-100 text-purple-700",
    };
  };

  const formatDate = (date) => {
    if (!date) return "No deadline";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Invalid date";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const overdueCount = deadlines.filter((task) => {
    if (!task.dueDate || task.status?.toLowerCase() === "completed") {
      return false;
    }

    const due = new Date(task.dueDate);

    if (Number.isNaN(due.getTime())) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);

    return due < today;
  }).length;

  const todayCount = deadlines.filter((task) => {
    if (!task.dueDate || task.status?.toLowerCase() === "completed") {
      return false;
    }

    const due = new Date(task.dueDate);

    if (Number.isNaN(due.getTime())) return false;

    const today = new Date();
    due.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    return due.getTime() === today.getTime();
  }).length;

  const completedCount = deadlines.filter(
    (task) => task.status?.toLowerCase() === "completed"
  ).length;

  const sortedDeadlines = [...deadlines].sort((a, b) => {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;

    return new Date(a.dueDate) - new Date(b.dueDate);
  });

  return (
    <div className="min-h-screen bg-[#f5edff] p-4 sm:p-6 lg:p-10">
      <div className="mx-auto max-w-6xl">
        {/* Navigation buttons */}
        <div className="mb-6 flex flex-wrap gap-3">
          <Link
            to="/home"
            className="rounded-xl bg-[#816bf1] px-5 py-2.5 font-semibold text-white transition hover:bg-[#725be0]"
          >
            Dashboard
          </Link>

          <Link
            to="/show"
            className="rounded-xl border border-[#816bf1] bg-white px-5 py-2.5 font-semibold text-[#725be0] transition hover:bg-[#eee7ff]"
          >
            All Tasks
          </Link>
        </div>

        {/* Page heading */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-3">
              <div className="rounded-2xl bg-[#816bf1] p-3 text-white">
                <CalendarClock size={28} />
              </div>

              <h1 className="text-3xl font-bold text-[#252039] sm:text-4xl">
                Deadline Manager
              </h1>
            </div>

            <p className="text-gray-600">
              Keep track of your deadlines and stay on schedule.
            </p>
          </div>

          <button
            onClick={fetchDeadlines}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white px-4 py-3 font-semibold text-[#725be0] transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Summary cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-medium text-gray-600">Overdue</p>
              <AlertCircle className="text-red-500" size={23} />
            </div>

            <p className="text-3xl font-bold text-red-600">
              {overdueCount}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Tasks past their deadlines
            </p>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-medium text-gray-600">Due Today</p>
              <Clock className="text-amber-500" size={23} />
            </div>

            <p className="text-3xl font-bold text-amber-600">
              {todayCount}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Tasks to focus on today
            </p>
          </div>

          <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-medium text-gray-600">Completed</p>
              <CheckCircle className="text-green-500" size={23} />
            </div>

            <p className="text-3xl font-bold text-green-600">
              {completedCount}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Tasks completed
            </p>
          </div>
        </div>

        {/* Deadline list */}
        <div className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-purple-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold text-[#252039]">
              Your Deadlines
            </h2>

            <Link
              to="/addTask"
              className="w-fit rounded-lg bg-[#816bf1] px-4 py-2 font-semibold text-white transition hover:bg-[#725be0]"
            >
              + Add Task
            </Link>
          </div>

          {loading ? (
            <div className="p-10 text-center text-gray-500">
              Loading deadlines...
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="mb-4 text-red-600">{error}</p>

              <button
                onClick={fetchDeadlines}
                className="rounded-lg bg-[#816bf1] px-4 py-2 font-semibold text-white hover:bg-[#725be0]"
              >
                Try Again
              </button>
            </div>
          ) : sortedDeadlines.length === 0 ? (
            <div className="p-10 text-center">
              <CalendarClock
                size={42}
                className="mx-auto mb-3 text-purple-300"
              />

              <h3 className="mb-2 text-lg font-semibold text-gray-700">
                No deadlines yet
              </h3>

              <p className="mb-5 text-gray-500">
                You haven't added any tasks yet. Create a task to start
                tracking your deadlines.
              </p>

              <Link
                to="/addTask"
                className="inline-block rounded-xl bg-[#816bf1] px-5 py-3 font-semibold text-white hover:bg-[#725be0]"
              >
                Create a Task
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-purple-50">
              {sortedDeadlines.map((task) => {
                const deadlineStatus = getDeadlineStatus(
                  task.dueDate,
                  task.status
                );

                return (
                  <div
                    key={task._id}
                    className="flex flex-col gap-4 p-5 transition hover:bg-purple-50/50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <h3 className="break-words text-lg font-semibold text-[#302847]">
                          {task.TaskTittle || task.title || "Untitled task"}
                        </h3>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${deadlineStatus.style}`}
                        >
                          {deadlineStatus.label}
                        </span>
                      </div>

                      <p className="mb-2 break-words text-sm text-gray-600">
                        {task.discription ||
                          task.description ||
                          "No description provided."}
                      </p>

                      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-500">
                        <span>
                          Subject: {task.subject || "Not specified"}
                        </span>

                        <span>
                          Priority: {task.periority || task.priority || "Not specified"}
                        </span>

                        <span>
                          Due: {formatDate(task.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <p className="mt-5 text-center text-sm text-gray-500">
          Small steps every day lead to big results.
        </p>
      </div>
    </div>
  );
}

export default DeadlineManager;
