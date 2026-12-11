
import { useEffect, useState } from 'react';
import {
  Navigate,
  Route,
  Routes
} from 'react-router-dom';

import Sidebar from './components/layout/Sidebar.jsx';
import Header from './components/layout/Header.jsx';

import Dashboard from './pages/Dashboard.jsx';
import Schedule from './pages/Schedule.jsx';
import FocusSession from './pages/FocusSession.jsx';
import Analytics from './pages/Analytics.jsx';
import Preferences from './pages/Preferences.jsx';

import api from './services/api';

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8f7fc]">
      <div className="text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />

        <p className="mt-4 font-medium text-violet-700">
          Preparing your workspace...
        </p>
      </div>
    </div>
  );
}

function RedirectToSignin() {
  useEffect(() => {
    window.location.replace('https://task-management-system-five-pink.vercel.app/signin');
  }, []);

  return null;
}

function UserLayout() {
  return (
    <div className="min-h-screen bg-[#f8f7fc] md:flex">
      <Sidebar />

      <div className="min-w-0 flex-1">
        <Header />

        <main className="mx-auto w-full max-w-[1600px] p-5 md:p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/focus" element={<FocusSession />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/preferences" element={<Preferences />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  const [authStatus, setAuthStatus] = useState('checking');

  useEffect(() => {
    let active = true;

    const checkAuthentication = async () => {
      try {
        const response = await api.get('/check-auth');

        if (active) {
          setAuthStatus(
            response.data?.isAuthenticated
              ? 'authenticated'
              : 'unauthenticated'
          );
        }
      } catch (error) {
        if (active) {
          setAuthStatus('unauthenticated');
        }
      }
    };

    checkAuthentication();

    return () => {
      active = false;
    };
  }, []);

  if (authStatus === 'checking') {
    return <LoadingScreen />;
  }

  return (
    <Routes>
      <Route
        path="/*"
        element={
          authStatus === 'unauthenticated' ? (
            <RedirectToSignin />
          ) : (
            <UserLayout />
          )
        }
      />
    </Routes>
  );
}

export default App;
