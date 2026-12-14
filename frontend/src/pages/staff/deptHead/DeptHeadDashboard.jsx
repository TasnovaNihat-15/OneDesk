import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import useStageQueue from '../../../hooks/useStageQueue.js'
import { label, tierLabel, formatDateTime } from '../../../utils/applicationLabels.js'
import QueueFlagBadge from '../../../components/staff/QueueFlagBadge.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'

const TYPE_OPTIONS = ['TRANSCRIPT', 'CERTIFICATE', 'GRADE_SHEET']

export default function DeptHeadDashboard() {
    const [flagFilter, setFlagFilter] = useState('ALL')
    const [query, setQuery] = useState('')
    const [typeFilter, setTypeFilter] = useState('ALL')

    const { applications, loading, error } = useStageQueue({
        waiting: flagFilter === 'WAITING',
    })

    const value = query.trim().toLowerCase()
    const filtering = Boolean(value) || typeFilter !== 'ALL'

    const matches = applications
        .filter(
            (r) =>
                (flagFilter === 'ALL' || flagFilter === 'WAITING' || r.flag === flagFilter) &&
                (typeFilter === 'ALL' || r.documentType === typeFilter) &&
                (!value ||
                    `${r.applicationNo} ${r.studentName} ${r.registrationNo}`
                        .toLowerCase()
                        .includes(value)),
        )
        .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))

    // With no search or type filter, show the 5 newest; otherwise show every match.
    const latestRequests = filtering ? matches : matches.slice(0, 5)

    return (
        <StaffLayout
            eyebrow={getCurrentStaffUser()?.office || 'Department Head'}
            title="Department Head Dashboard"
        >
            <div className="mt-8">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-black uppercase tracking-wider text-primary">
                            Latest Applications
                        </p>
                        <h2 className="text-base font-black text-ink">
                            Recent Transcript, Certificate & Grade Sheet submissions
                        </h2>
                    </div>
                </div>

                <div className="mb-4 rounded-2xl border border-[#E2EAF5] bg-white p-4 sm:p-5">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="relative w-full md:max-w-[420px]">
                            <Search
                                size={17}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B99AA]"
                            />
                            <input
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Search by application no, student name or registration no"
                                className="h-11 w-full rounded-xl border border-[#DDE6F3] bg-white pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                            />
                        </div>

                        <div className="flex gap-3">
                            <select
                                value={typeFilter}
                                onChange={(event) => setTypeFilter(event.target.value)}
                                className="h-11 rounded-xl border border-[#DDE6F3] bg-white px-3.5 text-sm font-bold text-ink outline-none focus:border-primary"
                            >
                                <option value="ALL">All Document Types</option>
                                {TYPE_OPTIONS.map((type) => (
                                    <option key={type} value={type}>
                                        {label(type)}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={flagFilter}
                                onChange={(event) => setFlagFilter(event.target.value)}
                                className="h-11 rounded-xl border border-[#DDE6F3] bg-white px-3.5 text-sm font-bold text-ink outline-none focus:border-primary"
                            >
                                <option value="ALL">All</option>
                                <option value="RETURNED">Returned</option>
                                <option value="RESUBMITTED">Resubmitted</option>
                                <option value="RE_REVIEW">Re-review</option>
                                <option value="WAITING">Awaiting student</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#E2EAF5] bg-white shadow-xs">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-[#E2EAF5] bg-[#F8FAFC] text-[11px] font-black uppercase tracking-wider text-muted">
                            <tr>
                                <th className="px-4 py-3.5">Request ID</th>
                                <th className="px-4 py-3.5">Student</th>
                                <th className="px-4 py-3.5">Reg ID</th>
                                <th className="px-4 py-3.5">Delivery</th>
                                <th className="px-4 py-3.5">Document</th>
                                <th className="px-4 py-3.5">Submitted At</th>
                                <th className="px-4 py-3.5">Status</th>
                                <th className="px-4 py-3.5 text-center">Action</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-[#F0F4F9]">
                            {loading || error || latestRequests.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="py-8 text-center text-sm text-muted">
                                        {loading
                                            ? 'Loading…'
                                            : error || 'No pending applications found.'}
                                    </td>
                                </tr>
                            ) : (
                                latestRequests.map((req) => (
                                    <tr
                                        key={req.id}
                                        className="transition-colors hover:bg-[#F8FAFC]"
                                    >
                                        <td className="px-4 py-3.5 font-black text-ink">
                                            {req.applicationNo}
                                            <QueueFlagBadge flag={req.flag} />
                                        </td>

                                        <td className="px-4 py-3.5 font-bold text-ink">
                                            {req.studentName}
                                        </td>

                                        <td className="px-4 py-3.5 font-medium text-muted">
                                            {req.registrationNo}
                                        </td>

                                        <td className="px-4 py-3.5 font-medium text-muted">
                                            {tierLabel(req.serviceTier)}
                                        </td>

                                        <td className="px-4 py-3.5 font-bold text-ink">
                                            {label(req.documentType)}
                                        </td>

                                        <td className="px-4 py-3.5 text-muted">
                                            {formatDateTime(req.submittedAt)}
                                        </td>

                                        <td className="px-4 py-3.5">
                                            <span className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-bold text-[#D97706]">
                                                • {req.flag === 'AWAITING_STUDENT' ? 'Edit Requested' : 'Pending'}
                                            </span>
                                        </td>

                                        <td className="px-4 py-3.5 text-center">
                                            <Link
                                                to={`/staff/dept-head/requests/${req.id}`}
                                                className="inline-flex items-center rounded-lg border border-[#C8D9F5] bg-[#F3F7FE] px-3 py-1.5 text-xs font-extrabold text-[#2D68C4] hover:bg-[#E4EEFE]"
                                            >
                                                Review
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </StaffLayout>
    )
}