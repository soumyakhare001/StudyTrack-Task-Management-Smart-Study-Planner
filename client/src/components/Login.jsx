
import { serverurl } from '../App';
import studyImg from '../assets/studyImg.png';

import axios from 'axios';
import { useState, useEffect } from 'react';
import { Navigate, useNavigate, Link } from 'react-router';

function Login() {
  const navigate = useNavigate();

  const [email, setemail] = useState("");
  const [password, setpassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    axios.get(`${serverurl}/api/check-auth`, {
      withCredentials: true
    })
      .then(() => {
        if (active) setAuthenticated(true);
      })
      .catch(() => {
        if (active) setAuthenticated(false);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const Loginhandeler = async (e) => {
    e.preventDefault();

    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      await axios.post(
        `${serverurl}/api/login`,
        { email, password },
        { withCredentials: true }
      );

      navigate('/home');
    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to login. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  if (checking) return <p>Checking session...</p>;

  if (authenticated) {
    return <Navigate to="/home" replace />;
  }

  return (
    <div className="min-h-screen bg-[#f5edff] flex items-center justify-center p-3 sm:p-6">

      {/* Main Card */}
      <div className="flex w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-[0_8px_35px_rgba(0,0,0,0.08)] md:min-h-[650px] md:flex-row">

        {/* Left Image Panel */}
        <div
          className="relative hidden min-h-[300px] bg-cover bg-center bg-no-repeat sm:block md:min-h-[650px] md:w-1/2"
          style={{ backgroundImage: `url(${studyImg})` }}
        >
          <div className="absolute inset-0 bg-black/5" />
        </div>

        {/* Right Form Panel */}
        <div className="flex w-full flex-col justify-center gap-4 p-6 sm:p-10 md:w-1/2 md:p-8 lg:p-12">

          {/* Heading */}
          <div className="mb-2">
            <h1 className="text-3xl font-bold leading-tight text-[#252525] sm:text-4xl">
              Login To Your Account
            </h1>

            <p className="mt-3 text-base leading-relaxed text-[#777777] sm:text-lg">
              “Welcome back! Every small step brings you closer to your goals.” ✨
            </p>
          </div>

          <form onSubmit={Loginhandeler} className="flex flex-col gap-4">

            {/* Email */}
            <div className="flex flex-col gap-2">
              <label
                htmlFor="email"
                className="text-sm font-semibold text-[#383838] sm:text-base"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                autoComplete="email"
                required
                className="h-12 w-full rounded-xl border border-[#e5e1e1] bg-[#fdfcfd] px-4 text-base outline-none placeholder:text-[#999999] focus:border-[#b9b0c9] focus:ring-2 focus:ring-[#b9b0c9]/20"
                value={email}
                onChange={(e) => setemail(e.target.value)}
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-2">
              <label
                htmlFor="password"
                className="text-sm font-semibold text-[#383838] sm:text-base"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className="h-12 w-full rounded-xl border border-[#e5e1e1] bg-[#fdfcfd] px-4 text-base outline-none placeholder:text-[#999999] focus:border-[#b9b0c9] focus:ring-2 focus:ring-[#b9b0c9]/20"
                value={password}
                onChange={(e) => setpassword(e.target.value)}
              />
            </div>

            {/* Forgot Password */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
                className="text-sm font-semibold text-[#725be0] hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="mt-1 h-12 w-full rounded-xl bg-[#816bf1] text-base font-semibold text-white shadow-sm shadow-[#816bf1]/20 hover:bg-[#725be0] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Logging in..." : "Login"}
            </button>

          </form>

          {/* Signup Link */}
          <p className="text-center text-sm text-[#777777]">
            Don't have an account?{' '}
            <Link
              to="/signin"
              className="font-semibold text-[#725be0] underline-offset-4 hover:underline"
            >
              Sign Up
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
}

export default Login;
