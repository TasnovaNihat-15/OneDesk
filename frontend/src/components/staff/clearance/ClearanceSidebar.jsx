import { Bell, ClipboardCheck, History, Home, LogOut, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { getCurrentStaffUser } from '../../../services/session.js'
import { getClearanceOfficeByRole } from '../../../services/clearanceConfig.js'

const APPLICATIONS_PATH = '/staff/clearance/applications'

export default function ClearanceSidebar({ onLogout }) {
  const staffUser = getCurrentStaffUser()
  const office = getClearanceOfficeByRole(staffUser?.role)
  const isOfficeHead = office?.level === 'head'
  const location = useLocation()
  const currentStatus = new URLSearchParams(location.search).get('status')

  // Officer-level roles can have a recommendation returned to them by their
  // Office Head, so they get an Action Required shortcut. Heads cause the
  // return, not receive it, so they don't need this link.
  const navItems = isOfficeHead
    ? [
      { label: 'Dashboard', to: '/staff/clearance/dashboard', icon: Home, matchStatus: undefined },
      { label: 'Clearance Applications', to: APPLICATIONS_PATH, icon: ClipboardCheck, matchStatus: undefined },
      { label: 'History', to: '/staff/clearance/history', icon: History, matchStatus: undefined },
      { label: 'Notices', to: '/staff/clearance/notices', icon: Bell, matchStatus: undefined },
      { label: 'Profile', to: '/staff/clearance/profile', icon: UserRound, matchStatus: undefined },
    ]
    : [
      { label: 'Dashboard', to: '/staff/clearance/dashboard', icon: Home, matchStatus: undefined },
      { label: 'Clearance Applications', to: APPLICATIONS_PATH, icon: ClipboardCheck, matchStatus: null },
      { label: 'Action Required', to: '/staff/clearance/action-required', icon: Bell, matchStatus: undefined },
      { label: 'History', to: '/staff/clearance/history', icon: History, matchStatus: undefined },
      { label: 'Notices', to: '/staff/clearance/notices', icon: Bell, matchStatus: undefined },
      { label: 'Profile', to: '/staff/clearance/profile', icon: UserRound, matchStatus: undefined },
    ]

  function isItemActive({ to, matchStatus }) {
    // Plain items (Dashboard, Notices, Profile) match on pathname alone.
    if (matchStatus === undefined) return location.pathname === to
    // Clearance Applications and Action Required share the same pathname,
    // so they're disambiguated by the ?status= query param instead.
    return location.pathname === APPLICATIONS_PATH && currentStatus === matchStatus
  }

  return (
    <aside className="hidden lg:flex w-[270px] shrink-0 h-screen sticky top-0 bg-[#1F477F] text-white px-5 py-6 flex-col">
      {/* SUST logo + OneDesk branding */}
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

      <div className="mt-8 px-3.5">
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/50">
          Clearance Administration
        </p>
        <p className="mt-1 text-sm font-extrabold text-white">
          {office?.key === 'department'
            ? office?.level === 'head' ? 'Department Head' : 'Departmental Clearance Officer'
            : office?.level === 'head'
              ? `${office?.name || 'Clearance Office'} Head`
              : office?.name || 'Clearance Office'}
        </p>
      </div>

      <nav className="mt-7 space-y-1.5 flex-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = isItemActive(item)
          return (
            <Link
              key={`${item.to}-${item.label}`}
              to={item.to}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold transition-colors ${active ? 'bg-[#3472CF] text-white' : 'text-white/70 hover:bg-white/8 hover:text-white'
                }`}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="pt-5 border-t border-white/10">
        <div className="px-3.5 pb-3">
          <p className="text-sm font-bold text-white">{staffUser?.name || 'Clearance Officer'}</p>
          <p className="text-xs text-white/60 mt-1">{staffUser?.id || 'STAFF'}</p>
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