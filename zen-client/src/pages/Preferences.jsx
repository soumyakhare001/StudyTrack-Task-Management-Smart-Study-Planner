
import { useEffect, useState } from 'react'
import {
  Clock3,
  Target,
  Coffee,
  CalendarDays,
  Save,
  Settings2
} from 'lucide-react'
import api from '../services/api'

const days = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
]

function Preferences() {
  const [preferences, setPreferences] = useState({
    dailyStudyGoal: 6,
    preferredSessionDuration: 60,
    breakDuration: 10,
    timezone: 'Asia/Kolkata'
  })

  const [availability, setAvailability] = useState(
    days.map((day) => ({
      day,
      enabled: day !== 'Sunday',
      startTime: '09:00',
      endTime: '17:00'
    }))
  )

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Fetch saved preferences
  useEffect(() => {
    const fetchPreferences = async () => {
      try {
        const response = await api.get('/zen/availability')
        const saved = response.data.availability

        setPreferences({
          dailyStudyGoal: saved.dailyStudyGoal,
          preferredSessionDuration: saved.preferredSessionDuration,
          breakDuration: saved.breakDuration,
          timezone: saved.timezone
        })

        setAvailability(
          days.map((day) => {
            const savedSlot = saved.availability.find(
              (slot) => slot.day === day
            )

            return savedSlot
              ? { ...savedSlot, enabled: true }
              : {
                  day,
                  enabled: false,
                  startTime: '09:00',
                  endTime: '17:00'
                }
          })
        )
      } catch (err) {
        if (err.response?.status !== 404) {
          setError(
            err.response?.data?.message ||
            'Unable to load preferences.'
          )
        }
      } finally {
        setLoading(false)
      }
    }

    fetchPreferences()
  }, [])

  const updatePreference = (key, value) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: value
    }))
  }

  const updateAvailability = (index, key, value) => {
    setAvailability((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [key]: value } : item
      )
    )
  }

  // Create or update preferences
  const handleSave = async (e) => {
    e.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    const payload = {
      ...preferences,
      availability: availability
        .filter((item) => item.enabled)
        .map(({ day, startTime, endTime }) => ({
          day,
          startTime,
          endTime
        }))
    }

    if (!payload.availability.length) {
      setError('Please select at least one available day.')
      setSaving(false)
      return
    }

    try {
      try {
        await api.patch('/zen/availability', payload)
        setSuccess('Preferences updated successfully!')
      } catch (err) {
        if (err.response?.status === 404) {
          await api.post('/zen/availability', payload)
          setSuccess('Preferences saved successfully!')
        } else {
          throw err
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to save preferences.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <section>
        <p className="text-sm font-medium text-[#8055c7]">
          PERSONALIZE YOUR STUDY EXPERIENCE
        </p>

        <h1 className="mt-2 text-3xl font-bold text-[#302344]">
          Study Preferences
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Tell Zen when and how you prefer to study.
        </p>
      </section>

      {loading && (
        <p className="rounded-xl bg-purple-50 p-3 text-sm text-[#8055c7]">
          Loading your preferences...
        </p>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
          {success}
        </p>
      )}

      <section className="rounded-2xl border border-purple-100 bg-white p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-purple-50 p-3 text-[#8055c7]">
            <Target size={22} />
          </div>

          <div>
            <h2 className="font-bold text-[#302344]">
              Daily study goal
            </h2>
            <p className="text-sm text-gray-400">
              Set your target focused study hours.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <input
            type="range"
            min="1"
            max="12"
            disabled={loading}
            value={preferences.dailyStudyGoal}
            onChange={(e) =>
              updatePreference(
                'dailyStudyGoal',
                Number(e.target.value)
              )
            }
            className="h-2 flex-1 cursor-pointer accent-[#8055c7]"
          />

          <span className="min-w-20 rounded-xl bg-purple-50 px-4 py-3 text-center font-bold text-[#8055c7]">
            {preferences.dailyStudyGoal} hrs
          </span>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <article className="rounded-2xl border border-purple-100 bg-white p-6">
          <div className="flex items-center gap-3">
            <Clock3 className="text-[#8055c7]" />

            <div>
              <h2 className="font-bold text-[#302344]">
                Focus duration
              </h2>
              <p className="text-xs text-gray-400">
                Preferred length of each session
              </p>
            </div>
          </div>

          <select
            disabled={loading}
            value={preferences.preferredSessionDuration}
            onChange={(e) =>
              updatePreference(
                'preferredSessionDuration',
                Number(e.target.value)
              )
            }
            className="mt-6 w-full rounded-xl border border-purple-100 bg-[#faf9fc] p-3 outline-none focus:border-[#8055c7]"
          >
            <option value={25}>25 minutes</option>
            <option value={45}>45 minutes</option>
            <option value={60}>60 minutes</option>
            <option value={90}>90 minutes</option>
            <option value={120}>120 minutes</option>
          </select>
        </article>

        <article className="rounded-2xl border border-purple-100 bg-white p-6">
          <div className="flex items-center gap-3">
            <Coffee className="text-[#8055c7]" />

            <div>
              <h2 className="font-bold text-[#302344]">
                Break duration
              </h2>
              <p className="text-xs text-gray-400">
                Rest time between focus sessions
              </p>
            </div>
          </div>

          <select
            disabled={loading}
            value={preferences.breakDuration}
            onChange={(e) =>
              updatePreference(
                'breakDuration',
                Number(e.target.value)
              )
            }
            className="mt-6 w-full rounded-xl border border-purple-100 bg-[#faf9fc] p-3 outline-none focus:border-[#8055c7]"
          >
            <option value={5}>5 minutes</option>
            <option value={10}>10 minutes</option>
            <option value={15}>15 minutes</option>
            <option value={20}>20 minutes</option>
          </select>
        </article>
      </section>

      <section className="rounded-2xl border border-purple-100 bg-white p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-purple-50 p-3 text-[#8055c7]">
            <CalendarDays size={22} />
          </div>

          <div>
            <h2 className="font-bold text-[#302344]">
              Weekly availability
            </h2>
            <p className="text-sm text-gray-400">
              Select the days and hours when you can study.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {availability.map((item, index) => (
            <div
              key={item.day}
              className="grid gap-4 rounded-xl bg-[#faf9fc] p-4 sm:grid-cols-[1fr_1fr_1fr]"
            >
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  disabled={loading}
                  checked={item.enabled}
                  onChange={(e) =>
                    updateAvailability(
                      index,
                      'enabled',
                      e.target.checked
                    )
                  }
                  className="h-4 w-4 accent-[#8055c7]"
                />

                <span className="font-medium text-gray-700">
                  {item.day}
                </span>
              </label>

              <label className="space-y-1">
                <span className="text-xs text-gray-400">
                  Start time
                </span>

                <input
                  type="time"
                  disabled={loading || !item.enabled}
                  value={item.startTime}
                  onChange={(e) =>
                    updateAvailability(
                      index,
                      'startTime',
                      e.target.value
                    )
                  }
                  className="w-full rounded-lg border border-purple-100 bg-white p-2 disabled:opacity-40"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs text-gray-400">
                  End time
                </span>

                <input
                  type="time"
                  disabled={loading || !item.enabled}
                  value={item.endTime}
                  onChange={(e) =>
                    updateAvailability(
                      index,
                      'endTime',
                      e.target.value
                    )
                  }
                  className="w-full rounded-lg border border-purple-100 bg-white p-2 disabled:opacity-40"
                />
              </label>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-purple-100 bg-white p-6">
        <div className="flex items-center gap-3">
          <Settings2 className="text-[#8055c7]" />

          <div>
            <h2 className="font-bold text-[#302344]">
              Time zone
            </h2>
            <p className="text-xs text-gray-400">
              Used to calculate your study schedule.
            </p>
          </div>
        </div>

        <select
          disabled={loading}
          value={preferences.timezone}
          onChange={(e) =>
            updatePreference('timezone', e.target.value)
          }
          className="mt-5 w-full rounded-xl border border-purple-100 bg-[#faf9fc] p-3 outline-none focus:border-[#8055c7]"
        >
          <option value="Asia/Kolkata">
            India Standard Time (IST)
          </option>
          <option value="UTC">
            Coordinated Universal Time (UTC)
          </option>
        </select>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving || loading}
          className="flex items-center gap-2 rounded-xl bg-[#8055c7] px-6 py-3 font-semibold text-white shadow-lg shadow-purple-200 transition hover:bg-[#7045b7] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save size={18} />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>
    </form>
  )
}

export default Preferences
