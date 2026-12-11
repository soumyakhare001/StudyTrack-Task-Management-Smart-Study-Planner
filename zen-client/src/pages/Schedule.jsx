
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Plus,
  X,
  Pencil,
  Check,
  Trash2,
} from 'lucide-react'

import api from '../services/api'

const getWeekStart = (date) => {
  const result = new Date(date)
  const day = result.getDay()
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1))
  result.setHours(0, 0, 0, 0)
  return result
}

const addDays = (date, days) => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

const formatDateKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getDateFromValue = (value) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const formatTime = (value) => {
  const date = getDateFromValue(value)
  if (!date) return '--:--'

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

// Display planned ending time even after completion.
const getPlannedEndTime = (session) => {
  const start = getDateFromValue(session.startTime)
  const duration = Number(session.plannedDuration)

  if (!start || !Number.isFinite(duration)) return null

  return new Date(start.getTime() + duration * 60000)
}

const formatDuration = (minutes) => {
  const safeMinutes = Math.max(0, Math.floor(Number(minutes) || 0));

  const hours = Math.floor(safeMinutes / 60);
  const remainingMinutes = safeMinutes % 60;

  if (hours > 0 && remainingMinutes > 0) {
    return `${hours} hr ${remainingMinutes} min`;
  }

  if (hours > 0) {
    return `${hours} hr`;
  }

  return `${remainingMinutes} min`;
};

const getSessionDate = (session) => getDateFromValue(session.startTime)

const getInitialFormData = () => ({
  title: '',
  subject: '',
  date: formatDateKey(new Date()),
  startTime: '',
  plannedDuration: 60,
  notes: '',
})

const getInitialEditData = () => ({
  title: '',
  subject: '',
  date: '',
  startTime: '',
  plannedDuration: 60,
  notes: '',
})

const toLocalDateTimeParts = (value) => {
  const date = getDateFromValue(value)
  if (!date) return { date: '', time: '' }

  return {
    date: formatDateKey(date),
    time: `${String(date.getHours()).padStart(2, '0')}:${String(
      date.getMinutes()
    ).padStart(2, '0')}`,
  }
}

function Schedule() {
  const [sessions, setSessions] = useState([])
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()))

  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)

  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState(getInitialFormData)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // Carry-forward modal.
  const [carryForwardSessions, setCarryForwardSessions] = useState([])
  const [carryForwardDate, setCarryForwardDate] = useState('')
  const [showCarryForwardModal, setShowCarryForwardModal] = useState(false)
  const [carryingForward, setCarryingForward] = useState(false)
  const [dismissedCarryForwardDate, setDismissedCarryForwardDate] = useState('')

  // Edit session state.
  const [editingSession, setEditingSession] = useState(null)
  const [editData, setEditData] = useState(getInitialEditData)
  const [updatingSession, setUpdatingSession] = useState(false)

  // Manual completion modal state.
  const [completingSession, setCompletingSession] = useState(null)
  const [actualStudiedMinutes, setActualStudiedMinutes] = useState('')
  const [carryForwardChoice, setCarryForwardChoice] = useState(false)
  const [completing, setCompleting] = useState(false)

  // Delete state.
  const [deletingSessionId, setDeletingSessionId] = useState(null)

  // --------------------------------------------------
  // FETCH SCHEDULE
  // --------------------------------------------------

  const fetchSchedule = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/zen/schedule/sessions')
      const data = response.data

      setSessions(
        Array.isArray(data) ? data : data?.sessions || []
      )
    } catch (err) {
      console.error(
        'Fetching schedule failed:',
        err.response?.data || err.message
      )

      setError(
        err.response?.data?.message ||
        'Unable to load your schedule. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  // --------------------------------------------------
  // FETCH CARRY-FORWARD SESSIONS
  // --------------------------------------------------

  const fetchCarryForwardSessions = useCallback(async () => {
    try {
      const response = await api.get('/zen/schedule/carry-forward')
      const data = response.data

      const pendingSessions = Array.isArray(data?.sessions)
        ? data.sessions
        : []

      const targetDate = data?.date || ''

      setCarryForwardSessions(pendingSessions)
      setCarryForwardDate(targetDate)

      if (
        pendingSessions.length > 0 &&
        targetDate !== dismissedCarryForwardDate
      ) {
        setShowCarryForwardModal(true)
      } else {
        setShowCarryForwardModal(false)
      }
    } catch (err) {
      console.error(
        'Carry forward check failed:',
        err.response?.data || err.message
      )
    }
  }, [dismissedCarryForwardDate])

  useEffect(() => {
    fetchSchedule()
    fetchCarryForwardSessions()
  }, [fetchSchedule, fetchCarryForwardSessions])

  // --------------------------------------------------
  // GENERATE WEEKLY SCHEDULE
  // --------------------------------------------------

  const handleGenerateSchedule = async () => {
    try {
      setGenerating(true)
      setError('')
      setMessage('')

      const response = await api.post('/zen/schedule/generate')

      await fetchSchedule()

      const unscheduledTasks = Array.isArray(
        response.data?.unscheduledTasks
      )
        ? response.data.unscheduledTasks
        : []

      setMessage(
        unscheduledTasks.length > 0
          ? `Schedule generated. ${unscheduledTasks.length} task(s) could not be scheduled.`
          : 'Your study schedule has been generated successfully!'
      )
    } catch (err) {
      console.error(
        'Schedule generation failed:',
        err.response?.data || err.message
      )

      setError(
        err.response?.data?.message ||
        'Unable to generate schedule. Check your preferences and pending tasks.'
      )
    } finally {
      setGenerating(false)
    }
  }

  // --------------------------------------------------
  // CARRY FORWARD
  // --------------------------------------------------

  const handleCarryForward = async () => {
    if (carryForwardSessions.length === 0) return

    try {
      setCarryingForward(true)
      setError('')
      setMessage('')

      const sessionIds = carryForwardSessions.map(
        (session) => session._id
      )

      const response = await api.post(
        '/zen/schedule/carry-forward',
        { sessionIds }
      )

      setShowCarryForwardModal(false)
      setCarryForwardSessions([])

      await fetchSchedule()

      const createdCount =
        response.data?.created?.length ??
        response.data?.totalCreated ??
        response.data?.createdCount ??
        0

      const skippedCount =
        response.data?.skipped?.length ??
        response.data?.totalSkipped ??
        response.data?.skippedCount ??
        0

      if (createdCount > 0) {
        setMessage(
          `${createdCount} unfinished session(s) added to your schedule.${
            skippedCount > 0
              ? ` ${skippedCount} session(s) could not be scheduled.`
              : ''
          }`
        )
      } else {
        setMessage(
          response.data?.message ||
          'Carry Forward request completed. Please check your schedule.'
        )
      }

      await fetchCarryForwardSessions()
    } catch (err) {
      console.error(
        'Carry forward failed:',
        err.response?.data || err.message
      )

      setError(
        err.response?.data?.message ||
        'Unable to carry forward your unfinished sessions.'
      )
    } finally {
      setCarryingForward(false)
    }
  }

  const handleSkipCarryForward = () => {
    setDismissedCarryForwardDate(carryForwardDate)
    setShowCarryForwardModal(false)
  }

  // --------------------------------------------------
  // CREATE CUSTOM SESSION
  // --------------------------------------------------

  const handleFormChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleCreateCustomSession = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setMessage('')

      if (!formData.title.trim()) {
        setError('Please enter a session title.')
        return
      }

      if (!formData.date || !formData.startTime) {
        setError('Please select a date and start time.')
        return
      }

      const startDateTime = new Date(
        `${formData.date}T${formData.startTime}`
      )

      if (Number.isNaN(startDateTime.getTime())) {
        setError('Please enter a valid date and time.')
        return
      }

      const duration = Number(formData.plannedDuration)

      if (
        !Number.isInteger(duration) ||
        duration < 1 ||
        duration > 1440
      ) {
        setError('Duration must be between 1 and 1440 minutes.')
        return
      }

      await api.post('/zen/sessions', {
        title: formData.title.trim(),
        subject: formData.subject.trim(),
        startTime: startDateTime.toISOString(),
        plannedDuration: duration,
        notes: formData.notes.trim(),
      })

      setFormData(getInitialFormData())
      setShowForm(false)

      await fetchSchedule()

      setMessage('Your custom study session was created successfully!')
    } catch (err) {
      console.error(
        'Custom session creation failed:',
        err.response?.data || err.message
      )

      setError(
        err.response?.data?.message ||
        'Unable to create your study session.'
      )
    } finally {
      setSaving(false)
    }
  }

  // --------------------------------------------------
  // EDIT SESSION
  // --------------------------------------------------

  const handleOpenEdit = (session) => {
    const dateParts = toLocalDateTimeParts(session.startTime)

    setEditingSession(session)

    setEditData({
      title:
        session.title ||
        session.taskId?.TaskTittle ||
        session.taskTitle ||
        '',
      subject:
        session.subject ||
        session.taskId?.subject ||
        '',
      date: dateParts.date,
      startTime: dateParts.time,
      plannedDuration: session.plannedDuration || 60,
      notes: session.notes || '',
    })

    setError('')
    setMessage('')
  }

  const handleEditChange = (event) => {
    const { name, value } = event.target

    setEditData((current) => ({
      ...current,
      [name]: value,
    }))
  }

  // --------------------------------------------------
  // UPDATE OR MANUALLY RESCHEDULE SESSION
  // --------------------------------------------------

  const handleUpdateSession = async (event) => {
    event.preventDefault()

    if (!editingSession) return

    try {
      setUpdatingSession(true)
      setError('')
      setMessage('')

      if (!editData.date || !editData.startTime) {
        setError('Please select a date and start time.')
        return
      }

      const startDateTime = new Date(
        `${editData.date}T${editData.startTime}`
      )

      if (Number.isNaN(startDateTime.getTime())) {
        setError('Please enter a valid date and time.')
        return
      }

      const duration = Number(editData.plannedDuration)

      if (
        !Number.isInteger(duration) ||
        duration < 1 ||
        duration > 1440
      ) {
        setError(
          'Duration must be a whole number between 1 and 1440 minutes.'
        )
        return
      }

      const startTime = startDateTime.toISOString()

      // Compare dates in the browser's local timezone.
      const originalDate = toLocalDateTimeParts(
        editingSession.startTime
      ).date

      const updatedData = {
        title: editData.title.trim(),
        subject: editData.subject.trim(),
        startTime,
        plannedDuration: duration,
        notes: editData.notes.trim(),
      }

      // Different date: manual rescheduling.
      if (editData.date !== originalDate) {
        const rescheduleResponse = await api.patch(
          `/zen/schedule/${editingSession._id}/reschedule`,
          { startTime }
        )

        const newSession = rescheduleResponse.data?.session

        if (!newSession?._id) {
          throw new Error(
            'Rescheduled session was not returned by the server.'
          )
        }

        // Apply the remaining edited details to the new session.
        await api.patch(
          `/zen/schedule/${newSession._id}`,
          updatedData
        )

        setMessage(
          'Study session rescheduled and updated successfully!'
        )
      } else {
        // Same date: normal update.
        await api.patch(
          `/zen/schedule/${editingSession._id}`,
          updatedData
        )

        setMessage('Study session updated successfully!')
      }

      setEditingSession(null)

      await fetchSchedule()
    } catch (err) {
      console.error(
        'Updating session failed:',
        err.response?.data || err.message
      )

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to update this session.'
      )
    } finally {
      setUpdatingSession(false)
    }
  }

  // --------------------------------------------------
  // COMPLETE SESSION
  // --------------------------------------------------

  const handleOpenComplete = (session) => {
    const sessionDate = getSessionDate(session)
    const todayKey = formatDateKey(new Date())
    const sessionDateKey = sessionDate
      ? formatDateKey(sessionDate)
      : ''

    // Ask for confirmation before completing a future session.
    if (sessionDateKey > todayKey) {
      const confirmed = window.confirm(
        `This session is scheduled for ${sessionDate.toLocaleDateString(
          'en-IN',
          {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }
        )}, not today. Are you sure you want to mark it as complete now?`
      )

      if (!confirmed) return
    }

    setCompletingSession(session)
    setActualStudiedMinutes('')
    setCarryForwardChoice(false)
    setError('')
    setMessage('')
  }

  const handleCompleteSession = async () => {
    if (!completingSession) return

    const actualDuration = Number(actualStudiedMinutes)

    if (
      actualStudiedMinutes === '' ||
      !Number.isFinite(actualDuration) ||
      actualDuration < 0
    ) {
      setError('Please enter valid actual studied minutes.')
      return
    }

    const plannedDuration =
      Number(completingSession.plannedDuration) || 0

    const remainingDuration = Math.max(
      0,
      plannedDuration - actualDuration
    )

    try {
      setCompleting(true)
      setError('')
      setMessage('')

      const response = await api.patch(
        `/zen/schedule/${completingSession._id}/complete`,
        {
          actualDuration,
          carryForward: remainingDuration > 0 && carryForwardChoice,
        }
      )

      setCompletingSession(null)
      setActualStudiedMinutes('')
      setCarryForwardChoice(false)

      await fetchSchedule()

      setMessage(
        response.data?.message ||
        'Study session completed successfully!'
      )
    } catch (err) {
      console.error(
        'Completing session failed:',
        err.response?.data || err.message
      )

      setError(
        err.response?.data?.message ||
        'Unable to complete this session.'
      )
    } finally {
      setCompleting(false)
    }
  }

  // --------------------------------------------------
  // DELETE SESSION
  // --------------------------------------------------

  const handleDeleteSession = async (session) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${getTaskTitle(session)}"?`
    )

    if (!confirmed) return

    try {
      setDeletingSessionId(session._id)
      setError('')
      setMessage('')

      const response = await api.delete(
        `/zen/schedule/${session._id}`
      )

      await fetchSchedule()

      setMessage(
        response.data?.message ||
        'Study session deleted successfully!'
      )
    } catch (err) {
      console.error(
        'Deleting session failed:',
        err.response?.data || err.message
      )

      setError(
        err.response?.data?.message ||
        'Unable to delete this session.'
      )
    } finally {
      setDeletingSessionId(null)
    }
  }

  // --------------------------------------------------
  // WEEKLY DATA
  // --------------------------------------------------

  const weekDates = useMemo(
    () =>
      Array.from(
        { length: 7 },
        (_, index) => addDays(weekStart, index)
      ),
    [weekStart]
  )

  const weekSessions = useMemo(() => {
    const start = formatDateKey(weekStart)
    const end = formatDateKey(addDays(weekStart, 6))

    return sessions.filter((session) => {
      const date = getSessionDate(session)

      if (!date) return false

      const key = formatDateKey(date)

      return key >= start && key <= end
    })
  }, [sessions, weekStart])

  const plannedMinutes = weekSessions.reduce(
    (total, session) =>
      total + (Number(session.plannedDuration) || 0),
    0
  )

  const completedSessions = weekSessions.filter(
    (session) => session.status === 'completed'
  ).length

  const changeWeek = (direction) => {
    setWeekStart((current) =>
      addDays(current, direction * 7)
    )
  }

  const weekLabel = `${weekStart.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })} – ${addDays(weekStart, 6).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`

  const getTaskTitle = (session) => {
    if (session.title) return session.title
    if (session.taskTitle) return session.taskTitle

    const task = session.taskId

    if (task && typeof task === 'object') {
      return task.TaskTittle || task.title || 'Study session'
    }

    return 'Study session'
  }

  const getStatusStyle = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-50 text-emerald-700'
      case 'partially-completed':
        return 'bg-amber-50 text-amber-700'
      case 'in-progress':
        return 'bg-blue-50 text-blue-700'
      case 'missed':
        return 'bg-rose-50 text-rose-600'
      case 'rescheduled':
        return 'bg-amber-50 text-amber-700'
      default:
        return 'bg-violet-50 text-violet-700'
    }
  }

  const remainingPreview =
    completingSession &&
    actualStudiedMinutes !== '' &&
    Number.isFinite(Number(actualStudiedMinutes)) &&
    Number(actualStudiedMinutes) >= 0
      ? Math.max(
          0,
          Number(completingSession.plannedDuration) -
            Number(actualStudiedMinutes)
        )
      : null

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="space-y-8">

      {/* Carry Forward Modal */}
      {showCarryForwardModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-[#8055c7]">
              <RefreshCw size={23} />
            </div>

            <h2 className="text-xl font-bold text-[#302344]">
              Unfinished Sessions
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              You have {carryForwardSessions.length} unfinished study session(s)
              from yesterday. Would you like Zen to add them to your schedule for today?
            </p>

            <div className="mt-5 max-h-52 space-y-3 overflow-y-auto">
              {carryForwardSessions.map((session) => (
                <div
                  key={session._id}
                  className="rounded-xl border border-purple-100 bg-purple-50/50 p-3"
                >
                  <p className="font-semibold text-[#302344]">
                    {session.title ||
                      session.taskId?.TaskTittle ||
                      session.taskId?.title ||
                      'Study session'}
                  </p>

                  {session.subject && (
                    <p className="mt-1 text-xs text-[#8055c7]">
                      {session.subject}
                    </p>
                  )}

                  <p className="mt-1 text-xs text-gray-500">
                    {formatDuration(session.plannedDuration)} · {session.status}
                  </p>

                  <span className="mt-2 inline-block rounded-md bg-white px-2 py-1 text-[10px] font-semibold uppercase text-gray-500">
                    {session.sessionType || 'task'} session
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleSkipCarryForward}
                disabled={carryingForward}
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                No, maybe later
              </button>

              <button
                type="button"
                onClick={handleCarryForward}
                disabled={carryingForward}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#8055c7] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6d43ae] disabled:opacity-60"
              >
                {carryingForward ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                {carryingForward ? 'Rescheduling...' : 'Yes, add to today'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Session Modal */}
      {editingSession && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#8055c7]">
                  UPDATE YOUR PLAN
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#302344]">
                  Edit Study Session
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setEditingSession(null)}
                disabled={updatingSession}
                aria-label="Close edit form"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateSession} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Session title
                </label>
                <input
                  name="title"
                  value={editData.title}
                  onChange={handleEditChange}
                  maxLength={120}
                  placeholder="Session title"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Subject
                </label>
                <input
                  name="subject"
                  value={editData.subject}
                  onChange={handleEditChange}
                  maxLength={100}
                  placeholder="Subject"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Date
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={editData.date}
                    onChange={handleEditChange}
                    required
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#8055c7]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Start time
                  </label>
                  <input
                    type="time"
                    name="startTime"
                    value={editData.startTime}
                    onChange={handleEditChange}
                    required
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#8055c7]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Planned duration (minutes)
                </label>
                <input
                  type="number"
                  name="plannedDuration"
                  min="1"
                  max="1440"
                  step="1"
                  value={editData.plannedDuration}
                  onChange={handleEditChange}
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Notes
                </label>
                <textarea
                  name="notes"
                  value={editData.notes}
                  onChange={handleEditChange}
                  maxLength={500}
                  rows={3}
                  placeholder="Session notes"
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7]"
                />
              </div>

              <p className="text-xs text-gray-400">
                You can edit session details, change the time, or reschedule it to another date.
              </p>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setEditingSession(null)}
                  disabled={updatingSession}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={updatingSession}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#8055c7] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6d43ae] disabled:opacity-60"
                >
                  {updatingSession && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}
                  {updatingSession ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Completion Modal */}
      {completingSession && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-[#8055c7]">
              <CheckCircle2 size={23} />
            </div>

            <h2 className="text-xl font-bold text-[#302344]">
              Complete Session
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Enter how much time you actually studied. Timer is optional.
            </p>

            <div className="mt-4 rounded-xl border border-purple-100 bg-purple-50/60 p-4">
              <p className="font-semibold text-[#302344]">
                {getTaskTitle(completingSession)}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Planned: {formatDuration(completingSession.plannedDuration)}
              </p>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Actual time studied (minutes)
              </label>

              <input
                type="number"
                min="0"
                step="1"
                value={actualStudiedMinutes}
                onChange={(event) =>
                  setActualStudiedMinutes(event.target.value)
                }
                placeholder="e.g. 35"
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7]"
              />
            </div>

            {remainingPreview !== null && (
              <div className="mt-4 rounded-xl border border-purple-100 bg-purple-50/60 p-4">
                <p className="text-sm text-gray-600">
                  Actual studied:{' '}
                  <span className="font-semibold text-emerald-700">
                    {formatDuration(Number(actualStudiedMinutes))}
                  </span>
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  Remaining time:{' '}
                  <span className="font-semibold text-amber-700">
                    {formatDuration(remainingPreview)}
                  </span>
                </p>
              </div>
            )}

            {remainingPreview !== null && remainingPreview > 0 && (
              <div className="mt-5">
                <p className="mb-3 text-sm font-semibold text-gray-700">
                  Do you want to carry the remaining time to tomorrow?
                </p>

                <div className="space-y-2">
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-purple-200 p-3 hover:bg-purple-50">
                    <input
                      type="radio"
                      name="carryForward"
                      checked={carryForwardChoice === true}
                      onChange={() => setCarryForwardChoice(true)}
                      className="accent-[#8055c7]"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      Yes, carry forward to tomorrow
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-3 hover:bg-gray-50">
                    <input
                      type="radio"
                      name="carryForward"
                      checked={carryForwardChoice === false}
                      onChange={() => setCarryForwardChoice(false)}
                      className="accent-[#8055c7]"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      No, keep it as remaining time in analytics
                    </span>
                  </label>
                </div>
              </div>
            )}

            {completing && (
              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500">
                <LoaderCircle size={16} className="animate-spin" />
                Updating session...
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setCompletingSession(null)
                  setActualStudiedMinutes('')
                  setCarryForwardChoice(false)
                }}
                disabled={completing}
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleCompleteSession}
                disabled={
                  completing ||
                  actualStudiedMinutes === '' ||
                  !Number.isFinite(Number(actualStudiedMinutes)) ||
                  Number(actualStudiedMinutes) < 0
                }
                className="flex items-center justify-center gap-2 rounded-xl bg-[#8055c7] px-5 py-3 text-xs font-semibold text-white hover:bg-[#6d43ae] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {completing && (
                  <LoaderCircle size={16} className="animate-spin" />
                )}
                {completing ? 'Saving...' : 'Complete Session'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Page Heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#8055c7]">
            PLAN YOUR PROGRESS
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#302344]">
            My Schedule
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Your personalized study plan for the week.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setError('')
              setMessage('')
              setShowForm(true)
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#8055c7] px-5 py-3 text-sm font-semibold text-[#8055c7] hover:bg-purple-50"
          >
            <Plus size={17} />
            Add Study Session
          </button>

          <button
            type="button"
            onClick={handleGenerateSchedule}
            disabled={generating || loading}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#8055c7] px-5 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#6d43ae] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {generating ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Sparkles size={17} />
            )}
            {generating ? 'Generating...' : 'Generate Schedule'}
          </button>
        </div>
      </section>

      {/* Feedback */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {/* Add Custom Session Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#8055c7]">
                  CREATE YOUR SESSION
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#302344]">
                  Add Study Session
                </h2>
                <p className="mt-1 text-xs text-gray-400">
                  Plan an activity independently of your tasks.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                disabled={saving}
                aria-label="Close form"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateCustomSession} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Session title *
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleFormChange}
                  placeholder="e.g. DSA Practice"
                  maxLength={120}
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7] focus:ring-2 focus:ring-purple-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Subject
                </label>
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleFormChange}
                  placeholder="e.g. Data Structures"
                  maxLength={100}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Date *
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleFormChange}
                    required
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#8055c7]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Start time *
                  </label>
                  <input
                    type="time"
                    name="startTime"
                    value={formData.startTime}
                    onChange={handleFormChange}
                    required
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#8055c7]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Planned duration *
                </label>
                <select
                  name="plannedDuration"
                  value={formData.plannedDuration}
                  onChange={handleFormChange}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7]"
                >
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={90}>1 hour 30 minutes</option>
                  <option value={120}>2 hours</option>
                  <option value={150}>2 hours 30 minutes</option>
                  <option value={180}>3 hours</option>
                  <option value={240}>4 hours</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Notes
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleFormChange}
                  placeholder="What do you want to accomplish?"
                  maxLength={500}
                  rows={3}
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#8055c7]"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#8055c7] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6d43ae] disabled:opacity-60"
                >
                  {saving && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}
                  {saving ? 'Creating...' : 'Create Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Weekly Planner */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 md:p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-[#302344]">
              Weekly Planner
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              {weekLabel}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => changeWeek(-1)}
              aria-label="Previous week"
              className="rounded-lg border p-2 text-gray-500 hover:bg-gray-50"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => setWeekStart(getWeekStart(new Date()))}
              className="rounded-lg border px-3 py-2 text-xs font-semibold text-[#8055c7] hover:bg-purple-50"
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => changeWeek(1)}
              aria-label="Next week"
              className="rounded-lg border p-2 text-gray-500 hover:bg-gray-50"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {weekDates.map((date) => {
            const dateKey = formatDateKey(date)

            const daySessions = weekSessions.filter((session) => {
              const sessionDate = getSessionDate(session)

              return (
                sessionDate &&
                formatDateKey(sessionDate) === dateKey
              )
            })

            const isToday =
              date.toDateString() === new Date().toDateString()

            return (
              <div
                key={dateKey}
                className={`rounded-xl p-2 text-center ${
                  isToday
                    ? 'bg-[#8055c7] text-white'
                    : 'bg-[#f8f6fc] text-gray-500'
                }`}
              >
                <p className="text-[10px] font-semibold">
                  {date
                    .toLocaleDateString('en-IN', { weekday: 'short' })
                    .toUpperCase()}
                </p>

                <p className="mt-2 text-lg font-bold">
                  {date.getDate()}
                </p>

                <div className="mt-2 flex min-h-2 justify-center gap-1">
                  {daySessions.length > 0 &&
                    daySessions.slice(0, 3).map((session, index) => (
                      <span
                        key={session._id || index}
                        className={`h-1.5 w-1.5 rounded-full ${
                          isToday ? 'bg-white' : 'bg-[#8055c7]'
                        }`}
                      />
                    ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-purple-100 bg-white p-5">
          <Clock3 className="text-[#8055c7]" />
          <p className="mt-4 text-sm text-gray-500">
            Planned study time
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#302344]">
            {formatDuration(plannedMinutes)}
          </h2>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-5">
          <CalendarDays className="text-[#8055c7]" />
          <p className="mt-4 text-sm text-gray-500">
            Scheduled sessions
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#302344]">
            {weekSessions.length}
          </h2>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-5">
          <CheckCircle2 className="text-[#8055c7]" />
          <p className="mt-4 text-sm text-gray-500">
            Completed sessions
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#302344]">
            {completedSessions}
          </h2>
        </div>
      </section>

      {/* This Week's Sessions */}
      <section className="rounded-2xl border border-purple-100 bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-[#302344]">
              This Week's Sessions
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Your planned study activities
            </p>
          </div>

          <CalendarDays className="text-[#8055c7]" />
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-gray-500">
            <LoaderCircle className="mx-auto mb-3 animate-spin text-[#8055c7]" />
            Loading your schedule...
          </div>
        ) : weekSessions.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-purple-200 p-8 text-center">
            <CalendarDays
              className="mx-auto text-[#a58acb]"
              size={32}
            />

            <h3 className="mt-3 font-semibold text-gray-700">
              Your schedule is waiting
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm text-gray-400">
              Add your own study sessions or generate a schedule from your pending StudyTrack tasks.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#8055c7] px-4 py-2.5 text-sm font-semibold text-[#8055c7] hover:bg-purple-50"
              >
                <Plus size={16} />
                Add Session
              </button>

              <button
                type="button"
                onClick={handleGenerateSchedule}
                disabled={generating || loading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#8055c7] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6d43ae] disabled:opacity-60"
              >
                <RefreshCw size={16} />
                Generate Schedule
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {weekSessions
              .slice()
              .sort(
                (a, b) =>
                  new Date(a.startTime) - new Date(b.startTime)
              )
              .map((session, index) => {
                const date = getSessionDate(session)
                const status = session.status || 'not-started'
                const plannedEndTime = getPlannedEndTime(session)

                return (
                  <article
                    key={session._id || index}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-purple-100 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="rounded-xl bg-[#f2ebfc] p-3 text-[#8055c7]">
                        <Clock3 size={20} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-[#302344]">
                          {getTaskTitle(session)}
                        </h3>

                        {session.subject && (
                          <p className="mt-1 text-xs text-[#8055c7]">
                            {session.subject}
                          </p>
                        )}

                        <p className="mt-1 text-xs text-gray-500">
                          {date?.toLocaleDateString('en-IN', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}{' '}
                          · {formatTime(session.startTime)} –{' '}
                          {formatTime(plannedEndTime)}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          Planned duration: {formatDuration(session.plannedDuration)}
                        </p>

                        {status === 'partially-completed' && (
                          <p className="mt-1 text-xs font-medium text-amber-700">
                            Studied: {formatDuration(session.completedDuration)} ·
                            Remaining: {formatDuration(session.remainingDuration)}
                          </p>
                        )}

                        {status === 'completed' && (
                          <p className="mt-1 text-xs font-medium text-emerald-700">
                            Actual studied: {formatDuration(session.actualDuration)}
                          </p>
                        )}

                        {session.sessionType === 'custom' && (
                          <span className="mt-2 inline-block rounded-md bg-purple-50 px-2 py-1 text-[10px] font-semibold text-[#8055c7]">
                            CUSTOM SESSION
                          </span>
                        )}

                        {session.rescheduledFrom && (
                          <span className="mt-2 ml-2 inline-block rounded-md bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">
                            CARRIED FORWARD
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                      <span
                        className={`w-fit rounded-lg px-3 py-1.5 text-xs font-semibold ${getStatusStyle(status)}`}
                      >
                        {status === 'partially-completed'
                          ? 'Partially completed'
                          : status.replaceAll('-', ' ')}
                      </span>

                      {status === 'not-started' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(session)}
                            title="Edit session"
                            aria-label="Edit session"
                            className="flex items-center gap-1.5 rounded-lg border border-purple-200 px-3 py-2 text-xs font-semibold text-[#8055c7] hover:bg-purple-50"
                          >
                            <Pencil size={14} />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteSession(session)}
                            disabled={deletingSessionId === session._id}
                            title="Delete session"
                            aria-label="Delete session"
                            className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingSessionId === session._id ? (
                              <LoaderCircle
                                size={14}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={14} />
                            )}
                            Delete
                          </button>
                        </>
                      )}

                      {['not-started', 'in-progress', 'paused'].includes(status) && (
                        <button
                          type="button"
                          onClick={() => handleOpenComplete(session)}
                          className="flex items-center gap-1.5 rounded-lg bg-[#8055c7] px-3 py-2 text-xs font-semibold text-white hover:bg-[#6d43ae]"
                        >
                          <Check size={14} />
                          Mark as Complete
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
          </div>
        )}
      </section>
    </div>
  )
}

export default Schedule
