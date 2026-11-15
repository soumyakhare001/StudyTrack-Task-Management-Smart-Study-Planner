
import { useState } from "react";
import { useNavigate, Link } from "react-router";
import axios from "axios";
import { serverurl } from "../App";

function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      await axios.post(
        `${serverurl}/api/forgot-password`,
        { email: email.trim() },
        { withCredentials: true }
      );

      navigate("/verify-reset-otp", {
        state: { email: email.trim() }
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to process your request. Please try again."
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
            🔐
          </div>

          <h1 className="text-3xl font-bold text-[#252525]">
            Forgot Password?
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#777777]">
            Don't worry! Enter your registered email address.
            We'll send you an OTP to reset your password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">

          <div className="flex flex-col gap-2">
            <label
              htmlFor="email"
              className="text-sm font-semibold text-[#383838]"
            >
              Email Address
            </label>

            <input
              id="email"
              type="email"
              placeholder="Enter your registered email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#e5e1e1] bg-[#fdfcfd] px-4 outline-none focus:border-[#b9b0c9] focus:ring-2 focus:ring-[#b9b0c9]/20"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {message && (
            <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-[#816bf1] font-semibold text-white hover:bg-[#725be0] disabled:opacity-60"
          >
            {loading ? "Sending OTP..." : "Send OTP"}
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

export default ForgotPassword;
