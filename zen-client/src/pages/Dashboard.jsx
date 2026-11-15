import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flame,
  Play,
  Sparkles,
  Target,
  BookOpen,
  RefreshCw,
  Bell,
  BellRing
} from 'lucide-react'

import api from '../services/api'
import { enableBrowserNotifications } from '../services/pushNotification'

const API_URL = 'http://localhost:1000/api'

const formatMinutes = (minutes = 0) => {
  const value = Math.max(0, Math.round(minutes))
  const hours = Math.floor(value / 60)
  const remaining = value % 60

  if (hours === 0) return `${remaining} min`
  if (remaining === 0) return `${hours} hr`
  return `${hours} hr ${remaining} min`
}

const getLocalDateKey = (date) => {
  const d = new Date(date)

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Dashboard() {
  const [analytics, setAnalytics] = useState(null)
  const [sessions, setSessions] = useState([])
  const [dailyGoal, setDailyGoal] = useState(6)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notificationLoading, setNotificationLoading] = useState(false)
  const [notificationMessage, setNotificationMessage] = useState('')

  const today = new Date()
  const todayKey = getLocalDateKey(today)

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true)
        setError('')

        const [
          analyticsResponse,
          sessionsResponse,
          preferencesResponse
        ] = await Promise.all([
          fetch(`${API_URL}/zen/schedule/analytics`, {
            credentials: 'include'
          }),
          fetch(`${API_URL}/zen/schedule/sessions`, {
            credentials: 'include'
          }),
          api.get('/zen/availability').catch(() => null)
        ])

        if (!analyticsResponse.ok || !sessionsResponse.ok) {
          throw new Error('Unable to load dashboard data')
        }

        const analyticsData = await analyticsResponse.json()
        const sessionsData = await sessionsResponse.json()

        setAnalytics(analyticsData)
        setSessions(sessionsData.sessions || [])

        const savedGoal =
          preferencesResponse?.data?.availability?.dailyStudyGoal

        if (savedGoal !== undefined && savedGoal !== null) {
          setDailyGoal(savedGoal)
        }
      } catch (err) {
        console.error('Dashboard error:', err)
        setError(err.message || 'Something went wrong')
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [])

  // Enable browser notifications
  const handleEnableNotifications = async () => {
    try {
      setNotificationLoading(true)
      setNotificationMessage('')

      await enableBrowserNotifications()

      setNotificationMessage(
        'Browser notifications enabled successfully!'
      )
    } catch (err) {
      console.error('Browser notification setup failed:', err)

      setNotificationMessage(
        err.message || 'Unable to enable browser notifications.'
      )
    } finally {
      setNotificationLoading(false)
    }
  }

  const stats = analytics?.stats || {}

  const todayCompleted = useMemo(() => {
    return sessions.filter(session =>
      session.status === 'completed' &&
      getLocalDateKey(session.startTime) === todayKey
    )
  }, [sessions, todayKey])

  const todayStudyMinutes = todayCompleted.reduce(
    (total, session) => total + (session.actualDuration || 0),
    0
  )

  const todaySessionsCompleted = todayCompleted.length

  const upcomingSessions = useMemo(() => {
    return sessions
      .filter(session => (
        getLocalDateKey(session.startTime) >= todayKey &&
        ['scheduled', 'not-started'].includes(session.status)
      ))
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      .slice(0, 4)
  }, [sessions, todayKey])

  const weeklyActivity = analytics?.weeklyActivity || []
  const subjectAnalysis = analytics?.subjectAnalysis || []

  const maxWeeklyMinutes = Math.max(
    ...weeklyActivity.map(day => day.minutes || 0),
    1
  )

  const statCards = [
    {
      label: 'Daily study goal',
      value: `${dailyGoal} hrs`,
      detail: 'Your preferred daily target',
      icon: Target
    },
    {
      label: 'Study completed',
      value: formatMinutes(todayStudyMinutes),
      detail: 'Actual focused time today',
      icon: Clock3
    },
    {
      label: 'Sessions completed',
      value: String(todaySessionsCompleted),
      detail: 'Completed today',
      icon: CheckCircle2
    },
    {
      label: 'Study streak',
      value: `${stats.studyStreak || 0} days`,
      detail: 'Consecutive study days',
      icon: Flame
    }
  ]

  return (
    <div className="space-y-8">

      {/* Dashboard Header */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-[#8055c7]">
            YOUR PERSONAL STUDY SPACE
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-[#302344] md:text-4xl">
            Make today count.
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            A little progress every day adds up.
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-500">
          <CalendarDays size={18} className="text-[#8055c7]" />

          {today.toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long'
          })}
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          <span>{error}</span>

          <button onClick={() => window.location.reload()}>
            <RefreshCw size={17} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#eee8f7] bg-white p-12 text-center">
          <RefreshCw
            className="mx-auto animate-spin text-[#8055c7]"
            size={28}
          />

          <p className="mt-3 text-sm text-gray-500">
            Loading your study overview...
          </p>
        </div>
      ) : (
        <>
          {/* Statistics */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map(({ label, value, detail, icon: Icon }) => (
              <article
                key={label}
                className="rounded-2xl border border-[#eee8f7] bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="rounded-xl bg-[#f2ebfc] p-3 text-[#8055c7]">
                    <Icon size={21} />
                  </div>

                  <ArrowUpRight size={18} className="text-gray-300" />
                </div>

                <p className="mt-5 text-sm text-gray-500">{label}</p>

                <h2 className="mt-1 text-2xl font-bold text-[#302344]">
                  {value}
                </h2>

                <p className="mt-1 text-xs text-gray-400">{detail}</p>
              </article>
            ))}
          </section>

          {/* Next Step and Upcoming Sessions */}
          <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <article className="rounded-3xl bg-gradient-to-br from-[#7850b9] to-[#513581] p-6 text-white shadow-lg md:p-8">
              <div className="flex items-center gap-2 text-sm text-purple-100">
                <Sparkles size={18} />
                YOUR NEXT STEP
              </div>

              <h2 className="mt-5 text-2xl font-bold md:text-3xl">
                Ready to focus?
              </h2>

              <p className="mt-2 max-w-md text-sm leading-6 text-purple-100">
                Start a study session, concentrate on one task, and track the
                time you actually spend learning.
              </p>

              <a
                href="/focus"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#68449d] transition hover:bg-purple-50"
              >
                <Play size={17} fill="currentColor" />
                Open Focus Studio
              </a>
            </article>

            <article className="rounded-3xl border border-[#eee8f7] bg-white p-6 md:p-8">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#f2ebfc] p-3 text-[#8055c7]">
                  <CalendarDays size={22} />
                </div>

                <div>
                  <h2 className="font-bold text-[#302344]">
                    Upcoming sessions
                  </h2>

                  <p className="text-xs text-gray-500">
                    Your next study sessions
                  </p>
                </div>
              </div>

              {upcomingSessions.length > 0 ? (
                <div className="mt-6 space-y-3">
                  {upcomingSessions.map(session => (
                    <div
                      key={session._id}
                      className="rounded-xl border border-[#eee8f7] p-3"
                    >
                      <p className="font-semibold text-sm text-[#302344]">
                        {session.title || session.taskId?.TaskTittle || 'Study session'}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {new Date(session.startTime).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: 'numeric',
                          minute: '2-digit'
                        })}
                      </p>

                      <span className="mt-2 inline-block rounded-full bg-[#f2ebfc] px-2 py-1 text-xs text-[#8055c7]">
                        {session.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-8 rounded-2xl border border-dashed border-[#ded2ef] p-6 text-center">
                  <Clock3 className="mx-auto text-[#a58acb]" size={28} />

                  <p className="mt-3 font-medium text-gray-700">
                    No upcoming sessions
                  </p>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Generate your weekly schedule to see your study plan here.
                  </p>

                  <a
                    href="/schedule"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#8055c7] hover:underline"
                  >
                    Open schedule <ArrowUpRight size={16} />
                  </a>
                </div>
              )}
            </article>
          </section>

          {/* Weekly Activity and Subject Analysis */}
          <section className="grid gap-5 lg:grid-cols-2">
            <article className="rounded-2xl border border-[#eee8f7] bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-[#302344]">
                    Weekly study activity
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Actual focused minutes per day
                  </p>
                </div>

                <CalendarDays className="text-[#8055c7]" size={21} />
              </div>

              {weeklyActivity.length > 0 ? (
                <div className="mt-7 flex h-48 items-end justify-around gap-3">
                  {weeklyActivity.map((day, index) => (
                    <div
                      key={`${day.date}-${index}`}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <span className="text-xs text-gray-500">
                        {day.minutes || 0}
                      </span>

                      <div className="flex h-36 w-full items-end justify-center">
                        <div
                          className="w-full max-w-10 rounded-t-lg bg-[#9670ce] transition-all"
                          style={{
                            height: `${Math.max(
                              ((day.minutes || 0) / maxWeeklyMinutes) * 100,
                              3
                            )}%`
                          }}
                        />
                      </div>

                      <span className="text-xs text-gray-500">
                        {day.day}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-gray-400">
                  No weekly activity available yet.
                </p>
              )}
            </article>

            <article className="rounded-2xl border border-[#eee8f7] bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-[#302344]">
                    Subject-wise study time
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Time spent on each subject
                  </p>
                </div>

                <BookOpen className="text-[#8055c7]" size={21} />
              </div>

              {subjectAnalysis.length > 0 ? (
                <div className="mt-6 space-y-5">
                  {subjectAnalysis.map((item, index) => {
                    const maxMinutes = Math.max(
                      ...subjectAnalysis.map(subject => subject.minutes || 0),
                      1
                    )

                    return (
                      <div key={`${item.subject}-${index}`}>
                        <div className="mb-2 flex justify-between text-sm">
                          <span className="font-medium text-[#302344]">
                            {item.subject || 'Uncategorized'}
                          </span>

                          <span className="text-gray-500">
                            {formatMinutes(item.minutes)}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-[#f1ebf8]">
                          <div
                            className="h-full rounded-full bg-[#9670ce]"
                            style={{
                              width: `${((item.minutes || 0) / maxMinutes) * 100}%`
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-gray-400">
                  Subject analysis will appear after completed sessions.
                </p>
              )}
            </article>
          </section>

          {/* Overall Statistics */}
          <section className="grid gap-4 sm:grid-cols-3">
            <article className="rounded-2xl border border-[#eee8f7] bg-white p-5">
              <p className="text-sm text-gray-500">Overall completion rate</p>

              <h2 className="mt-2 text-2xl font-bold text-[#302344]">
                {stats.completionRate || 0}%
              </h2>
            </article>

            <article className="rounded-2xl border border-[#eee8f7] bg-white p-5">
              <p className="text-sm text-gray-500">Total planned time</p>

              <h2 className="mt-2 text-2xl font-bold text-[#302344]">
                {formatMinutes(stats.plannedMinutes)}
              </h2>
            </article>

            <article className="rounded-2xl border border-[#eee8f7] bg-white p-5">
              <p className="text-sm text-gray-500">Actual focused time</p>

              <h2 className="mt-2 text-2xl font-bold text-[#302344]">
                {formatMinutes(stats.actualMinutes)}
              </h2>
            </article>
          </section>
        </>
      )}

      {/* Study Notification Settings */}
      <section className="rounded-2xl border border-[#eee8f7] bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#f2ebfc] p-3 text-[#8055c7]">
              <Bell size={22} />
            </div>

            <div>
              <h2 className="font-bold text-[#302344]">
                Study notifications
              </h2>

              <p className="mt-1 max-w-xl text-sm leading-6 text-gray-500">
                Enable browser notifications to receive Zen study reminders
                and session updates, even when this tab is in the background.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEnableNotifications}
            disabled={notificationLoading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#7850b9] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#68449f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {notificationLoading ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <BellRing size={17} />
            )}

            {notificationLoading ? 'Enabling...' : 'Enable notifications'}
          </button>
        </div>

        {notificationMessage && (
          <p
            role="status"
            className="mt-4 rounded-xl bg-[#f8f5fc] px-4 py-3 text-sm text-[#68449f]"
          >
            {notificationMessage}
          </p>
        )}
      </section>

      {/* Study Philosophy */}
      <section className="rounded-2xl border border-[#eee8f7] bg-white p-5">
        <h2 className="font-bold text-[#302344]">
          Your study philosophy
        </h2>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Plan with intention. Focus on one thing. Track your real progress.
          Adjust when life changes.
        </p>
      </section>
    </div>
  )
}

export default Dashboard