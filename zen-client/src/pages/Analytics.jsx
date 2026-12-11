
import { useEffect, useMemo, useState } from 'react'
import {
  Clock3,
  Target,
  CheckCircle2,
  TrendingUp,
  CalendarDays,
  Flame,
  BookOpen,
  ChartNoAxesCombined,
  RefreshCw
} from 'lucide-react'

const API_URL = 'https://task-management-system-5n39.onrender.com/api/zen/schedule/analytics'

const periods = [
  { label: 'This week', value: 'week' },
  { label: 'This month', value: 'month' },
  { label: 'All time', value: 'all' }
]

function formatTime(minutes = 0) {
  const value = Math.max(0, Math.round(Number(minutes) || 0))
  const hours = Math.floor(value / 60)
  const remainingMinutes = value % 60

  if (hours === 0) return `${remainingMinutes} min`
  if (remainingMinutes === 0) return `${hours} hrs`

  return `${hours} hrs ${remainingMinutes} min`
}

function getLocalDateKey(date) {
  const d = new Date(date)

  if (Number.isNaN(d.getTime())) return ''

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function formatDate(date) {
  if (!date) return 'Date unavailable'

  const d = new Date(date)

  if (Number.isNaN(d.getTime())) return 'Date unavailable'

  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short'
  })
}

function getActualSessionDate(session) {
  return (
    session.endTime ||
    session.actualStartTime ||
    session.startTime
  )
}

