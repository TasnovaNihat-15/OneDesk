import {
    Bell,
    ClipboardCheck,
    ClipboardList,
    FileCheck2,
    FileText,
    FolderCheck,
    History,
    Home,
    LogOut,
    Megaphone,
    UserRound,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import Logo from '../Logo.jsx'
import { getCurrentStaffUser } from '../../services/session.js'

const ROLE_CONFIG = {
    intake: {
        dashboardTo: '/staff/application-verification/dashboard',
        items: [
            { label: 'Transcript Requests', icon: FileText, to: '/staff/application-verification/transcripts' },
            { label: 'Certificate Requests', icon: FileCheck2, to: '/staff/application-verification/certificates' },
            { label: 'Grade Sheet Requests', icon: ClipboardList, to: '/staff/application-verification/grade-sheets' },
            { label: 'History', icon: History, to: '/staff/application-verification/history' },
        ],
        profileTo: '/staff/application-verification/profile',
    },
    officer: {
        dashboardTo: '/staff/dashboard',
        items: [
            { label: 'Clearance Requests', icon: Bell, to: '/staff/certificates' },
        ],
        profileTo: null,
    },
    'dept-head': {
        dashboardTo: '/staff/dept-head/dashboard',
        items: [
            { label: 'Clearance Approvals', icon: ClipboardCheck, to: '/staff/dept-head/clearance' },
            { label: 'Transcript Requests', icon: FileText, to: '/staff/dept-head/transcripts' },
            { label: 'Certificate Requests', icon: FileCheck2, to: '/staff/dept-head/certificates' },
            { label: 'Grade Sheet Requests', icon: ClipboardList, to: '/staff/dept-head/grade-sheets' },
            { label: 'History', icon: History, to: '/staff/dept-head/history' },
        ],
        profileTo: '/staff/dept-head/profile',
    },
    authority: {
        dashboardTo: '/staff/dashboard',
        items: [
            { label: 'Transcript Verification', icon: ClipboardList, to: '/staff/transcripts/verification' },
        ],
        profileTo: null,
    },
    registrar: {
        dashboardTo: '/staff/dashboard',
        items: [
            { label: 'Transcript Verification', icon: ClipboardList, to: '/staff/transcripts/verification' },
            { label: 'Transcript Processing', icon: FileText, to: '/staff/transcripts/processing' },
            { label: 'Grade Sheet Requests', icon: ClipboardList, to: '/staff/grade-sheets' },
        ],
        profileTo: null,
    },
    generator: {
        dashboardTo: '/staff/document-generation',
        items: [
            { label: 'Transcript Requests', icon: FileText, to: '/staff/document-generation/transcripts' },
            { label: 'Certificate Requests', icon: FileCheck2, to: '/staff/document-generation/certificates' },
            { label: 'Grade Sheet Requests', icon: ClipboardList, to: '/staff/document-generation/grade-sheets' },
            { label: 'History', icon: History, to: '/staff/document-generation/history' },
        ],
        profileTo: '/staff/document-generation/profile',
    },
    verifier: {
        dashboardTo: '/staff/document-verification/dashboard',
        items: [
            { label: 'Transcript Requests', icon: FileText, to: '/staff/document-verification/transcripts' },
            { label: 'Certificate Requests', icon: FileCheck2, to: '/staff/document-verification/certificates' },
            { label: 'Grade Sheet Requests', icon: ClipboardList, to: '/staff/document-verification/grade-sheets' },
            { label: 'History', icon: History, to: '/staff/document-verification/history' },
        ],
        profileTo: '/staff/document-verification/profile',
    },
    signing: {
        dashboardTo: '/staff/document-signing',
        items: [
            { label: 'Transcript Requests', icon: FileText, to: '/staff/document-signing/transcripts' },
            { label: 'Certificate Requests', icon: FileCheck2, to: '/staff/document-signing/certificates' },
            { label: 'Grade Sheet Requests', icon: ClipboardList, to: '/staff/document-signing/grade-sheets' },
            { label: 'History', icon: History, to: '/staff/document-signing/history' },
        ],
        profileTo: '/staff/document-signing/profile',
    },
    delivery: {
        dashboardTo: '/staff/document-delivery',
        items: [
            { label: 'Transcript Requests', icon: FileText, to: '/staff/document-delivery/transcripts' },
            { label: 'Certificate Requests', icon: FileCheck2, to: '/staff/document-delivery/certificates' },
            { label: 'Grade Sheet Requests', icon: ClipboardList, to: '/staff/document-delivery/grade-sheets' },
            { label: 'Collected Documents', icon: FolderCheck, to: '/staff/document-delivery/collected' },
        ],
        profileTo: '/staff/document-delivery/profile',
    },
}

const STAFF_ROLE_NAMES = {
    intake: 'Application Verification Officer',
    officer: 'Clearance Officer',
    authority: 'Department Authority',
    registrar: 'Registrar Staff',
    generator: 'Document Generation Officer',
    verifier: 'Document Verification Officer',
    signing: 'Document Signing / Authorization Officer',
    delivery: 'Delivery & Collection Officer',
}

function linkClass({ isActive }) {
    return `w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold transition-colors ${isActive
        ? 'bg-white/14 text-white'
        : 'text-white/65 hover:bg-white/8 hover:text-white'
        }`
}

export default function StaffSidebar({ onLogout }) {
    const staffUser = getCurrentStaffUser()
    const role = staffUser?.role
    const config = ROLE_CONFIG[role]

    return (
        <aside className="hidden lg:flex w-[250px] shrink-0 sticky top-0 h-screen self-start bg-[#1F477F] text-white px-5 py-6 flex-col">
            <Logo light />

            <nav className="mt-10 space-y-1.5 flex-1 overflow-y-auto">

                <NavLink to={config?.dashboardTo || '/staff/dashboard'} end className={linkClass}>
                    <Home size={18} />
                    Dashboard
                </NavLink>

                {config?.items.map(({ label, icon: Icon, to }) => (
                    <NavLink key={to} to={to} className={linkClass}>
                        <Icon size={18} />
                        {label}
                    </NavLink>
                ))}

                {config?.profileTo && (
                    <NavLink to={config.profileTo} className={linkClass}>
                        <UserRound size={18} />
                        Profile
                    </NavLink>
                )}

                {/* Notices — available to everyone */}
                <NavLink to="/staff/notices" className={linkClass}>
                    <Megaphone size={18} />
                    Notices
                </NavLink>

            </nav>

            {/* Staff Profile */}
            <div className="pt-6 border-t border-white/10">
                <div className="px-3.5 py-3 rounded-xl">
                    <p className="text-sm font-bold text-white">
                        {staffUser?.name || 'Staff User'}
                    </p>

                    <p className="text-xs text-white/65 mt-1">
                        {STAFF_ROLE_NAMES[role] || 'Staff'}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onLogout}
                    className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold text-white/65 hover:bg-white/8 hover:text-white transition-colors mt-2"
                >
                    <LogOut size={18} />
                    Logout
                </button>
            </div>
        </aside>
    )
}