import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import StaffLayout from '../../layouts/StaffLayout.jsx'
import useStageQueue from '../../hooks/useStageQueue.js'
import useStaffHistory from '../../hooks/useStaffHistory.js'
import { formatDateTime, label, tierLabel } from '../../utils/applicationLabels.js'

const TYPE_OPTIONS = ['TRANSCRIPT', 'CERTIFICATE', 'GRADE_SHEET']

const inputClass =
    'h-11 rounded-xl border border-[#DDE6F3] bg-white px-3.5 text-sm font-bold text-ink outline-none focus:border-primary'

function matches(row, value) {
    return !value || `${row.applicationNo} ${row.studentName} ${row.registrationNo}`.toLowerCase().includes(value)
}

// detailBase: the role's request-details route, e.g. '/staff/dept-head/requests'.
export default function StaffHistory({ eyebrow, title, detailBase }) {
    const [tab, setTab] = useState('processed')
    const [query, setQuery] = useState('')
    const [typeFilter, setTypeFilter] = useState('ALL')
    const [from, setFrom] = useState('')
    const [to, setTo] = useState('')

    const documentType = typeFilter === 'ALL' ? undefined : typeFilter

    const processed = useStaffHistory({ documentType, from, to })
    const waiting = useStageQueue({ documentType, waiting: true })

    const active = tab === 'processed' ? processed : waiting

    const rows = useMemo(() => {
        const value = query.trim().toLowerCase()
        const source = tab === 'processed' ? processed.history : waiting.applications

        return source.filter((r) => matches(r, value))
    }, [tab, query, processed.history, waiting.applications])

    const tabs = [
        { key: 'processed', label: 'Processed', count: processed.history.length },
        { key: 'waiting', label: 'Waiting on student', count: waiting.applications.length },
    ]

    return (
        <StaffLayout eyebrow={eyebrow} title={title}>
            <div className="mt-8 flex flex-wrap gap-2">
                {tabs.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => setTab(t.key)}
                        className={`rounded-xl px-4 py-2.5 text-sm font-extrabold transition-colors ${tab === t.key
                            ? 'bg-primary text-white'
                            : 'border border-[#DDE6F3] bg-white text-muted hover:bg-[#F7F9FC]'
                            }`}
                    >
                        {t.label} ({t.count})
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

                    <div className="flex flex-wrap gap-3">
                        <select
                            value={typeFilter}
                            onChange={(event) => setTypeFilter(event.target.value)}
                            className={inputClass}
                        >
                            <option value="ALL">All Document Types</option>
                            {TYPE_OPTIONS.map((type) => (
                                <option key={type} value={type}>
                                    {label(type)}
                                </option>
                            ))}
                        </select>

                        {tab === 'processed' && (
                            <>
                                <input
                                    type="date"
                                    value={from}
                                    onChange={(event) => setFrom(event.target.value)}
                                    aria-label="From date"
                                    className={inputClass}
                                />
                                <input
                                    type="date"
                                    value={to}
                                    onChange={(event) => setTo(event.target.value)}
                                    aria-label="To date"
                                    className={inputClass}
                                />
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div className="mt-5">
                {active.loading || active.error || rows.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#C8D9F5] bg-white/50 py-16 text-center">
                        <p className="text-sm font-bold text-ink">
                            {active.loading
                                ? 'Loading...'
                                : active.error
                                || (tab === 'processed'
                                    ? 'You have not processed any applications yet.'
                                    : 'No applications are waiting on a student.')}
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
                                    {tab === 'processed' ? (
                                        <>
                                            <th className="px-4 py-3">My Action</th>
                                            <th className="px-4 py-3">Now</th>
                                            <th className="px-4 py-3">Acted At</th>
                                        </>
                                    ) : (
                                        <th className="px-4 py-3">Last Updated</th>
                                    )}
                                    <th className="px-4 py-3 text-right">View</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#E2EAF5]">
                                {rows.map((r) => (
                                    <tr key={r.id} className="transition-colors hover:bg-[#F9FBFC]">
                                        <td className="px-4 py-4 font-bold text-ink">
                                            {r.applicationNo}
                                            {r.serviceTier === 'URGENT' && (
                                                <span className="ml-2 rounded-full bg-[#FFF0F0] px-2 py-0.5 text-[10px] font-extrabold text-[#B23D3D]">
                                                    {tierLabel(r.serviceTier)}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-4 font-medium text-ink">{r.studentName}</td>
                                        <td className="px-4 py-4 text-muted">{r.registrationNo}</td>
                                        <td className="px-4 py-4 text-muted">{label(r.documentType)}</td>

                                        {tab === 'processed' ? (
                                            <>
                                                <td className="px-4 py-4 font-medium text-ink">
                                                    {label(r.myAction)}
                                                </td>
                                                <td className="px-4 py-4 text-muted">
                                                    {label(r.status)}
                                                </td>
                                                <td className="px-4 py-4 text-muted">
                                                    {formatDateTime(r.actedAt)}
                                                </td>
                                            </>
                                        ) : (
                                            <td className="px-4 py-4 text-muted">
                                                {formatDateTime(r.updatedAt)}
                                            </td>
                                        )}

                                        <td className="px-4 py-4 text-right">
                                            <Link
                                                to={`${detailBase}/${r.id}`}
                                                className="rounded-lg border border-[#BFD1EF] bg-[#F3F7FE] px-3 py-1.5 text-xs font-extrabold text-[#2D68C4] hover:bg-[#EAF2FD]"
                                            >
                                                View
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