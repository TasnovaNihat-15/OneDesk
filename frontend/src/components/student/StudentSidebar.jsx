import {
  Bell,
  ChevronDown,
  FileText,
  Home,
  LogOut,
  UserRound,
  PlusSquare,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'

const items = [
  { label: 'Dashboard', icon: Home, to: '/student/dashboard' },
  { label: 'Document Applications', icon: PlusSquare, to: '/student/apply' },
  { label: 'Notices', icon: Bell, to: '/student/notices' },
  { label: 'Profile', icon: UserRound, to: '/student/profile' },
]

export default function StudentSidebar({ onLogout }) {
  const location = useLocation()
  const isRequestsPage =
    location.pathname === '/student/requests' ||
    location.pathname === '/student/action-required'

  const [requestsOpen, setRequestsOpen] = useState(isRequestsPage)

  useEffect(() => {
    if (isRequestsPage) {
      setRequestsOpen(true)
    }
  }, [isRequestsPage])

  return (
    <aside className="hidden lg:flex w-[270px] shrink-0 h-screen sticky top-0 self-start overflow-y-auto bg-[#123F73] text-white px-5 py-6 flex-col">
      <div className="flex flex-col items-center text-center">
        <div className="w-[92px] h-[82px] rounded-xl bg-white flex items-center justify-center overflow-hidden shadow-sm">
          <img
            src="/sust-logo.png"
            alt="SUST logo"
            className="w-[78px] h-[70px] object-contain"
          />
        </div>

        <div className="mt-4 text-[21px] font-extrabold tracking-[-0.02em]">
          SUST OneDesk
        </div>
      </div>

      <div className="mt-7 border-t border-white/15" />

      <nav className="mt-6 space-y-1.5">
        <NavLink
          to="/student/dashboard"
          className={({ isActive }) =>
            `w-full flex items-center gap-3 px-3.5 py-3.5 rounded-xl text-[15px] font-bold transition-all ${
              isActive
                ? 'bg-[#2D68C4] text-white shadow-[0_8px 20px_rgba(0,0,0,0.10)]'
                : 'text-white/80 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <Home size={20} strokeWidth={1.9} />
          <span>Dashboard</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setRequestsOpen((prev) => !prev)}
          className="w-full flex items-center justify-between gap-3 px-3.5 py-3.5 rounded-xl text-[15px] font-bold text-white/80 hover:bg-white/10 hover:text-white transition-all"
        >
          <span className="flex items-center gap-3">
            <FileText size={20} strokeWidth={1.9} />
            My Requests
          </span>
          <ChevronDown
            size={18}
            className={`transition-transform ${requestsOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {requestsOpen && (
          <div className="ml-8 space-y-1">
            <NavLink
              to="/student/requests"
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-[14px] font-semibold ${
                  isActive
                    ? 'bg-[#2D68C4] text-white'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              General Applications
            </NavLink>

            <NavLink
              to="/student/action-required"
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-[14px] font-semibold ${
                  isActive
                    ? 'bg-[#2D68C4] text-white'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              Action Required
            </NavLink>
          </div>
        )}

        {items.slice(1).map(({ label, icon: Icon, to }) => (
          <NavLink
            key={label}
            to={to}
            className={({ isActive }) =>
              `w-full flex items-center gap-3 px-3.5 py-3.5 rounded-xl text-[15px] font-bold transition-all ${
                isActive
                  ? 'bg-[#2D68C4] text-white shadow-[0_8px 20px_rgba(0,0,0,0.10)]'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon size={20} strokeWidth={1.9} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto pt-6 border-t border-white/15">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3.5 py-3.5 rounded-xl text-[15px] font-bold text-white/80 hover:bg-white/10 hover:text-white transition-all"
        >
          <LogOut size={20} strokeWidth={1.9} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}
