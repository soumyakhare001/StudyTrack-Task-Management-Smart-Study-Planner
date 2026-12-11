
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import axios from "axios";
import { serverurl } from "../App";

import { FiBookOpen } from "react-icons/fi";
import { FaCheck } from "react-icons/fa";

import {
  Zap,
  CalendarDays,
  Plus,
  ListTodo,
  Settings,
  X,
  Mail,
  KeyRound,
  LogOut,
  Trash2,
  ChevronRight,
  ArrowLeft
} from "lucide-react";

function Home() {
  const navigate = useNavigate();
  const location = useLocation();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [accountMessage, setAccountMessage] = useState("");
  const [accountLoading, setAccountLoading] = useState(false);

  // Settings states
  const [showSettings, setShowSettings] = useState(false);
  const [activeSetting, setActiveSetting] = useState("");

  // Email change states
  const [emailPassword, setEmailPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");

  // Password visibility states
  const [showEmailPassword, setShowEmailPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password change states
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Fetch tasks
  const getTasks = useCallback(async () => {
    setLoading(true);

    try {
      const response = await axios.get(
        `${serverurl}/api/alltask`,
        { withCredentials: true }
      );

      if (Array.isArray(response.data)) {
        setTasks(response.data);
        setError("");
      } else {
        setTasks([]);
        setError("Unexpected task data received from server.");
      }

    } catch (err) {
      console.error(
        "Fetch tasks failed:",
        err.response?.data || err.message
      );

      if (err.response?.status === 401) {
        navigate("/signin", { replace: true });
        return;
      }

      setError("Unable to load tasks. Please try again.");

    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (location.pathname === "/home") {
      getTasks();
    }
  }, [location.pathname, getTasks]);

  // Open Zen
  const openZen = () => {
    window.location.href =  "https://study-track-task-management-smart-s-rho.vercel.app";
  };

  // Logout
  const handleLogout = async () => {
    try {
      setAccountLoading(true);
      setAccountMessage("");

      await axios.post(
        `${serverurl}/api/logout`,
        {},
        { withCredentials: true }
      );

      navigate("/", { replace: true });

    } catch (err) {
      setAccountMessage(
        err.response?.data?.message ||
        "Logout failed. Please try again."
      );

    } finally {
      setAccountLoading(false);
    }
  };

  // Delete Account
  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete your account and all your tasks?"
    );

    if (!confirmed) return;

    const Username = window.prompt(
      "Enter your username to confirm account deletion:"
    );

    if (Username === null || !Username.trim()) return;

    const password = window.prompt(
      "Enter your password to confirm account deletion:"
    );

    if (password === null || !password) return;

    try {
      setAccountLoading(true);
      setAccountMessage("");

      await axios.delete(`${serverurl}/api/delete`, {
        data: {
          Username: Username.trim(),
          password
        },
        withCredentials: true
      });

      navigate("/signin", { replace: true });

    } catch (err) {
      setAccountMessage(
        err.response?.data?.message ||
        "Account deletion failed. Please try again."
      );

    } finally {
      setAccountLoading(false);
    }
  };

  // CHANGE EMAIL - PASSWORD VERIFICATION
  const handleChangeEmail = async () => {
    if (!emailPassword || !newEmail.trim()) {
      setAccountMessage("Please fill in all email change fields.");
      return;
    }

    try {
      setAccountLoading(true);
      setAccountMessage("");

      const response = await axios.post(
        `${serverurl}/api/change-email`,
        {
          currentPassword: emailPassword,
          newEmail: newEmail.trim()
        },
        { withCredentials: true }
      );

      setEmailPassword("");
      setNewEmail("");
      setShowEmailPassword(false);

      setAccountMessage(
        response.data?.message ||
        "Email changed successfully."
      );

    } catch (err) {
      setAccountMessage(
        err.response?.data?.message ||
        "Unable to change email. Please try again."
      );

    } finally {
      setAccountLoading(false);
    }
  };

  // Change account password
  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      setAccountMessage("Please fill in all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setAccountMessage("New password and confirm password do not match.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setAccountMessage("Password must contain 8 to 128 characters.");
      return;
    }

    try {
      setAccountLoading(true);
      setAccountMessage("");

      const response = await axios.patch(
        `${serverurl}/api/change-password`,
        { currentPassword, newPassword, confirmPassword },
        { withCredentials: true }
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);

      setAccountMessage(
        response.data?.message ||
        "Password changed successfully."
      );

      try {
        await axios.post(
          `${serverurl}/api/logout`,
          {},
          { withCredentials: true }
        );
      } catch (logoutError) {
        console.error(
          "Logout after password change failed:",
          logoutError
        );
      }

      navigate("/signin", { replace: true });

    } catch (err) {
      setAccountMessage(
        err.response?.data?.message ||
        "Unable to change password. Please try again."
      );

    } finally {
      setAccountLoading(false);
    }
  };

  // Task calculations
  const isCompleted = (task) =>
    String(task.status ?? "").trim().toLowerCase() === "completed";

  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(isCompleted).length;

  const pendingTasks = tasks.filter(
    (task) => !isCompleted(task)
  ).length;

  const priorityTasks = tasks
    .filter(
      (task) =>
        !isCompleted(task) &&
        ["high", "medium"].includes(
          String(task.periority ?? "").trim().toLowerCase()
        )
    )
    .sort((a, b) => {
      const priority = { high: 0, medium: 1 };

      return (
        priority[String(a.periority).trim().toLowerCase()] -
        priority[String(b.periority).trim().toLowerCase()]
      );
    })
    .slice(0, 5);

  // Summary cards
  const summaryCards = [
    {
      title: "Total Tasks",
      count: totalTasks,
      icon: <FiBookOpen size={22} />,
      style: "bg-violet-100 text-violet-700"
    },
    {
      title: "Pending Tasks",
      count: pendingTasks,
      icon: <span className="text-2xl">◷</span>,
      style: "bg-amber-100 text-amber-700"
    },
    {
      title: "Completed Tasks",
      count: completedTasks,
      icon: <FaCheck size={22} />,
      style: "bg-emerald-100 text-emerald-700"
    }
  ];

  // Close settings
  const closeSettings = () => {
    setShowSettings(false);
    setActiveSetting("");
    setAccountMessage("");

    setEmailPassword("");
    setNewEmail("");

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    setShowEmailPassword(false);
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  // Settings options
  const settingOptions = [
    {
      id: "email",
      title: "Change Email",
      description: "Update your registered email",
      icon: Mail
    },
    {
      id: "password",
      title: "Change Password",
      description: "Update your account password",
      icon: KeyRound
    }
  ];

  return (
    <main className="min-h-screen bg-[#faf9ff] px-4 py-7 text-[#292443] sm:px-8 sm:py-10">

      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <header className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

          <div>
            <p className="mb-2 text-xs font-bold tracking-[2px] text-violet-500">
              YOUR PERSONAL STUDY SPACE
            </p>

            <h1 className="text-3xl font-bold sm:text-4xl">
              Welcome to your study space!{" "}
              <span className="text-violet-500">✦</span>
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              A little progress every day adds up.
            </p>
          </div>

          {/* Header Icon Actions */}
          <div className="flex items-center gap-3">

            <button
              onClick={openZen}
              title="Open Zen"
              aria-label="Open Zen"
              className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-r from-violet-600 to-purple-500 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <Zap size={21} />
            </button>

            <button
              onClick={() => navigate("/deadlines")}
              title="Deadline Manager"
              aria-label="Deadline Manager"
              className="grid h-12 w-12 place-items-center rounded-xl border border-violet-200 bg-white text-violet-700 transition hover:bg-violet-50"
            >
              <CalendarDays size={21} />
            </button>

            <button
              onClick={() => navigate("/addTask")}
              title="Add Task"
              aria-label="Add Task"
              className="grid h-12 w-12 place-items-center rounded-xl border border-violet-200 bg-white text-violet-700 transition hover:bg-violet-50"
            >
              <Plus size={23} />
            </button>

            <button
              onClick={() => navigate("/show")}
              title="View All Tasks"
              aria-label="View All Tasks"
              className="grid h-12 w-12 place-items-center rounded-xl border border-violet-200 bg-white text-violet-700 transition hover:bg-violet-50"
            >
              <ListTodo size={21} />
            </button>

            <button
              onClick={() => setShowSettings(true)}
              title="Settings"
              aria-label="Settings"
              className="grid h-12 w-12 place-items-center rounded-xl border border-gray-200 bg-white text-gray-600 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
            >
              <Settings size={21} />
            </button>

          </div>
        </header>

        {/* Account Messages */}
        {accountMessage && (
          <p
            role="alert"
            aria-live="polite"
            className="mb-5 rounded-xl border border-violet-200 bg-violet-50 p-3 text-sm text-violet-700"
          >
            {accountMessage}
          </p>
        )}

        {/* Summary Cards */}
        <section className="mb-9 grid grid-cols-1 gap-4 sm:grid-cols-3">

          {summaryCards.map((card) => (
            <article
              key={card.title}
              className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm"
            >
              <div
                className={`mb-4 grid h-11 w-11 place-items-center rounded-xl ${card.style}`}
              >
                {card.icon}
              </div>

              <p className="text-sm text-gray-500">
                {card.title}
              </p>

              <h2 className="mt-1 text-3xl font-bold">
                {card.count}
              </h2>
            </article>
          ))}

        </section>

        {/* Focus List */}
        <section className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-7">

          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

            <div>
              <h2 className="text-xl font-bold sm:text-2xl">
                Your Focus List{" "}
                <span className="text-violet-500">✧</span>
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Your high and medium priority tasks
              </p>
            </div>

            <button
              onClick={() => navigate("/show")}
              className="self-start rounded-lg border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-100"
            >
              View All Tasks →
            </button>

          </div>

          {loading ? (
            <p className="py-10 text-center text-gray-500">
              Loading tasks...
            </p>
          ) : error ? (
            <div className="py-8 text-center">

              <p className="text-red-500">
                {error}
              </p>

              <button
                onClick={getTasks}
                className="mt-3 rounded-lg bg-violet-100 px-4 py-2 text-violet-700"
              >
                Try Again
              </button>

            </div>
          ) : priorityTasks.length === 0 ? (
            <div className="py-10 text-center">

              <p className="text-4xl">🌷</p>

              <h3 className="mt-3 font-semibold">
                No pending high or medium priority tasks
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Your focus list will show your next priorities here.
              </p>

            </div>
          ) : (
            <div>

              {priorityTasks.map((task) => {
                const isHigh =
                  String(task.periority).trim().toLowerCase() === "high";

                return (
                  <div
                    key={task._id}
                    className="flex items-center gap-3 border-b border-gray-100 px-1 py-5 sm:gap-4"
                  >

                    <span
                      className={`h-3 w-3 shrink-0 rounded-full ${
                        isHigh ? "bg-rose-400" : "bg-amber-400"
                      }`}
                    />

                    <button
                      onClick={() => navigate(`/edittask/${task._id}`)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block truncate text-sm font-semibold text-gray-800">
                        {task.TaskTittle}
                      </span>

                      <span className="mt-1 block text-xs text-gray-500">
                        {task.subject || "General"}
                      </span>
                    </button>

                    <span
                      className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize ${
                        isHigh
                          ? "bg-rose-50 text-rose-600"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {task.periority}
                    </span>

                  </div>
                );
              })}

            </div>
          )}

          <button
            onClick={() => navigate("/show")}
            className="mt-6 w-full rounded-xl border border-dashed border-violet-300 bg-violet-50/70 px-4 py-3 font-semibold text-violet-700 transition hover:bg-violet-100"
          >
            View All Tasks →
          </button>

        </section>

        {/* Footer */}
        <footer className="py-7 text-center text-xs text-gray-400">
          Made for your little wins{" "}
          <span className="text-violet-400">♡</span>
        </footer>

      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeSettings();
            }
          }}
        >

          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">

              <div className="flex items-center gap-3">

                {activeSetting && (
                  <button
                    onClick={() => {
                      setActiveSetting("");
                      setAccountMessage("");
                    }}
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                    aria-label="Back to settings"
                  >
                    <ArrowLeft size={19} />
                  </button>
                )}

                <div>
                  <h2 className="text-xl font-bold text-[#292443]">
                    {activeSetting
                      ? settingOptions.find(
                          (item) => item.id === activeSetting
                        )?.title
                      : "Account Settings"}
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    {activeSetting
                      ? "Manage your account details"
                      : "Manage your account and security"}
                  </p>
                </div>

              </div>

              <button
                onClick={closeSettings}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
                aria-label="Close settings"
              >
                <X size={21} />
              </button>

            </div>

            {/* Settings Menu */}
            {!activeSetting ? (
              <div className="space-y-3 p-6">

                {settingOptions.map((option) => {
                  const Icon = option.icon;

                  return (
                    <button
                      key={option.id}
                      onClick={() => {
                        setActiveSetting(option.id);
                        setAccountMessage("");
                      }}
                      className="flex w-full items-center gap-4 rounded-xl border border-gray-100 p-4 text-left transition hover:border-violet-200 hover:bg-violet-50"
                    >

                      <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
                        <Icon size={21} />
                      </div>

                      <div className="flex-1">
                        <p className="font-semibold text-gray-800">
                          {option.title}
                        </p>

                        <p className="text-xs text-gray-500">
                          {option.description}
                        </p>
                      </div>

                      <ChevronRight
                        size={19}
                        className="text-gray-400"
                      />

                    </button>
                  );
                })}

                <div className="my-4 border-t border-gray-100" />

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  disabled={accountLoading}
                  className="flex w-full items-center gap-4 rounded-xl border border-gray-100 p-4 text-left text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  <div className="rounded-xl bg-gray-100 p-3">
                    <LogOut size={21} />
                  </div>

                  <div className="flex-1">
                    <p className="font-semibold">
                      {accountLoading ? "Please wait..." : "Logout"}
                    </p>

                    <p className="text-xs text-gray-500">
                      Sign out from your account
                    </p>
                  </div>
                </button>

                {/* Delete Account */}
                <button
                  onClick={handleDeleteAccount}
                  disabled={accountLoading}
                  className="flex w-full items-center gap-4 rounded-xl border border-red-100 p-4 text-left text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  <div className="rounded-xl bg-red-50 p-3">
                    <Trash2 size={21} />
                  </div>

                  <div className="flex-1">
                    <p className="font-semibold">
                      Delete Account
                    </p>

                    <p className="text-xs text-red-400">
                      Permanently delete your account and tasks
                    </p>
                  </div>
                </button>

              </div>

            ) : (

              /* Individual Settings Screens */
              <div className="space-y-5 p-6">

                {/* CHANGE EMAIL */}
                {activeSetting === "email" && (
                  <div className="space-y-4">

                    <div className="rounded-xl bg-violet-50 p-3 text-sm text-violet-700">
                      Verify your current password before changing your registered email.
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Current Password
                      </label>

                      <div className="relative">
                        <input
                          type={showEmailPassword ? "text" : "password"}
                          value={emailPassword}
                          onChange={(e) => setEmailPassword(e.target.value)}
                          placeholder="Enter your current password"
                          autoComplete="current-password"
                          disabled={accountLoading}
                          className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-16 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-gray-100"
                        />

                        <button
                          type="button"
                          onClick={() => setShowEmailPassword(!showEmailPassword)}
                          disabled={accountLoading}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-violet-600 hover:text-violet-800 disabled:opacity-50"
                        >
                          {showEmailPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        New Email Address
                      </label>

                      <input
                        type="email"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="Enter your new email"
                        autoComplete="email"
                        disabled={accountLoading}
                        className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-gray-100"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleChangeEmail}
                      disabled={
                        accountLoading ||
                        !emailPassword ||
                        !newEmail.trim()
                      }
                      className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {accountLoading
                        ? "Updating Email..."
                        : "Change Email"}
                    </button>

                    <p className="text-xs text-gray-500">
                      Your current password will be verified before your new email is saved.
                    </p>

                  </div>
                )}

                {/* CHANGE PASSWORD */}
                {activeSetting === "password" && (
                  <div className="space-y-4">

                    {/* Current Password */}
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Current Password
                      </label>

                      <div className="relative">
                        <input
                          type={showCurrentPassword ? "text" : "password"}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Enter current password"
                          autoComplete="current-password"
                          disabled={accountLoading}
                          className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-16 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-gray-100"
                        />

                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          disabled={accountLoading}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-violet-600 hover:text-violet-800 disabled:opacity-50"
                        >
                          {showCurrentPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                    </div>

                    {/* New Password */}
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        New Password
                      </label>

                      <div className="relative">
                        <input
                          type={showNewPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new password (min. 8 characters)"
                          autoComplete="new-password"
                          minLength={8}
                          maxLength={128}
                          disabled={accountLoading}
                          className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-16 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-gray-100"
                        />

                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          disabled={accountLoading}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-violet-600 hover:text-violet-800 disabled:opacity-50"
                        >
                          {showNewPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                    </div>

                    {/* Confirm New Password */}
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Confirm New Password
                      </label>

                      <div className="relative">
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm your new password"
                          autoComplete="new-password"
                          minLength={8}
                          maxLength={128}
                          disabled={accountLoading}
                          className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-16 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-gray-100"
                        />

                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          disabled={accountLoading}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-violet-600 hover:text-violet-800 disabled:opacity-50"
                        >
                          {showConfirmPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleChangePassword}
                      disabled={
                        accountLoading ||
                        !currentPassword ||
                        !newPassword ||
                        !confirmPassword
                      }
                      className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {accountLoading
                        ? "Updating Password..."
                        : "Change Password"}
                    </button>

                    <p className="text-xs text-gray-500">
                      After changing your password, you will be signed out. Please log in again with your new password.
                    </p>

                  </div>
                )}

              </div>
            )}

          </div>
        </div>
      )}

    </main>
  );
}

export default Home;
