import { UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import StaffSidebar from '../components/staff/StaffSidebar.jsx'
import ClearanceSidebar from '../components/staff/clearance/ClearanceSidebar.jsx'
import SuperAdminSidebar from '../components/staff/superAdmin/SuperAdminSidebar.jsx'
import { getCurrentStaffUser, logoutMockUser } from '../services/session.js'
import { isClearanceRole } from '../services/clearanceConfig.js'

export default function StaffLayout({
    title,
    eyebrow,
    description,
    children,
}) {
    const navigate = useNavigate()
    const staffUser = getCurrentStaffUser()
    const isClearance = isClearanceRole(staffUser?.role)
    const isSuperAdmin = staffUser?.role === 'super-admin'

    function handleLogout() {
        logoutMockUser()
        navigate('/', { replace: true })

        setTimeout(() => {
            window.scrollTo({
                top: 0,
                left: 0,
                behavior: 'auto',
            })
        }, 0)
    }

    return (
        <div className="min-h-screen bg-[#F5F8FD] lg:flex">
            {isSuperAdmin ? (
                <SuperAdminSidebar onLogout={handleLogout} />
            ) : isClearance ? (
                <ClearanceSidebar onLogout={handleLogout} />
            ) : (
                <StaffSidebar onLogout={handleLogout} />
            )}

            <div className="flex-1 min-w-0">
                <header className="lg:hidden h-[72px] bg-white border-b border-[#E4EAF3] px-5 flex items-center justify-between">
                    <Logo />

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="text-xs font-extrabold text-primary"
                    >
                        Logout
                    </button>
                </header>

                <main className="max-w-[1220px] mx-auto px-5 sm:px-7 lg:px-8 py-7 sm:py-8">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
                        <div>
                            

                            <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-[-0.035em] text-ink">
                                {title}
                            </h1>

                            {description && (
                                <p className="mt-2 text-sm leading-6 text-muted max-w-[720px]">
                                    {description}
                                </p>
                            )}
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                className="h-11 px-3.5 rounded-xl border border-[#DEE6F1] bg-white flex items-center gap-3"
                            >
                                <span className="w-7 h-7 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                                    <UserRound size={15} />
                                </span>

                                <div className="hidden sm:block text-left">
                                    <p className="text-[11px] font-extrabold text-ink">{staffUser?.id || 'STAFF'}</p>
                                    <p className="text-xs text-muted font-bold">{staffUser?.name || 'Staff User'}</p>
                                </div>
                            </button>
                        </div>
                    </div>

                    {children}
                </main>
            </div>
        </div>
    )
}