function Analytics() {
  const [period, setPeriod] = useState('week')
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchAnalytics = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_URL}?period=${period}`, {
        method: 'GET',
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to fetch analytics.')
      }

      setAnalytics(data)
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [period])

  const stats = analytics
    ? [
        {
          label: 'Total study time',
          value: formatTime(analytics.stats.totalStudyMinutes),
          icon: Clock3,
          description: 'Actual focused time'
        },
        {
          label: 'Sessions completed',
          value: analytics.stats.completedSessions,
          icon: CheckCircle2,
          description: 'Successfully completed'
        },
        {
          label: 'Completion rate',
          value: `${analytics.stats.completionRate}%`,
          icon: Target,
          description: 'Completed vs planned'
        },
        {
          label: 'Study consistency',
          value: `${analytics.stats.studyStreak} days`,
          icon: Flame,
          description: 'Current study streak'
        }
      ]
    : []

  // Calculate weekly activity using actual study dates.
  const weeklyActivity = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

    const today = new Date()
    const monday = new Date(today)
    const currentDay = monday.getDay()

    monday.setDate(
      monday.getDate() - (currentDay === 0 ? 6 : currentDay - 1)
    )
    monday.setHours(0, 0, 0, 0)

    const activityMap = {}

    ;(analytics?.history || []).forEach(session => {
      const actualDate = getActualSessionDate(session)
      const dateKey = getLocalDateKey(actualDate)

      if (!dateKey || Number(session.actualDuration) <= 0) return

      activityMap[dateKey] =
        (activityMap[dateKey] || 0) +
        (Number(session.actualDuration) || 0)
    })

    return days.map((day, index) => {
      const date = new Date(monday)
      date.setDate(monday.getDate() + index)

      const dateKey = getLocalDateKey(date)

      return {
        day,
        date: dateKey,
        minutes: activityMap[dateKey] || 0
      }
    })
  }, [analytics])

  const maxMinutes = Math.max(
    ...weeklyActivity.map(day => day.minutes),
    1
  )

  const plannedMinutes = analytics?.stats.plannedMinutes || 0
  const actualMinutes = analytics?.stats.actualMinutes || 0
  const performanceMax = Math.max(plannedMinutes, actualMinutes, 1)

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-medium text-[#8055c7]">
          UNDERSTAND YOUR PROGRESS
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#302344]">
          Study Analytics
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Track your effort, understand your habits and improve consistently.
        </p>
      </section>

      {/* Period filters */}
      <section className="flex flex-wrap gap-2">
        {periods.map(item => (
          <button
            key={item.value}
            type="button"
            onClick={() => setPeriod(item.value)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              period === item.value
                ? 'bg-[#8055c7] text-white'
                : 'border border-purple-100 bg-white text-gray-500 hover:bg-purple-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </section>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-12 text-[#8055c7]">
          <RefreshCw size={18} className="animate-spin" />
          <span className="text-sm">Loading your analytics...</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button
            onClick={fetchAnalytics}
            className="mt-3 rounded-lg bg-[#8055c7] px-4 py-2 text-sm text-white"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && analytics && (
        <>
          {/* Statistics */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map(({ label, value, icon: Icon, description }) => (
              <article
                key={label}
                className="rounded-2xl border border-purple-100 bg-white p-5"
              >
                <div className="w-fit rounded-xl bg-[#f2ebfc] p-3 text-[#8055c7]">
                  <Icon size={21} />
                </div>
                <p className="mt-5 text-sm text-gray-500">{label}</p>
                <h2 className="mt-1 text-2xl font-bold text-[#302344]">
                  {value}
                </h2>
                <p className="mt-1 text-xs text-gray-400">{description}</p>
              </article>
            ))}
          </section>

          {/* Charts */}
          <section className="grid gap-5 xl:grid-cols-2">
            {/* Weekly activity */}
            <article className="rounded-2xl border border-purple-100 bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-[#302344]">
                    Weekly study activity
                  </h2>
                  <p className="mt-1 text-xs text-gray-400">
                    Actual focused time per day
                  </p>
                </div>
                <TrendingUp className="text-[#8055c7]" />
              </div>

              <div className="mt-8 flex h-48 items-end justify-between gap-3">
                {weeklyActivity.map(day => (
                  <div
                    key={day.date}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-3"
                  >
                    <span className="text-[10px] text-gray-500">
                      {day.minutes > 0 ? formatTime(day.minutes) : ''}
                    </span>

                    <div className="flex h-full w-full items-end justify-center rounded-t-lg bg-[#f8f5fc]">
                      <div
                        className="w-full rounded-t-lg bg-[#8055c7] transition-all duration-500"
                        style={{
                          height: `${(day.minutes / maxMinutes) * 100}%`,
                          minHeight: day.minutes > 0 ? '5px' : '0px'
                        }}
                      />
                    </div>

                    <span className="text-xs text-gray-400">{day.day}</span>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-center text-xs text-gray-400">
                Your actual focused study time across the week.
              </p>
            </article>

            {/* Study performance */}
            <article className="rounded-2xl border border-purple-100 bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-[#302344]">
                    Study performance
                  </h2>
                  <p className="mt-1 text-xs text-gray-400">
                    Planned time compared with actual time
                  </p>
                </div>
                <ChartNoAxesCombined className="text-[#8055c7]" />
              </div>

              <div className="mt-8 space-y-7 rounded-xl bg-[#faf8fd] p-6">
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-gray-600">Planned time</span>
                    <span className="font-semibold text-[#302344]">
                      {formatTime(plannedMinutes)}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-purple-100">
                    <div
                      className="h-full rounded-full bg-[#c4afe5]"
                      style={{
                        width: `${(plannedMinutes / performanceMax) * 100}%`
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-gray-600">Actual focused time</span>
                    <span className="font-semibold text-[#302344]">
                      {formatTime(actualMinutes)}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-purple-100">
                    <div
                      className="h-full rounded-full bg-[#8055c7]"
                      style={{
                        width: `${(actualMinutes / performanceMax) * 100}%`
                      }}
                    />
                  </div>
                </div>

                <div className="border-t border-purple-100 pt-4 text-center">
                  <BookOpen className="mx-auto text-[#a58acb]" size={28} />
                  <p className="mt-2 text-sm font-semibold text-gray-700">
                    {plannedMinutes > 0
                      ? `${Math.round((actualMinutes / plannedMinutes) * 100)}% of planned time`
                      : 'No planned study time yet'}
                  </p>
                </div>
              </div>
            </article>
          </section>

          {/* Study history */}
          <section className="rounded-2xl border border-purple-100 bg-white p-6">
            <div className="flex items-center gap-3">
              <CalendarDays className="text-[#8055c7]" />
              <div>
                <h2 className="font-bold text-[#302344]">Study history</h2>
                <p className="mt-1 text-xs text-gray-400">
                  Your recorded study sessions
                </p>
              </div>
            </div>

            {analytics.history.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-purple-200 p-8 text-center">
                <Clock3 className="mx-auto text-[#a58acb]" size={30} />
                <p className="mt-3 font-medium text-gray-700">
                  No study history yet
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Your recorded sessions will appear here.
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                {analytics.history.map(session => (
                  <article
                    key={session._id}
                    className="flex flex-col gap-3 rounded-xl border border-purple-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-[#302344]">
                        {session.title || 'Study Session'}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        {session.subject || 'General study'} ·{' '}
                        {formatDate(getActualSessionDate(session))}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-xs text-gray-500">
                        <p>Planned: {formatTime(session.plannedDuration)}</p>
                        <p className="mt-1">
                          Actual: {formatTime(session.actualDuration)}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          session.status === 'completed'
                            ? 'bg-green-50 text-green-700'
                            : session.status === 'in-progress'
                            ? 'bg-blue-50 text-blue-700'
                            : session.status === 'interrupted'
                            ? 'bg-orange-50 text-orange-700'
                            : session.status === 'missed'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {session.status.replace('-', ' ')}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

export default Analytics