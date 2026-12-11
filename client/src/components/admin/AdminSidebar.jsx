
import { useState } from 'react';
import { useNavigate } from 'react-router';
import axios from 'axios';

import {
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  Menu,
  X
} from 'lucide-react';

const serverurl = 'https://task-management-system-5n39.onrender.com';

function AdminSidebar({ onLogout }) {
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const handleLogout = async () => {
    try {
      setLoggingOut(true);

      const response = await axios.post(
        `${serverurl}/api/logout`,
        {},
        { withCredentials: true }
      );

      console.log('Logout response:', response.data);

      onLogout?.();
      navigate('/landingpage', { replace: true });

    } catch (error) {
      console.error('Admin logout failed:', error.response?.data || error.message);
      setLoggingOut(false);
    }
  };


  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-4 z-40 rounded-xl bg-white p-3 text-[#68449f] shadow md:hidden"
        aria-label="Open admin menu"
      >
        <Menu size={22} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <button
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu overlay"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#eee8f7] bg-white transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >

        {/* Brand */}
        <div className="flex items-center justify-between border-b border-[#eee8f7] px-6 py-6">

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#f1eafa] p-2 text-[#7850b9]">
              <ShieldCheck size={23} />
            </div>

            <div>
              <h2 className="font-bold text-[#302344]">
                StudyTrack
              </h2>

              <p className="text-xs text-[#8055c7]">
                Admin Console
              </p>
            </div>
          </div>

          <button
            onClick={() => setMobileOpen(false)}
            className="text-gray-400 md:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>

        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-7">

          <p className="mb-3 px-3 text-xs font-semibold tracking-wider text-gray-400">
            MANAGEMENT
          </p>

          <button
            onClick={() => {
              navigate('/admin');
              setMobileOpen(false);
            }}
            className="flex w-full items-center gap-3 rounded-xl bg-[#f2ebfc] px-4 py-3 text-sm font-semibold text-[#68449f]"
          >
            <LayoutDashboard size={19} />
            Dashboard
          </button>

        </nav>

        {/* Logout section */}
        <div className="border-t border-[#eee8f7] p-4">

          <div className="mb-4 rounded-xl bg-[#f8f5fc] p-3">
            <p className="text-sm font-semibold text-[#302344]">
              Administrator
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Platform management
            </p>
          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut size={18} />

            {loggingOut ? 'Logging out...' : 'Logout'}
          </button>

        </div>

      </aside>
    </>
  );
}

export default AdminSidebar;
