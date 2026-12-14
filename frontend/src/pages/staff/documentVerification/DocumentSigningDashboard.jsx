import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import useStageQueue from '../../../hooks/useStageQueue.js' // copy the real path from DocumentVerificationDashboard.jsx
import { formatDate, label, tierLabel } from '../../../utils/applicationLabels.js'

const FLAGS = {
    RETURNED: { text: 'Returned', cls: 'border-[#DDE3EA] bg-[#F4F6F9] text-[#596575]' },
    RESUBMITTED: { text: 'Resubmitted', cls: 'border-[#C8D9F5] bg-[#EEF4FF] text-[#2D68C4]' },
    RE_REVIEW: { text: 'Re-review', cls: 'border-[#F0D9A8] bg-[#FFF8EA] text-[#8A6416]' },
}

const selectClass =
    'h-11 rounded-xl border border-[#DDE6F3] bg-white px-3.5 text-sm font-bold text-ink outline-none focus:border-primary'

// documentType (API enum) presets the type filter for the sidebar's per-type links.
export default function DocumentSigningDashboard({ documentType: preset = '' }) {
    const [type, setType] = useState(preset)
    const [flag, setFlag] = useState('')
    const [query, setQuery] = useState('')

    useEffect(() => setType(preset), [preset])

    const { applications, loading, error } = useStageQueue({
        stage: 'SIGNING',
        documentType: type || undefined,
    })

    const rows = useMemo(() => {
        const q = query.trim().toLowerCase()

        return applications.filter((a) => {
            if (flag && a.flag !== flag) return false
            if (!q) return true

            return (
                a.applicationNo.toLowerCase().includes(q)
                || a.studentName.toLowerCase().includes(q)
                || a.registrationNo.toLowerCase().includes(q)
            )
        })
    }, [applications, flag, query])

    return (
        <StaffLayout title="Document Signing">
            <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-4 sm:p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="relative w-full md:max-w-[380px]">
                        <Search
                            size={17}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B99AA]"
                        />
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search by application no, student name or ID"
                            className="h-11 w-full rounded-xl border border-[#DDE6F3] bg-white pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <select value={type} onChange={(e) => setType(e.target.value)} className={selectClass}>
                            <option value="">All document types</option>
                            <option value="TRANSCRIPT">Transcript</option>
                            <option value="CERTIFICATE">Certificate</option>
                            <option value="GRADE_SHEET">Grade Sheet</option>
                        </select>

                        <select value={flag} onChange={(e) => setFlag(e.target.value)} className={selectClass}>
                            <option value="">All</option>
                            {Object.entries(FLAGS).map(([key, f]) => (
                                <option key={key} value={key}>{f.text}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2EAF5] bg-white shadow-sm">
                {loading ? (
                    <p className="p-10 text-center text-sm text-muted">Loading…</p>
                ) : error ? (
                    <p className="p-10 text-center text-sm font-bold text-[#B13A3A]">{error}</p>
                ) : rows.length === 0 ? (
                    <p className="p-10 text-center text-sm font-bold text-ink">No applications found.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[820px] border-collapse">
                            <thead>
                                <tr className="border-b border-[#E2EAF5] bg-[#F8FAFD]">
                                    {['Application', 'Student', 'Document', 'Delivery', 'Submitted', 'Action'].map((h) => (
                                        <th
                                            key={h}
                                            className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-wider text-muted"
                                        >
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {rows.map((a) => {
                                    const f = FLAGS[a.flag]

                                    return (
                                        <tr
                                            key={a.id}
                                            className="border-b border-[#EDF1F6] last:border-b-0 hover:bg-[#FBFCFE]"
                                        >
                                            <td className="whitespace-nowrap px-4 py-3 text-sm font-extrabold text-primary">
                                                {a.applicationNo}
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="text-sm font-bold text-ink">{a.studentName}</p>
                                                <p className="mt-0.5 text-xs text-muted">
                                                    {a.registrationNo} · {a.departmentCode}
                                                </p>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-sm font-bold text-ink">
                                                {label(a.documentType)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-sm text-muted">
                                                {tierLabel(a.serviceTier)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                                                {formatDate(a.submittedAt)}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <Link
                                                        to={`/staff/document-signing/${a.id}`}
                                                        className="inline-flex rounded-lg border border-[#D7E2F1] bg-white px-3 py-1.5 text-xs font-extrabold text-[#536A84] hover:border-[#2D68C4] hover:text-[#2D68C4]"
                                                    >
                                                        Open
                                                    </Link>

                                                    {f && (
                                                        <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${f.cls}`}>
                                                            {f.text}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </StaffLayout>
    )
}