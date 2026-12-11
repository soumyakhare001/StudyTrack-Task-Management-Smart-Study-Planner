
import { useEffect, useState } from 'react';
import axios from 'axios';

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router';

import Home from './components/Home.jsx';
import ShowTask from './components/ShowTask.jsx';
import Signin from './components/Signin.jsx';
import Login from './components/Login.jsx';
import AddTask from './components/AddTask.jsx';
import EditTask from './components/EditTask.jsx';
import DeadlineManager from './components/Deadline.jsx';
import LandingPage from './components/LandingPage.jsx';
import ForgotPassword from './components/ForgotPassword';
import VerifyResetOTP from './components/VerifyResetOTP';
import ResetPassword from './components/ResetPassword';

import AdminLogin from './pages/admin/AdminLogin.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminSidebar from './components/admin/AdminSidebar.jsx';

export const serverurl = "https://task-management-system-5n39.onrender.com";

function EntryRoute() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    axios.get(`${serverurl}/api/check-auth`, {
      withCredentials: true
    })
      .then(() => setAuthenticated(true))
      .catch(() => setAuthenticated(false))
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <p>Checking session...</p>;

  return authenticated
    ? <Navigate to="/home" replace />
    : <Navigate to="/landingpage" replace />;
}

function AdminLayout() {
  return (
    <div className="min-h-screen bg-[#f8f7fc] md:flex">
      <AdminSidebar />

      <main className="min-w-0 flex-1 p-5 pt-20 md:p-8">
        <div className="mx-auto w-full max-w-[1600px]">
          <AdminDashboard />
        </div>
      </main>
    </div>
  );
}

function AdminProtectedRoute() {
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    axios.get(`${serverurl}/api/admin/check-auth`, {
      withCredentials: true
    })
      .then((response) => {
        if (active) {
          setIsAdmin(response.data?.isAuthenticated === true);
        }
      })
      .catch(() => {
        if (active) {
          setIsAdmin(false);
        }
      })
      .finally(() => {
        if (active) {
          setChecking(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="font-medium text-violet-700">
          Verifying admin access...
        </p>
      </div>
    );
  }

  return isAdmin
    ? <AdminLayout />
    : <Navigate to="/admin/login" replace />;
}

function App() {
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);

  const handleAdminLoginSuccess = () => {
    setAdminAuthenticated(true);
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Landing page */}
        <Route path="/" element={<LandingPage />} />

        {/* Normal user routes */}
        <Route path="/home" element={<Home />} />
        <Route path="/show" element={<ShowTask />} />
        <Route path="/signin" element={<Signin />} />
        <Route path="/login" element={<Login />} />
        <Route path="/addTask" element={<AddTask />} />
        <Route path="/edittask/:id" element={<EditTask />} />
        <Route path="/deadlines" element={<DeadlineManager />} />
        <Route path="/landingpage" element={<LandingPage />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route
          path="/verify-reset-otp"
          element={<VerifyResetOTP />}
        />
        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        {/* Admin login */}
        <Route
          path="/admin/login"
          element={
            adminAuthenticated
              ? <Navigate to="/admin" replace />
              : <AdminLogin onLoginSuccess={handleAdminLoginSuccess} />
          }
        />

        {/* Protected admin dashboard */}
        <Route
          path="/admin/*"
          element={<AdminProtectedRoute />}
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
