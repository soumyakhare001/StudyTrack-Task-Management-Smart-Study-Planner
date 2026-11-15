
import { useState } from "react";
import { enableBrowserNotifications } from "../services/pushNotification";

function NotificationSettings() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleEnableNotifications = async () => {
    try {
      setLoading(true);
      setMessage("");

      await enableBrowserNotifications();

      setMessage("Browser notifications enabled successfully!");
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white p-6 shadow-md">
      <h2 className="mb-2 text-xl font-semibold">
        Notification Settings
      </h2>

      <p className="mb-4 text-gray-500">
        Enable browser notifications to receive your study reminders.
      </p>

      <button
        type="button"
        onClick={handleEnableNotifications}
        disabled={loading}
        className="rounded-xl bg-purple-600 px-5 py-3 text-white disabled:opacity-50"
      >
        {loading ? "Enabling..." : "Enable Browser Notifications"}
      </button>

      {message && (
        <p className="mt-3 text-sm text-gray-600">
          {message}
        </p>
      )}
    </div>
  );
}

export default NotificationSettings;
