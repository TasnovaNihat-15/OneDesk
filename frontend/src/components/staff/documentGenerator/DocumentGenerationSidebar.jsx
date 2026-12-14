import {
    FileCheck2,
    FileOutput,
    Home,
    LogOut,
    UserRound,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import Logo from '../../Logo.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'

const navItems = [
    { label: 'Dashboard', to: '/staff/document-generation', icon: Home },
    { label: 'Generated Documents', to: '/staff/document-generation/generated', icon: FileCheck2 },
    { label: 'Profile', to: '/staff/document-generation/profile', icon: UserRound },
]

export default function DocumentGenerationSidebar({ onLogout }) {
    const staffUser = getCurrentStaffUser()

    return (
        <aside className="hidden lg:flex w-[270px] shrink-0 h-screen sticky top-0 bg-[#1F477F] text-white px-5 py-6 flex-col">
            <Logo light />

            <div className="mt-8 px-3.5">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/50">
                    Document Generation Office
                </p>
                <p className="mt-1 text-sm font-extrabold text-white">
                    Registrar Processing
                </p>
            </div>

            <nav className="mt-7 space-y-1.5 flex-1 overflow-y-auto">
                {navItems.map(({ label, to, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={to === '/staff/document-generation'}
                        className={({ isActive }) =>
                            `w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold transition-colors ${isActive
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
                        {staffUser?.name || 'Document Generation Officer'}
                    </p>
                    <p className="text-xs text-white/60 mt-1">
                        {staffUser?.id || 'DOCGEN001'}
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