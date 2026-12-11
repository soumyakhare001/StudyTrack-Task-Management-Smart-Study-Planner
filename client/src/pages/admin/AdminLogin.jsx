
import { useState } from 'react';
import { useNavigate } from 'react-router';
import axios from 'axios';
import {
  ShieldCheck,
  Eye,
  EyeOff,
  LockKeyhole
} from 'lucide-react';

const serverurl = 'https://task-management-system-5n39.onrender.com';

function AdminLogin({ onLoginSuccess }) {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError('');

      const response = await axios.post(
        `${serverurl}/api/admin/login`,
        {
          email: email.trim(),
          password
        },
        {
          withCredentials: true
        }
      );

      // Update admin authentication state in the parent App
      onLoginSuccess?.(response.data);

      navigate('/admin', { replace: true });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        (err.response
          ? 'Unable to login as admin'
          : 'Server is not responding. Please try again.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8f7fc] px-4 py-10">

      <div className="w-full max-w-md rounded-3xl border border-[#eee8f7] bg-white p-7 shadow-xl sm:p-9">

        {/* Icon */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f1eafa] text-[#7850b9]">
          <ShieldCheck size={32} />
        </div>

        {/* Heading */}
        <div className="mt-6 text-center">
          <p className="text-sm font-semibold tracking-widest text-[#8055c7]">
            STUDYTRACK
          </p>

          <h1 className="mt-2 text-2xl font-bold text-[#302344]">
            Admin Portal
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Sign in to manage your platform
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">

          {/* Email */}
          <div>
            <label
              htmlFor="admin-email"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Admin email
            </label>

            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter admin email"
              required
              autoComplete="username"
              disabled={loading}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#9670ce] focus:ring-2 focus:ring-[#9670ce]/20 disabled:opacity-60"
            />
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="admin-password"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Password
            </label>

            <div className="relative">

              <LockKeyhole
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                autoComplete="current-password"
                disabled={loading}
                className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-12 text-sm outline-none transition focus:border-[#9670ce] focus:ring-2 focus:ring-[#9670ce]/20 disabled:opacity-60"
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                disabled={loading}
              >
                {showPassword
                  ? <EyeOff size={18} />
                  : <Eye size={18} />
                }
              </button>

            </div>
          </div>

          {/* Error */}
          {error && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-sm text-red-600"
            >
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center rounded-xl bg-[#7850b9] px-4 py-3 font-semibold text-white transition hover:bg-[#68449f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign in to Admin Panel'}
          </button>

        </form>

        <p className="mt-7 text-center text-xs text-gray-400">
          Restricted access · Authorized administrators only
        </p>

      </div>
    </div>
  );
}

export default AdminLogin;
