import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import useStageQueue from '../../../hooks/useStageQueue.js'
import { formatDateTime, label, tierLabel, toMoney, toTypeEnum } from '../../../utils/applicationLabels.js'
import QueueFlagBadge from '../../../components/staff/QueueFlagBadge.jsx'

const TABS = [
    { stage: 'SCRUTINY_FRONT', label: 'Front Queue', empty: 'No applications waiting in the Front Queue.' },
    { stage: 'CENTRAL_AUDIT', label: 'Central Audit', empty: 'No applications waiting for Central Audit.' },
]

const TYPE_OPTIONS = ['TRANSCRIPT', 'CERTIFICATE', 'GRADE_SHEET']

const METHOD = {
    ONLINE_GATEWAY: 'Online Gateway',
    MFS: 'MFS',
    SONALI_CHALLAN: 'Sonali Challan',
}

function scopeText(request) {
    if (request.semesters.length) return request.semesters.join(', ')
    return `${request.copies} ${request.copies === 1 ? 'copy' : 'copies'}`
}

// documentType (display name, optional) limits the page to one document type.
export default function ScrutinyQueuePage({ title, documentType }) {
    const [stage, setStage] = useState('SCRUTINY_FRONT')
    const [query, setQuery] = useState('')
    const [typeFilter, setTypeFilter] = useState('ALL')
    const [flagFilter, setFlagFilter] = useState('ALL')

    const { queues, loading, error } = useStageQueue({
        documentType: documentType ? toTypeEnum(documentType) : undefined,
        waiting: flagFilter === 'WAITING',
    })

    const applicationsOf = (s) => queues.find((q) => q.stage === s)?.applications ?? []
    const activeTab = TABS.find((t) => t.stage === stage)

    const rows = useMemo(() => {
        const value = query.trim().toLowerCase()

        return (queues.find((q) => q.stage === stage)?.applications ?? []).filter(
            (r) =>
                (typeFilter === 'ALL' || r.documentType === typeFilter) &&
                (flagFilter === 'ALL' || flagFilter === 'WAITING' || r.flag === flagFilter) &&
                (!value || `${r.applicationNo} ${r.studentName} ${r.registrationNo}`.toLowerCase().includes(value)),
        )
    }, [queues, stage, query, typeFilter, flagFilter])

    return (
        <StaffLayout
            eyebrow="Application Verification Desk"
            title={title}
        >
            <div className="mt-8 flex flex-wrap gap-2">
                {TABS.map((tab) => (
                    <button
                        key={tab.stage}
                        type="button"
                        onClick={() => setStage(tab.stage)}
                        className={`rounded-xl px-4 py-2.5 text-sm font-extrabold transition-colors ${stage === tab.stage
                            ? 'bg-primary text-white'
                            : 'border border-[#DDE6F3] bg-white text-muted hover:bg-[#F7F9FC]'
                            }`}
                    >
                        {tab.label} ({applicationsOf(tab.stage).length})
                    </button>
                ))}
            </div>

            <div className="mt-4 rounded-2xl border border-[#E2EAF5] bg-white p-4 sm:p-5">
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
                        {!documentType && (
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
                        )}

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

            <div className="mt-5">
                {loading || error || rows.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#C8D9F5] bg-white/50 py-16 text-center">
                        <p className="text-sm font-bold text-ink">
                            {loading ? 'Loading…' : error || activeTab.empty}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-2xl border border-[#E2EAF5] bg-white">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-[#F7F9FC] text-xs font-black uppercase tracking-wide text-muted">
                                <tr>
                                    <th className="px-4 py-3">Application No</th>
                                    <th className="px-4 py-3">Student</th>
                                    <th className="px-4 py-3">Reg No</th>
                                    <th className="px-4 py-3">Type</th>
                                    <th className="px-4 py-3">Requested</th>
                                    <th className="px-4 py-3">Payment</th>
                                    <th className="px-4 py-3">Submitted At</th>
                                    <th className="px-4 py-3 text-right">Action</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#E2EAF5]">
                                {rows.map((r) => (
                                    <tr
                                        key={r.id}
                                        className="transition-colors hover:bg-[#F9FBFC]"
                                    >
                                        <td className="px-4 py-4 font-bold text-ink">
                                            {r.applicationNo}
                                            <QueueFlagBadge flag={r.flag} />

                                            {r.serviceTier === 'URGENT' && (
                                                <span className="ml-2 rounded-full bg-[#FFF0F0] px-2 py-0.5 text-[10px] font-extrabold text-[#B23D3D]">
                                                    {tierLabel(r.serviceTier)}
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-4 py-4 font-medium text-ink">
                                            {r.studentName}
                                        </td>

                                        <td className="px-4 py-4 text-muted">
                                            {r.registrationNo}
                                        </td>

                                        <td className="px-4 py-4 text-muted">
                                            {label(r.documentType)}
                                        </td>

                                        <td className="px-4 py-4 text-muted">
                                            {scopeText(r)}
                                        </td>

                                        <td className="px-4 py-4">
                                            <p className="font-medium text-ink">
                                                {toMoney(r.amount)} · {METHOD[r.paymentMethod] ?? '—'}
                                            </p>
                                            <p
                                                className={`text-xs font-bold ${r.paymentStatus === 'VERIFIED'
                                                    ? 'text-[#257A45]'
                                                    : 'text-[#A46516]'
                                                    }`}
                                            >
                                                {label(r.paymentStatus)}
                                            </p>
                                        </td>

                                        <td className="px-4 py-4 text-muted">
                                            {formatDateTime(r.submittedAt)}
                                        </td>

                                        <td className="px-4 py-4 text-right">
                                            <Link
                                                to={`/staff/application-verification/${r.id}`}
                                                className="rounded-lg border border-[#BFD1EF] bg-[#F3F7FE] px-3 py-1.5 text-xs font-extrabold text-[#2D68C4] hover:bg-[#EAF2FD]"
                                            >
                                                Review
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </StaffLayout>
    )
}