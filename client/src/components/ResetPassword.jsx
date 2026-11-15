
import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router";
import axios from "axios";
import { serverurl } from "../App";

function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();

  const resetToken = location.state?.resetToken || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleReset = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!resetToken) {
      setError("Reset session expired. Please request a new OTP.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${serverurl}/api/reset-password`,
        {
          resetToken,
          newPassword,
          confirmPassword
        },
        { withCredentials: true }
      );

      setSuccess(response.data.message || "Password reset successfully!");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5edff] flex items-center justify-center p-4">

      <div className="w-full max-w-md rounded-2xl bg-white p-7 sm:p-10 shadow-xl">

        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#f0ebff] text-2xl">
            🔒
          </div>

          <h1 className="text-3xl font-bold text-[#252525]">
            Reset Password
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#777777]">
            Create a new password for your StudyTrack account.
          </p>
        </div>

        <form onSubmit={handleReset} className="flex flex-col gap-5">

          {/* New Password */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="newPassword"
              className="text-sm font-semibold text-[#383838]"
            >
              New Password
            </label>

            <input
              id="newPassword"
              type="password"
              placeholder="Enter new password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#e5e1e1] bg-[#fdfcfd] px-4 outline-none focus:border-[#b9b0c9] focus:ring-2 focus:ring-[#b9b0c9]/20"
            />
          </div>

          {/* Confirm Password */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="confirmPassword"
              className="text-sm font-semibold text-[#383838]"
            >
              Confirm New Password
            </label>

            <input
              id="confirmPassword"
              type="password"
              placeholder="Confirm new password"
              autoComplete="new-password"
              maxLength={128}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#e5e1e1] bg-[#fdfcfd] px-4 outline-none focus:border-[#b9b0c9] focus:ring-2 focus:ring-[#b9b0c9]/20"
            />
          </div>

          {!resetToken && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              Reset session is missing. Please request a new OTP.
            </p>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !resetToken || !!success}
            className="h-12 w-full rounded-xl bg-[#816bf1] font-semibold text-white hover:bg-[#725be0] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Updating Password..." : "Reset Password"}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-[#777777]">
          Remember your password?{" "}
          <Link
            to="/login"
            className="font-semibold text-[#725be0] hover:underline"
          >
            Login
          </Link>
        </p>

      </div>
    </div>
  );
}

export default ResetPassword;
