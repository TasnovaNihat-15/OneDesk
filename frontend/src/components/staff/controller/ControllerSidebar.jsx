import {
  ClipboardList,
  FileBadge,
  FileText,
  Home,
  LogOut,
  UserRound,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import Logo from '../../Logo.jsx'
import { getCurrentStaffUser } from '../../../services/mockAuth.js'

const navItems = [
  { label: 'Dashboard', to: '/staff/controller/dashboard', icon: Home },
  { label: 'Transcript Requests', to: '/staff/controller/transcripts', icon: FileText },
  { label: 'Certificate Requests', to: '/staff/controller/certificates', icon: FileBadge },
  { label: 'Grade Sheet Requests', to: '/staff/controller/grade-sheets', icon: ClipboardList },
  { label: 'Profile', to: '/staff/controller/profile', icon: UserRound },
]

export default function ControllerSidebar({ onLogout }) {
  const staffUser = getCurrentStaffUser()

  return (
    <aside className="hidden lg:flex w-[270px] shrink-0 h-screen sticky top-0 bg-[#1F477F] text-white px-5 py-6 flex-col">
      <Logo light />

      <div className="mt-8 px-3.5">
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/50">
          Controller Office
        </p>
        <p className="mt-1 text-sm font-extrabold text-white">
          Application Scrutiny
        </p>
      </div>

      <nav className="mt-7 space-y-1.5 flex-1 overflow-y-auto">
        {navItems.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold transition-colors ${
                isActive
                  ? 'bg-[#3472CF] text-white'
                  : 'text-white/70 hover:bg-white/8 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="pt-5 border-t border-white/10">
        <div className="px-3.5 pb-3">
          <p className="text-sm font-bold text-white">
            {staffUser?.name || 'Application Scrutiny Officer'}
          </p>
          <p className="text-xs text-white/60 mt-1">
            {staffUser?.id || 'CTRL001'}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold text-white/70 hover:bg-white/8 hover:text-white transition-colors"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  )
}
