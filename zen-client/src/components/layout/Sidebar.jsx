
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  CalendarDays,
  Timer,
  ChartNoAxesCombined,
  Sparkles,
  Settings2,
  ArrowLeft
} from 'lucide-react'

const navigation = [
  { name: 'Overview', path: '/', icon: LayoutDashboard },
  { name: 'My Schedule', path: '/schedule', icon: CalendarDays },
  { name: 'Focus Session', path: '/focus', icon: Timer },
  { name: 'Analytics', path: '/analytics', icon: ChartNoAxesCombined },
  { name: 'Preferences', path: '/preferences', icon: Settings2 }
]

function Sidebar() {
  return (
    <aside className="flex w-full flex-col border-r border-[#eeeaf5] bg-white p-5 md:sticky md:top-0 md:h-screen md:w-64">
      <div className="mb-10 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#8055c7] text-white">
          <Sparkles size={23} />
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#39245b]">
            zen
          </h1>
          <p className="text-xs text-gray-400">StudyTrack workspace</p>
        </div>
      </div>

      <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-gray-400">
        Workspace
      </p>

      <nav className="flex flex-row gap-2 overflow-x-auto md:flex-col">
        {navigation.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#f0e9fb] text-[#7546b5]'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-[#7546b5]'
              }`
            }
          >
            <Icon size={19} />
            {name}
          </NavLink>
        ))}
      </nav>

      <div className="mt-8 hidden rounded-2xl bg-[#f8f4ff] p-4 md:block">
        <Sparkles className="mb-2 text-[#8055c7]" size={20} />
        <p className="text-sm font-semibold text-[#4b3470]">
          Stay consistent.
        </p>
        <p className="mt-1 text-xs leading-5 text-gray-500">
          Small focused sessions lead to big achievements.
        </p>
      </div>

      <div className="mt-4 hidden md:block">
        <a
          href="https://task-management-system-five-pink.vercel.app/home"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-500 transition hover:bg-[#f0e9fb] hover:text-[#7546b5]"
        >
          <ArrowLeft size={19} />
          Back to StudyTrack
        </a>
      </div>
    </aside>
  )
}

export default Sidebar
