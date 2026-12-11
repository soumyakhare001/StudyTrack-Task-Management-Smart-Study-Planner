
import { useEffect, useState } from 'react'
import {
    Users,
    ClipboardList,
    CheckCircle2,
    Clock3,
    BookOpen,
    RefreshCw,
    ShieldCheck,
    Activity,
    Trash2,
    UserCog
} from 'lucide-react'

import axios from 'axios';

const serverurl = "https://task-management-system-5n39.onrender.com";

const formatMinutes = (minutes = 0) => {
    const value = Math.round(minutes)
    const hours = Math.floor(value / 60)
    const remaining = value % 60

    if (hours === 0) return `${remaining} min`
    if (remaining === 0) return `${hours} hr`

    return `${hours} hr ${remaining} min`
}

function StatCard({ title, value, detail, icon: Icon }) {
    return (
        <article className="rounded-2xl border border-[#eee8f7] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <div className="rounded-xl bg-[#f2ebfc] p-3 text-[#8055c7]">
                    <Icon size={22} />
                </div>
                <Activity size={18} className="text-gray-300" />
            </div>

            <p className="mt-5 text-sm text-gray-500">{title}</p>

            <h2 className="mt-1 text-2xl font-bold text-[#302344]">
                {value}
            </h2>

            <p className="mt-1 text-xs text-gray-400">{detail}</p>
        </article>
    )
}

function AdminDashboard() {
    const [dashboard, setDashboard] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [adminUsers, setAdminUsers] = useState([])
    const [usersLoading, setUsersLoading] = useState(true)
    const [usersError, setUsersError] = useState('')
    const [deletingUserId, setDeletingUserId] = useState(null)

    const fetchAdminUsers = async () => {
        try {
            setUsersLoading(true)
            setUsersError('')

            const response = await axios.get(
                `${serverurl}/api/admin/users`,
                { withCredentials: true }
            )

            setAdminUsers(response.data.users || [])
        } catch (err) {
            console.error('Admin users error:', err)
            setUsersError(
                err.response?.data?.message || 'Unable to load users'
            )
        } finally {
            setUsersLoading(false)
        }
    }

    const handleDeleteUser = async (user) => {
        const confirmed = window.confirm(
            `Are you sure you want to permanently delete the account "${user.Username}"? This will also delete this user's tasks and Zen study records. This action cannot be undone.`
        )

        if (!confirmed) return

        try {
            setDeletingUserId(user.id)

            await axios.delete(
                `${serverurl}/api/admin/users/${user.id}`,
                { withCredentials: true }
            )

            setAdminUsers(currentUsers =>
                currentUsers.filter(item => item.id !== user.id)
            )

            // Refresh dashboard counts and recent-user information.
            await fetchDashboard()
        } catch (err) {
            console.error('Delete user error:', err)
            window.alert(
                err.response?.data?.message || 'Unable to delete this account'
            )
        } finally {
            setDeletingUserId(null)
        }
    }

    const fetchDashboard = async () => {
        try {
            setLoading(true)
            setError('')

            const response = await axios.get(
                `${serverurl}/api/admin/dashboard`,
                {
                    withCredentials: true
                }
            );

            setDashboard(response.data.dashboard)

        } catch (err) {
            console.error('Admin dashboard error:', err)

            setError(
                err.response?.data?.message || 'Unable to load dashboard'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchDashboard()
        fetchAdminUsers()
    }, [])

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="text-center">
                    <RefreshCw size={30} className="mx-auto animate-spin text-[#8055c7]" />
                    <p className="mt-3 text-sm text-gray-500">
                        Loading admin dashboard...
                    </p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                <p className="text-sm text-red-600">{error}</p>

                <button
                    onClick={fetchDashboard}
                    className="mt-4 rounded-xl bg-[#7850b9] px-5 py-2 text-sm font-semibold text-white"
                >
                    Try again
                </button>
            </div>
        )
    }

    if (!dashboard) return null

    const users = dashboard.users || {}
    const tasks = dashboard.tasks || {}
    const zen = dashboard.zen || {}
    const zenTasks = dashboard.zenTasks || {}
    const activity = dashboard.activity || []

    const maxMinutes = Math.max(
        ...activity.map(day => day.actualStudyMinutes || 0),
        1
    )

    const cards = [
        {
            title: 'Total users',
            value: users.total ?? 0,
            detail: `${users.admins ?? 0} administrators`,
            icon: Users
        },
        {
            title: 'Total tasks',
            value: tasks.total ?? 0,
            detail: `${tasks.completed ?? 0} completed`,
            icon: ClipboardList
        },
        {
            title: 'Completed tasks',
            value: tasks.completed ?? 0,
            detail: `${tasks.pending ?? 0} pending tasks`,
            icon: CheckCircle2
        },
        {
            title: 'Total study sessions',
            value: zen.totalSessions ?? 0,
            detail: `${zen.completedSessions ?? 0} fully completed`,
            icon: BookOpen
        },
        {
            title: 'Actual study time',
            value: formatMinutes(zen.actualStudyMinutes),
            detail: `${zen.actualStudyHours ?? 0} total hours`,
            icon: Clock3
        },
        {
            title: 'Zen task tracking',
            value: zenTasks.total ?? 0,
            detail: 'Tasks tracked in Zen',
            icon: Activity
        }
    ]

    return (
        <div className="space-y-8">

            <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                    <p className="mb-2 text-sm font-semibold tracking-wider text-[#8055c7]">
                        PLATFORM OVERVIEW
                    </p>

                    <h1 className="text-3xl font-bold tracking-tight text-[#302344] md:text-4xl">
                        Admin Dashboard
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Monitor users, tasks and study activity across StudyTrack.
                    </p>
                </div>

                <button
                    onClick={fetchDashboard}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e8def4] bg-white px-4 py-3 text-sm font-semibold text-[#68449f] hover:bg-[#f8f5fc]"
                >
                    <RefreshCw size={16} />
                    Refresh data
                </button>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {cards.map(card => (
                    <StatCard key={card.title} {...card} />
                ))}
            </section>

            <section className="grid gap-5 xl:grid-cols-2">

                <article className="rounded-2xl border border-[#eee8f7] bg-white p-6">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#f2ebfc] p-3 text-[#8055c7]">
                            <Activity size={21} />
                        </div>

                        <div>
                            <h2 className="font-bold text-[#302344]">
                                Study activity
                            </h2>
                            <p className="text-xs text-gray-500">
                                Actual study minutes over the last 7 days
                            </p>
                        </div>
                    </div>

                    {activity.length > 0 ? (
                        <div className="mt-8 flex h-48 items-end justify-around gap-3">
                            {activity.map(day => (
                                <div
                                    key={day._id}
                                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                                >
                                    <span className="text-xs text-gray-500">
                                        {Math.round(day.actualStudyMinutes || 0)}
                                    </span>

                                    <div className="flex h-36 w-full items-end justify-center">
                                        <div
                                            className="w-full max-w-10 rounded-t-lg bg-[#9670ce]"
                                            style={{
                                                height: `${Math.max(
                                                    ((day.actualStudyMinutes || 0) / maxMinutes) * 100,
                                                    3
                                                )}%`
                                            }}
                                        />
                                    </div>

                                    <span className="text-xs text-gray-500">
                                        {new Date(`${day._id}T12:00:00`).toLocaleDateString(
                                            'en-IN',
                                            { weekday: 'short' }
                                        )}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="py-12 text-center text-sm text-gray-400">
                            No study activity available yet.
                        </p>
                    )}
                </article>

                <article className="rounded-2xl border border-[#eee8f7] bg-white p-6">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#f2ebfc] p-3 text-[#8055c7]">
                            <BookOpen size={21} />
                        </div>

                        <div>
                            <h2 className="font-bold text-[#302344]">
                                Zen study overview
                            </h2>
                            <p className="text-xs text-gray-500">
                                Study session status and tracked time
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 space-y-4">
                        {[
                            ['Completed sessions', zen.completedSessions],
                            ['Partially completed', zen.partiallyCompletedSessions],
                            ['Interrupted sessions', zen.interruptedSessions],
                            ['Missed sessions', zen.missedSessions]
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="flex items-center justify-between border-b border-gray-100 pb-3 text-sm"
                            >
                                <span className="text-gray-500">{label}</span>
                                <span className="font-semibold text-[#302344]">
                                    {value ?? 0}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 rounded-xl bg-[#f8f5fc] p-4">
                        <p className="text-xs text-gray-500">
                            Actual focused time
                        </p>
                        <p className="mt-1 text-xl font-bold text-[#68449f]">
                            {formatMinutes(zen.actualStudyMinutes)}
                        </p>
                    </div>
                </article>
            </section>

            <section className="grid gap-5 xl:grid-cols-2">

                <article className="rounded-2xl border border-[#eee8f7] bg-white p-6">
                    <div className="flex items-center gap-3">
                        <Users className="text-[#8055c7]" size={22} />
                        <h2 className="font-bold text-[#302344]">
                            Recent users
                        </h2>
                    </div>

                    {users.recent?.length > 0 ? (
                        <div className="mt-5 space-y-4">
                            {users.recent.map(user => (
                                <div
                                    key={user.id}
                                    className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-[#302344]">
                                            {user.Username}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            Registered user
                                        </p>
                                    </div>

                                    <div className="shrink-0 text-right">
                                        <span className="rounded-full bg-[#f2ebfc] px-2 py-1 text-xs text-[#68449f]">
                                            {user.role}
                                        </span>

                                        <p className="mt-1 text-xs text-gray-400">
                                            {new Date(user.joinedAt).toLocaleDateString('en-IN')}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="py-8 text-center text-sm text-gray-400">
                            No users available.
                        </p>
                    )}
                </article>

                <article className="rounded-2xl border border-[#eee8f7] bg-white p-6">
                    <div className="flex items-center gap-3">
                        <ShieldCheck className="text-[#8055c7]" size={22} />
                        <h2 className="font-bold text-[#302344]">
                            StudyTrack task progress
                        </h2>
                    </div>

                    <div className="mt-7">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Completed tasks</span>
                            <span className="font-semibold text-[#302344]">
                                {tasks.completed ?? 0} / {tasks.total ?? 0}
                            </span>
                        </div>

                        <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#f1ebf8]">
                            <div
                                className="h-full rounded-full bg-[#9670ce] transition-all"
                                style={{
                                    width: `${tasks.total
                                        ? Math.min((tasks.completed / tasks.total) * 100, 100)
                                        : 0}%`
                                }}
                            />
                        </div>

                        <div className="mt-6 grid grid-cols-2 gap-3">
                            <div className="rounded-xl bg-[#f8f5fc] p-4">
                                <p className="text-xs text-gray-500">Completed</p>
                                <p className="mt-1 text-2xl font-bold text-[#68449f]">
                                    {tasks.completed ?? 0}
                                </p>
                            </div>

                            <div className="rounded-xl bg-[#f8f5fc] p-4">
                                <p className="text-xs text-gray-500">Pending</p>
                                <p className="mt-1 text-2xl font-bold text-[#68449f]">
                                    {tasks.pending ?? 0}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 border-t border-gray-100 pt-5">
                        <p className="text-xs text-gray-500">
                            Zen task duration tracking
                        </p>

                        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                            <div>
                                <p className="text-lg font-bold text-[#302344]">
                                    {formatMinutes(zenTasks.estimatedDuration)}
                                </p>
                                <p className="text-xs text-gray-400">Estimated</p>
                            </div>

                            <div>
                                <p className="text-lg font-bold text-[#302344]">
                                    {formatMinutes(zenTasks.completedDuration)}
                                </p>
                                <p className="text-xs text-gray-400">Completed</p>
                            </div>

                            <div>
                                <p className="text-lg font-bold text-[#302344]">
                                    {formatMinutes(zenTasks.remainingDuration)}
                                </p>
                                <p className="text-xs text-gray-400">Remaining</p>
                            </div>
                        </div>
                    </div>
                </article>
            </section>

            {/* User account management */}
            <section className="rounded-2xl border border-[#eee8f7] bg-white p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#f2ebfc] p-3 text-[#8055c7]">
                            <UserCog size={22} />
                        </div>
                        <div>
                            <h2 className="font-bold text-[#302344]">
                                Manage user accounts
                            </h2>
                            <p className="text-xs text-gray-500">
                                Delete a normal user account and its associated study data
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={fetchAdminUsers}
                        disabled={usersLoading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e8def4] bg-white px-4 py-2.5 text-sm font-semibold text-[#68449f] hover:bg-[#f8f5fc] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <RefreshCw size={15} className={usersLoading ? "animate-spin" : ""} />
                        Refresh users
                    </button>
                </div>

                {usersError && (
                    <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                        <p>{usersError}</p>
                        <button
                            onClick={fetchAdminUsers}
                            className="mt-2 font-semibold underline"
                        >
                            Try again
                        </button>
                    </div>
                )}

                {usersLoading ? (
                    <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                        <RefreshCw size={17} className="animate-spin text-[#8055c7]" />
                        Loading users...
                    </div>
                ) : !usersError && adminUsers.length === 0 ? (
                    <p className="py-10 text-center text-sm text-gray-400">
                        No user accounts found.
                    </p>
                ) : !usersError ? (
                    <div className="mt-5 overflow-x-auto">
                        <table className="w-full min-w-[520px] text-left">
                            <thead>
                                <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
                                    <th className="px-3 py-3 font-semibold">Username</th>
                                    <th className="px-3 py-3 font-semibold">Joined</th>
                                    <th className="px-3 py-3 text-right font-semibold">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {adminUsers.map(user => (
                                    <tr key={user.id} className="border-b border-gray-50 last:border-0">
                                        <td className="px-3 py-4">
                                            <p className="font-semibold text-sm text-[#302344]">
                                                {user.Username}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                User account
                                            </p>
                                        </td>
                                        <td className="px-3 py-4 text-sm text-gray-500">
                                            {user.joinedAt
                                                ? new Date(user.joinedAt).toLocaleDateString('en-IN')
                                                : '—'}
                                        </td>
                                        <td className="px-3 py-4 text-right">
                                            <button
                                                onClick={() => handleDeleteUser(user)}
                                                disabled={deletingUserId === user.id}
                                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                <Trash2 size={14} />
                                                {deletingUserId === user.id ? 'Deleting...' : 'Delete account'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : null}
            </section>

        </div>
    )
}

export default AdminDashboard
