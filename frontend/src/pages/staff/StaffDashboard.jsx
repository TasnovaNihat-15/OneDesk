import {
    ArrowRight,
    FileText,
    FileCheck2,
    ClipboardList,
    Clock,
    CheckCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import StaffLayout from '../../layouts/StaffLayout.jsx'
import { getCurrentStaffUser } from '../../services/session.js'
import StatusBadge from '../../components/student/StatusBadge.jsx'
import {
    staffRequests,
    staffDashboardStats,
    certificateRequests,
    transcriptRequests,
    gradeSheetRequests,
} from '../../data/mockData.js'

const ROLE_CONFIG = {
    officer: {
        title: 'Clearance Dashboard',
        description: 'Review and manage student clearance requests.',
        stats: [
            { label: 'Pending Clearance', value: staffDashboardStats.pendingClearance, icon: Clock, accent: true },
            { label: 'Pending Requests', value: staffDashboardStats.pendingRequests, icon: FileText },
            { label: 'Approved Today', value: 3, icon: CheckCircle },
            { label: 'Returned Requests', value: 1, icon: FileCheck2 },
        ],
    },
    authority: {
        title: 'Department Dashboard',
        description: 'Verify academic document requests from your department.',
        stats: [
            { label: 'Pending Verification', value: staffDashboardStats.pendingVerification, icon: Clock, accent: true },
            { label: 'Verified Today', value: 5, icon: CheckCircle },
            { label: 'Returned Requests', value: 2, icon: FileText },
            { label: 'Total Requests', value: staffDashboardStats.pendingRequests + 5 + 2, icon: FileCheck2 },
        ],
    },
    registrar: {
        title: 'Registrar Dashboard',
        description: 'Process and manage academic document requests.',
        stats: [
            { label: 'Pending Processing', value: staffDashboardStats.readyForProcessing, icon: Clock, accent: true },
            { label: 'Ready for Processing', value: 4, icon: CheckCircle },
            { label: 'Completed Today', value: 7, icon: FileCheck2 },
            { label: 'Returned Requests', value: 1, icon: FileText },
        ],
    },
}

function StatCard({ label, value, icon: Icon, accent = false }) {
    return (
        <div
            className={`rounded-2xl border p-5 sm:p-6 transition-colors ${accent
                ? 'border-primary/10 bg-primary text-white'
                : 'border-[#E2EAF5] bg-white hover:border-primary/20'
                }`}
        >
            <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent ? 'bg-white/14 text-white' : 'bg-primary-soft text-primary'
                    }`}
            >
                <Icon size={19} />
            </div>

            <p
                className={`mt-5 text-xs font-semibold ${accent ? 'text-white/65' : 'text-muted'
                    }`}
            >
                {label}
            </p>

            <p
                className={`mt-1 text-3xl font-black ${accent ? 'text-white' : 'text-ink'
                    }`}
            >
                {value}
            </p>
        </div>
    )
}

function RequestOverviewCard({ title, count, icon: Icon }) {
    return (
        <div className="rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-6 hover:border-primary/20 transition-colors">
            <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center flex-shrink-0">
                    <Icon size={19} />
                </div>
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-muted">{title}</p>
                    <p className="text-2xl font-black text-ink mt-1">{count}</p>
                </div>
            </div>
        </div>
    )
}



export default function StaffDashboard() {
    const staffUser = getCurrentStaffUser()
    const userRole = staffUser?.role || 'officer'
    const config = ROLE_CONFIG[userRole]

    return (
        <StaffLayout
            title={config.title}
            description={config.description}
        >
            {/* Summary Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
                {config.stats.map((stat, index) => (
                    <StatCard
                        key={index}
                        label={stat.label}
                        value={stat.value}
                        icon={stat.icon}
                        accent={stat.accent || false}
                    />
                ))}
            </div>

            {/* Request Overview */}
            <div className="mb-8">
                <p className="text-xs font-black uppercase tracking-[0.15em] text-primary mb-5">
                    Request Overview
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <RequestOverviewCard
                        title="Certificate Requests"
                        count={certificateRequests.length}
                        icon={FileCheck2}
                    />
                    <RequestOverviewCard
                        title="Transcript Requests"
                        count={transcriptRequests.length}
                        icon={FileText}
                    />
                    <RequestOverviewCard
                        title="Grade Sheet Requests"
                        count={gradeSheetRequests.length}
                        icon={ClipboardList}
                    />
                </div>
            </div>

            {/* Recent Requests Table */}
            <div className="mb-8">
                <p className="text-xs font-black uppercase tracking-[0.15em] text-primary mb-5">
                    Recent Requests
                </p>

                <div className="rounded-2xl border border-[#E2EAF5] bg-white overflow-hidden shadow-sm">
                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-[#E2EAF5] bg-[#F9FAFB]">
                                    <th className="px-6 py-3.5 text-left text-[11px] font-black uppercase tracking-wider text-muted">
                                        Request ID
                                    </th>
                                    <th className="px-6 py-3.5 text-left text-[11px] font-black uppercase tracking-wider text-muted">
                                        Student
                                    </th>
                                    <th className="px-6 py-3.5 text-left text-[11px] font-black uppercase tracking-wider text-muted">
                                        Document Type
                                    </th>
                                    <th className="px-6 py-3.5 text-left text-[11px] font-black uppercase tracking-wider text-muted">
                                        Current Stage
                                    </th>
                                    <th className="px-6 py-3.5 text-left text-[11px] font-black uppercase tracking-wider text-muted">
                                        Status
                                    </th>
                                    <th className="px-6 py-3.5 text-center text-[11px] font-black uppercase tracking-wider text-muted">
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {staffRequests.map((request, index) => (
                                    <tr
                                        key={request.id}
                                        className={`border-b border-[#E2EAF5] hover:bg-[#F5F7FA] transition-colors last:border-b-0 ${index % 2 === 0 ? 'bg-white' : 'bg-[#FAFBFC]'
                                            }`}
                                    >
                                        <td className="px-6 py-4 text-sm font-bold text-primary">
                                            {request.id}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div>
                                                <p className="text-sm font-bold text-ink">
                                                    {request.studentName}
                                                </p>
                                                <p className="text-xs text-muted">
                                                    {request.studentId}
                                                </p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-bold text-ink">
                                            {request.documentType}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-muted">
                                            {request.currentStage}
                                        </td>
                                        <td className="px-6 py-4">
                                            <StatusBadge status={request.status} />
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {request.documentType === 'Certificate' ? (
                                                <Link
                                                    to={`/staff/certificates/${request.id}`}
                                                    className="text-primary hover:text-primary-dark font-bold text-sm transition-colors"
                                                >
                                                    Review
                                                </Link>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className="text-primary/50 font-bold text-sm cursor-default"
                                                >
                                                    Review
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="md:hidden p-4 space-y-3">
                        {staffRequests.map((request) => (
                            <div
                                key={request.id}
                                className="rounded-2xl border border-[#E2EAF5] bg-white p-4 space-y-3 hover:border-primary/20 transition-colors"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-bold text-primary">
                                            {request.id}
                                        </p>
                                        <p className="text-xs font-semibold text-ink mt-1">
                                            {request.studentName}
                                        </p>
                                        <p className="text-xs text-muted mt-0.5">
                                            {request.studentId}
                                        </p>
                                    </div>
                                    <StatusBadge status={request.status} />
                                </div>

                                <div className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-[#F0F2F5]">
                                    <div>
                                        <p className="text-xs font-semibold text-muted uppercase tracking-wide">Document</p>
                                        <p className="font-bold text-ink mt-1">
                                            {request.documentType}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-muted uppercase tracking-wide">Stage</p>
                                        <p className="font-bold text-ink mt-1">
                                            {request.currentStage}
                                        </p>
                                    </div>
                                </div>

                                {request.documentType === 'Certificate' ? (
                                    <Link
                                        to={`/staff/certificates/${request.id}`}
                                        className="block w-full text-center text-primary hover:text-primary-dark hover:bg-primary/5 font-bold text-sm transition-colors py-2 rounded-lg"
                                    >
                                        Review
                                    </Link>
                                ) : (
                                    <button
                                        type="button"
                                        className="w-full text-center text-primary/50 font-bold text-sm py-2 rounded-lg cursor-default"
                                    >
                                        Review
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div>
                <p className="text-xs font-black uppercase tracking-[0.15em] text-primary mb-5">Quick Actions</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Link
                        to="/staff/certificates"
                        className="rounded-2xl border border-[#E2EAF5] bg-white p-5 text-left hover:border-primary hover:bg-primary/5 transition-all group"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold text-muted">Review</p>
                                <p className="mt-2 font-bold text-ink group-hover:text-primary transition-colors">
                                    Certificate Requests
                                </p>
                            </div>

                            <ArrowRight
                                size={19}
                                className="text-muted group-hover:text-primary transition-colors flex-shrink-0"
                            />
                        </div>
                    </Link>

                    <Link
                        to="/staff/transcripts/verification"
                        className="rounded-2xl border border-[#E2EAF5] bg-white p-5 text-left hover:border-primary hover:bg-primary/5 transition-all group"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold text-muted">Review</p>

                                <p className="mt-2 font-bold text-ink group-hover:text-primary transition-colors">
                                    Transcript Requests
                                </p>
                            </div>

                            <ArrowRight
                                size={19}
                                className="text-muted group-hover:text-primary transition-colors flex-shrink-0"
                            />
                        </div>
                    </Link>

                    <Link
                        to="/staff/grade-sheets"
                        className="rounded-2xl border border-[#E2EAF5] bg-white p-5 text-left hover:border-primary hover:bg-primary/5 transition-all group"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold text-muted">
                                    Process
                                </p>

                                <p className="mt-2 font-bold text-ink group-hover:text-primary transition-colors">
                                    Grade Sheet Requests
                                </p>
                            </div>

                            <ArrowRight
                                size={19}
                                className="text-muted group-hover:text-primary transition-colors flex-shrink-0"
                            />
                        </div>
                    </Link>
                </div>
            </div>
        </StaffLayout>
    )
}
