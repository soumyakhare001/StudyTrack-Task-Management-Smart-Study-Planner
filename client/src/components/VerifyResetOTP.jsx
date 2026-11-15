
import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router";
import axios from "axios";
import { serverurl } from "../App";

function VerifyResetOTP() {
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");

    if (!email) {
      setError("Email is missing. Please request a new OTP.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${serverurl}/api/verify-reset-otp`,
        { email, otp },
        { withCredentials: true }
      );

      const resetToken = response.data.resetToken;

      if (!resetToken) {
        setError("Reset token was not received. Please try again.");
        return;
      }

      navigate("/reset-password", {
        state: { resetToken }
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "OTP verification failed. Please try again."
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
            ✉️
          </div>

          <h1 className="text-3xl font-bold text-[#252525]">
            Verify OTP
          </h1>

          <p className="mt-3 text-sm text-[#777777]">
            Enter the 6-digit OTP sent to
          </p>

          <p className="mt-1 font-semibold text-[#725be0] break-all">
            {email || "Email not found"}
          </p>
        </div>

        <form onSubmit={handleVerify} className="flex flex-col gap-5">

          <div className="flex flex-col gap-2">
            <label
              htmlFor="otp"
              className="text-sm font-semibold text-[#383838]"
            >
              One-Time Password
            </label>

            <input
              id="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              required
              className="h-14 w-full rounded-xl border border-[#e5e1e1] bg-[#fdfcfd] px-4 text-center text-2xl tracking-[0.5em] outline-none focus:border-[#b9b0c9] focus:ring-2 focus:ring-[#b9b0c9]/20"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !email}
            className="h-12 w-full rounded-xl bg-[#816bf1] font-semibold text-white hover:bg-[#725be0] disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-[#777777]">
          <Link
            to="/forgot-password"
            className="font-semibold text-[#725be0] hover:underline"
          >
            Request a new OTP
          </Link>
        </p>

      </div>
    </div>
  );
}

export default VerifyResetOTP;
