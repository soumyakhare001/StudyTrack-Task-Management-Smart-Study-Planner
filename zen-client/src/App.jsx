
import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import Sidebar from './components/layout/Sidebar.jsx'
import Header from './components/layout/Header.jsx'

import Dashboard from './pages/Dashboard.jsx'
import Schedule from './pages/Schedule.jsx'
import FocusSession from './pages/FocusSession.jsx'
import Analytics from './pages/Analytics.jsx'
import Preferences from './pages/Preferences.jsx'

import api from './services/api'

function App() {
  const [authStatus, setAuthStatus] = useState('checking')

  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        const response = await api.get('/check-auth')

        if (response.data?.isAuthenticated) {
          setAuthStatus('authenticated')
        } else {
          setAuthStatus('unauthenticated')
        }
      } catch (error) {
        console.error(
          'Zen authentication check failed:',
          error.response?.data || error.message
        )

        setAuthStatus('unauthenticated')
      }
    }

    checkAuthentication()
  }, [])

  // Wait until authentication is verified
  if (authStatus === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f7fc]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />

          <p className="mt-4 font-medium text-violet-700">
            Preparing your Zen space...
          </p>
        </div>
      </div>
    )
  }

  // Redirect unauthenticated users to StudyTrack login
  if (authStatus === 'unauthenticated') {
    window.location.replace('http://localhost:5173/signin')
    return null
  }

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
  )
}

export default App
