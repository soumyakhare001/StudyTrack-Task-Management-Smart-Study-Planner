
import { useEffect, useState, useRef } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  Coffee,
  Brain,
  CheckCircle2,
  Timer,
  Sparkles,
  CalendarDays,
  RefreshCw,
  X,
  Clock,
  CalendarClock
} from 'lucide-react'

const API_URL = 'https://task-management-system-5n39.onrender.com/api'

function FocusSession() {
  const [sessions, setSessions] = useState([])
  const [selectedSession, setSelectedSession] = useState(null)

  const [secondsLeft, setSecondsLeft] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  const [completed, setCompleted] = useState(false)

  const [focusStarted, setFocusStarted] = useState(false)

  // Actual focus time tracking
  const [accumulatedFocusSeconds, setAccumulatedFocusSeconds] = useState(0)
  const focusStartedAtRef = useRef(null)

  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // Manual reschedule states
  const [showReschedule, setShowReschedule] = useState(false)
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('')

  const formatTime = (value) => String(value).padStart(2, '0')

  const getDuration = (session) => {
    return Number(session?.plannedDuration || 25)
  }

  const getSessionTitle = (session) => {
    return (
      session?.title ||
      session?.taskId?.TaskTittle ||
      session?.taskId?.title ||
      'Study Session'
    )
  }

  const getLocalDate = (date = new Date()) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
  }

  // Fetch sessions
  const fetchSessions = async (preserveSelection = false) => {
    try {
      setLoading(true)
      setError('')

      const previousSelectedId = preserveSelection
        ? selectedSession?._id
        : null

      const response = await fetch(`${API_URL}/zen/schedule/sessions`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to fetch sessions')
      }

      const fetchedSessions = data.sessions || []

      setSessions(fetchedSessions)

      if (previousSelectedId) {
        const updatedSelectedSession = fetchedSessions.find(
          (session) => session._id === previousSelectedId
        )

        setSelectedSession(updatedSelectedSession || null)
      } else if (!preserveSelection) {
        setSelectedSession(null)
      }

    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSessions()
  }, [])

  // Focus timer
  useEffect(() => {
    if (!isRunning || isBreak) return

    const timer = setInterval(() => {
      setSecondsLeft((previous) => {
        if (previous <= 1) {
          return 0
        }

        return previous - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isRunning, isBreak])

  // Break timer
  useEffect(() => {
    if (!isRunning || !isBreak) return

    const timer = setInterval(() => {
      setSecondsLeft((previous) => {
        if (previous <= 1) {
          return 0
        }

        return previous - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isRunning, isBreak])

  const totalSeconds = isBreak
    ? 5 * 60
    : getDuration(selectedSession) * 60

  const progress = totalSeconds > 0
    ? Math.min(
        100,
        Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100)
      )
    : 0

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60

  // Select a session
  const selectSession = (session) => {
    if (isRunning || focusStarted || actionLoading) return

    setSelectedSession(session)
    setSecondsLeft(getDuration(session) * 60)

    setCompleted(false)
    setFocusStarted(false)
    setIsBreak(false)

    setAccumulatedFocusSeconds(0)
    focusStartedAtRef.current = null

    setMessage('')
    setError('')
  }

  // Start focus session
  const startSession = async () => {
    if (!selectedSession) {
      setError('Please select a study session first.')
      return
    }

    if (focusStarted || actionLoading) return

    try {
      setActionLoading(true)
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_URL}/zen/schedule/${selectedSession._id}/start`,
        {
          method: 'PATCH',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to start session')
      }

      const updatedSession = data.session || {
        ...selectedSession,
        status: 'in-progress',
        actualStartTime: new Date().toISOString()
      }

      setSelectedSession(updatedSession)

      setSessions((previous) =>
        previous.map((session) =>
          session._id === updatedSession._id
            ? updatedSession
            : session
        )
      )

      setSecondsLeft(getDuration(updatedSession) * 60)

      // Start fresh actual-time tracking
      setAccumulatedFocusSeconds(0)
      focusStartedAtRef.current = Date.now()

      setIsBreak(false)
      setCompleted(false)
      setFocusStarted(true)
      setIsRunning(true)

      setMessage('Your focus session has started!')

    } catch (err) {
      setError(err.message || 'Unable to start session')
    } finally {
      setActionLoading(false)
    }
  }

  // Refresh session list without restarting an active session
  const handleRefresh = () => {
    if (focusStarted || isRunning || actionLoading) return

    fetchSessions(true)
  }

  // Pause or resume focus
  const toggleFocusPause = () => {
    if (!focusStarted || isBreak || actionLoading) return

    if (isRunning) {
      // Save elapsed time before pausing
      if (focusStartedAtRef.current !== null) {
        const elapsedSeconds =
          (Date.now() - focusStartedAtRef.current) / 1000

        setAccumulatedFocusSeconds((previous) =>
          previous + elapsedSeconds
        )
      }

      focusStartedAtRef.current = null
      setIsRunning(false)
      setMessage('Focus paused. Resume whenever you are ready.')

    } else {
      // Start counting again after pause
      focusStartedAtRef.current = Date.now()
      setIsRunning(true)
      setMessage('Focus resumed. Keep going!')
    }
  }

  // Complete focus session
 
const completeSession = async () => {
  if (!selectedSession || !focusStarted || actionLoading) return

  try {
    setActionLoading(true)
    setError('')
    setMessage('')

    // Calculate actual active focus time.
    // Paused time is excluded.
    let actualSeconds = accumulatedFocusSeconds

    if (isRunning && focusStartedAtRef.current !== null) {
      actualSeconds +=
        (Date.now() - focusStartedAtRef.current) / 1000
    }

    // Round to nearest second, then convert into minutes.
    const actualMinutes = Number(
      (Math.round(actualSeconds) / 60).toFixed(2)
    )

    const response = await fetch(
      `${API_URL}/zen/schedule/${selectedSession._id}/complete`,
      {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          actualDuration: actualMinutes,
          carryForward: false
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to complete session')
    }

    const updatedSession = data.session || {
      ...selectedSession,
      status: 'completed',
      actualDuration: actualMinutes
    }

    focusStartedAtRef.current = null

    setAccumulatedFocusSeconds(Math.round(actualSeconds))
    setIsRunning(false)
    setCompleted(true)
    setFocusStarted(false)
    setSecondsLeft(0)

    setSelectedSession(updatedSession)

    setSessions((previous) =>
      previous.map((session) =>
        session._id === updatedSession._id
          ? updatedSession
          : session
      )
    )

    const actualMinutesDisplay =
      `${Math.floor(Math.round(actualSeconds) / 60)} min ${Math.round(actualSeconds) % 60} sec`

    setMessage(
      `Session completed! Actual study time: ${actualMinutesDisplay}. Great work!`
    )

  } catch (err) {
    setError(err.message || 'Unable to complete session')
  } finally {
    setActionLoading(false)
  }
}

  // Reset timer only when no focus session is active
  const resetTimer = () => {
    if (focusStarted || actionLoading) return

    setIsRunning(false)
    setCompleted(false)
    setIsBreak(false)

    setAccumulatedFocusSeconds(0)
    focusStartedAtRef.current = null

    if (selectedSession) {
      setSecondsLeft(getDuration(selectedSession) * 60)
    } else {
      setSecondsLeft(25 * 60)
    }
  }

  // Start break
  const startBreak = () => {
    if (isRunning || focusStarted || actionLoading) return

    setIsBreak(true)
    setIsRunning(true)
    setCompleted(false)
    setSecondsLeft(5 * 60)
  }

  // Open reschedule modal
  const openRescheduleModal = () => {
    if (!selectedSession || isRunning || actionLoading || focusStarted) return

    if (selectedSession.status !== 'not-started') {
      setError('Only sessions that have not started can be rescheduled.')
      return
    }

    setError('')
    setMessage('')

    const sessionDate = new Date(selectedSession.startTime)

    setNewDate(getLocalDate(sessionDate))

    setNewTime(
      `${String(sessionDate.getHours()).padStart(2, '0')}:${String(
        sessionDate.getMinutes()
      ).padStart(2, '0')}`
    )

    setShowReschedule(true)
  }

  // Submit manual reschedule
  const handleReschedule = async (event) => {
    event.preventDefault()

    if (!selectedSession || !newDate || !newTime) {
      setError('Please select both date and time.')
      return
    }

    try {
      setActionLoading(true)
      setError('')
      setMessage('')

      const selectedDateTime = new Date(`${newDate}T${newTime}:00`)

      if (Number.isNaN(selectedDateTime.getTime())) {
        throw new Error('Invalid date or time.')
      }

      const response = await fetch(
        `${API_URL}/zen/schedule/${selectedSession._id}/reschedule`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            startTime: selectedDateTime.toISOString()
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to reschedule session')
      }

      const newSession = data.session

      if (!newSession?._id) {
        throw new Error('Reschedule response did not contain the new session.')
      }

      setSessions((previous) => [
        ...previous.filter(
          (session) => session._id !== selectedSession._id
        ),
        newSession
      ])

      setIsRunning(false)
      setIsBreak(false)
      setCompleted(false)
      setFocusStarted(false)
      setSecondsLeft(0)

      setAccumulatedFocusSeconds(0)
      focusStartedAtRef.current = null

      setSelectedSession(null)
      setShowReschedule(false)

      setMessage(
        `Session rescheduled successfully to ${selectedDateTime.toLocaleString()}.`
      )

    } catch (err) {
      setError(err.message || 'Unable to reschedule session')
    } finally {
      setActionLoading(false)
    }
  }

  const today = new Date().toDateString()

  const todaysSessions = sessions.filter(
    (session) => new Date(session.startTime).toDateString() === today
  )

  const availableSessions = todaysSessions.filter(
    (session) =>
      session.status === 'scheduled' ||
      session.status === 'not-started' ||
      session.status === 'in-progress'
  )

  const canReschedule =
    selectedSession?.status === 'not-started' &&
    !isRunning &&
    !actionLoading &&
    !focusStarted

  return (
    <div className="mx-auto max-w-5xl space-y-8">

      <section>
        <p className="text-sm font-medium text-[#8055c7]">
          YOUR PERSONAL FOCUS SPACE
        </p>

        <h1 className="mt-2 text-3xl font-bold text-[#302344] md:text-4xl">
          Focus Studio
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          One task at a time. Give your full attention to what matters.
        </p>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {message}
        </div>
      )}

      <section className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">

        {/* TIMER */}
        <div className="rounded-3xl border border-purple-100 bg-white p-6 text-center shadow-sm md:p-10">

          <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-[#f3edfc] px-4 py-2 text-sm font-medium text-[#8055c7]">
            {isBreak ? <Coffee size={17} /> : <Brain size={17} />}
            {isBreak ? 'Break time' : 'Deep focus mode'}
          </div>

          <div className="relative mx-auto mt-10 flex h-64 w-64 items-center justify-center">

            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 256 256">
              <circle
                cx="128"
                cy="128"
                r="112"
                fill="none"
                stroke="#f0eafa"
                strokeWidth="9"
              />

              <circle
                cx="128"
                cy="128"
                r="112"
                fill="none"
                stroke="#8055c7"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 112}
                strokeDashoffset={
                  2 * Math.PI * 112 * (1 - progress / 100)
                }
                className="transition-all duration-500"
              />
            </svg>

            <div>
              <p className="text-5xl font-bold tracking-tight text-[#302344]">
                {formatTime(minutes)}:{formatTime(seconds)}
              </p>

              <p className="mt-2 text-sm text-gray-400">
                {completed
                  ? 'Session completed!'
                  : isBreak
                    ? isRunning ? 'Take a breather' : 'Break paused'
                    : isRunning
                      ? secondsLeft === 0
                        ? 'Planned time over • Tracking continues'
                        : 'Stay focused'
                      : focusStarted
                        ? 'Focus paused'
                        : 'Ready when you are'}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">

            {!isBreak && !completed && !focusStarted && (
              <button
                type="button"
                onClick={startSession}
                disabled={!selectedSession || actionLoading}
                className="flex min-w-36 items-center justify-center gap-2 rounded-xl bg-[#8055c7] px-6 py-3 font-semibold text-white shadow-md transition hover:bg-[#6c45ad] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play size={19} />
                {actionLoading ? 'Starting...' : 'Start Focus'}
              </button>
            )}

            {!isBreak && focusStarted && !completed && (
              <>
                <button
                  type="button"
                  onClick={toggleFocusPause}
                  disabled={actionLoading}
                  className="flex min-w-36 items-center justify-center gap-2 rounded-xl bg-[#8055c7] px-6 py-3 font-semibold text-white shadow-md transition hover:bg-[#6c45ad] disabled:opacity-50"
                >
                  {isRunning ? <Pause size={19} /> : <Play size={19} />}
                  {isRunning ? 'Pause Focus' : 'Resume Focus'}
                </button>

                <button
                  type="button"
                  onClick={completeSession}
                  disabled={actionLoading}
                  className="flex min-w-36 items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3 font-semibold text-white shadow-md transition hover:bg-green-700 disabled:opacity-50"
                >
                  <CheckCircle2 size={19} />
                  {actionLoading ? 'Saving...' : 'Mark Completed'}
                </button>
              </>
            )}

            {isBreak && (
              <button
                type="button"
                onClick={() => setIsRunning((previous) => !previous)}
                className="flex items-center gap-2 rounded-xl bg-[#8055c7] px-6 py-3 font-semibold text-white"
              >
                {isRunning ? <Pause size={19} /> : <Play size={19} />}
                {isRunning ? 'Pause Break' : 'Resume Break'}
              </button>
            )}

            <button
              type="button"
              onClick={resetTimer}
              disabled={focusStarted || actionLoading}
              aria-label="Reset timer"
              title={
                focusStarted
                  ? 'Complete the active session before resetting'
                  : 'Reset timer'
              }
              className="rounded-xl border border-purple-100 p-3 text-gray-500 transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw size={20} />
            </button>
          </div>

          {completed && (
            <div className="mt-6 rounded-xl bg-green-50 p-4 text-green-700">
              <CheckCircle2 className="mx-auto mb-2" size={25} />
              <p className="font-semibold">Well done!</p>
              <p className="mt-1 text-sm">
                You've completed this study session.
              </p>
            </div>
          )}

          {secondsLeft === 0 &&
            !completed &&
            !isBreak &&
            focusStarted && (
              <p className="mt-5 text-sm font-medium text-[#8055c7]">
                Planned time is over. Actual study time is still being tracked.
              </p>
            )}
        </div>

        {/* RIGHT PANEL */}
        <div className="space-y-5">

          {/* CURRENT FOCUS */}
          <div className="rounded-2xl border border-purple-100 bg-white p-6">

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#f2ebfc] p-3 text-[#8055c7]">
                  <Timer size={21} />
                </div>

                <div>
                  <h2 className="font-bold text-[#302344]">
                    Current focus
                  </h2>
                  <p className="text-xs text-gray-400">
                    Your selected study activity
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading || actionLoading || focusStarted || isRunning}
                aria-label="Refresh sessions"
                title="Refresh sessions"
                className="rounded-lg p-2 text-gray-500 hover:bg-purple-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={loading ? 'animate-spin' : ''}
                />
              </button>
            </div>

            <div className="mt-6 rounded-xl bg-[#faf8fd] p-4">
              <p className="font-semibold text-gray-700">
                {selectedSession
                  ? getSessionTitle(selectedSession)
                  : 'No session selected'}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                {selectedSession
                  ? `${selectedSession.subject || selectedSession.taskId?.subject || 'General study'} • ${getDuration(selectedSession)} minutes`
                  : 'Select a session from your schedule below.'}
              </p>

              {selectedSession && (
                <span className="mt-3 inline-block rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-[#8055c7]">
                  {selectedSession.sessionType === 'custom'
                    ? 'Custom session'
                    : 'Task session'}
                </span>
              )}

              {selectedSession && (
                <>
                  <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                    <Clock size={14} />
                    {new Date(selectedSession.startTime).toLocaleString()}
                  </div>

                  <button
                    type="button"
                    onClick={openRescheduleModal}
                    disabled={!canReschedule}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white px-4 py-3 text-sm font-semibold text-[#8055c7] transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CalendarClock size={17} />
                    Reschedule Session
                  </button>

                  {selectedSession.status !== 'not-started' && (
                    <p className="mt-2 text-xs text-gray-400">
                      Only sessions that haven't started can be rescheduled.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* TODAY'S SESSIONS */}
          <div className="rounded-2xl border border-purple-100 bg-white p-6">

            <div className="flex items-center gap-2">
              <CalendarDays size={20} className="text-[#8055c7]" />
              <h2 className="font-bold text-[#302344]">
                Today's sessions
              </h2>
            </div>

            {loading ? (
              <p className="mt-5 text-sm text-gray-400">
                Loading your schedule...
              </p>
            ) : availableSessions.length === 0 ? (
              <p className="mt-5 text-sm leading-6 text-gray-400">
                No sessions scheduled for today. Generate a schedule or add a custom session first.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {availableSessions.map((session) => (
                  <button
                    key={session._id}
                    type="button"
                    onClick={() => selectSession(session)}
                    disabled={isRunning || focusStarted || actionLoading}
                    className={`w-full rounded-xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      selectedSession?._id === session._id
                        ? 'border-[#8055c7] bg-[#f7f2fd]'
                        : 'border-purple-100 hover:bg-purple-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-700">
                          {getSessionTitle(session)}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          {session.subject ||
                            session.taskId?.subject ||
                            'General study'}
                        </p>
                      </div>

                      <span className="whitespace-nowrap text-xs text-[#8055c7]">
                        {getDuration(session)} min
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-gray-400">
                      {new Date(session.startTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                      {' • '}
                      {session.status}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* BREAK */}
          <div className="rounded-2xl border border-purple-100 bg-white p-6">
            <h2 className="font-bold text-[#302344]">
              Take a break
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Give your mind a little rest before your next session.
            </p>

            <button
              type="button"
              onClick={startBreak}
              disabled={isRunning || focusStarted || actionLoading}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 px-4 py-3 text-sm font-semibold text-[#8055c7] transition hover:bg-purple-50 disabled:opacity-50"
            >
              <Coffee size={18} />
              Start 5-minute break
            </button>
          </div>

          <div className="rounded-2xl bg-[#f1eafb] p-5">
            <Sparkles className="text-[#8055c7]" size={22} />

            <p className="mt-3 font-semibold text-[#4b3470]">
              Remember
            </p>

            <p className="mt-1 text-sm leading-6 text-[#75648d]">
              Consistency matters more than perfection. Focus on making progress.
            </p>
          </div>

        </div>
      </section>

      {/* MANUAL RESCHEDULE MODAL */}
      {showReschedule && selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">

          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">

            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-[#8055c7]">
                  <CalendarClock size={21} />
                  <h2 className="text-lg font-bold text-[#302344]">
                    Reschedule Session
                  </h2>
                </div>

                <p className="mt-2 text-sm text-gray-500">
                  Choose a new date and starting time.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowReschedule(false)}
                disabled={actionLoading}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-[#f7f2fd] p-4">
              <p className="text-sm font-semibold text-[#302344]">
                {getSessionTitle(selectedSession)}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Duration: {getDuration(selectedSession)} minutes
              </p>
            </div>

            <form onSubmit={handleReschedule} className="mt-5 space-y-4">

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  New date
                </label>

                <input
                  type="date"
                  required
                  min={getLocalDate()}
                  value={newDate}
                  onChange={(event) => setNewDate(event.target.value)}
                  className="w-full rounded-xl border border-purple-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7] focus:ring-2 focus:ring-purple-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  New starting time
                </label>

                <input
                  type="time"
                  required
                  value={newTime}
                  onChange={(event) => setNewTime(event.target.value)}
                  className="w-full rounded-xl border border-purple-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7] focus:ring-2 focus:ring-purple-100"
                />
              </div>

              <p className="text-xs leading-5 text-gray-400">
                Your original session will remain in your history.
                The new session will keep the same planned duration.
              </p>

              <div className="flex gap-3 pt-2">

                <button
                  type="button"
                  onClick={() => setShowReschedule(false)}
                  disabled={actionLoading}
                  className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={actionLoading || !newDate || !newTime}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#8055c7] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6c45ad] disabled:opacity-50"
                >
                  {actionLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      Confirm
                    </>
                  )}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}

export default FocusSession
