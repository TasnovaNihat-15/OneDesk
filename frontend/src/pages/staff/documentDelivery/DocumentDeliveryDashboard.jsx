import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import useStageQueue from '../../../hooks/useStageQueue.js'
import { formatDate, label, tierLabel } from '../../../utils/applicationLabels.js'

const selectClass =
    'h-11 rounded-xl border border-[#DDE6F3] bg-white px-3.5 text-sm font-bold text-ink outline-none focus:border-primary'

// documentType (API enum) presets the type filter for the sidebar's per-type links.
export default function DocumentDeliveryDashboard({ documentType: preset = '' }) {
    const [type, setType] = useState(preset)
    const [query, setQuery] = useState('')

    useEffect(() => setType(preset), [preset])

    const { applications, loading, error } = useStageQueue({
        stage: 'COUNTER_DELIVERY',
        documentType: type || undefined,
    })

    const rows = useMemo(() => {
        const q = query.trim().toLowerCase()
        if (!q) return applications

        return applications.filter((a) => (
            a.applicationNo.toLowerCase().includes(q)
            || a.studentName.toLowerCase().includes(q)
            || a.registrationNo.toLowerCase().includes(q)
        ))
    }, [applications, query])

    return (
        <StaffLayout title="Document Delivery & Collection">
            <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-4 sm:p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="relative w-full md:max-w-[420px]">
                        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B99AA]" />
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search by application no, student name or ID"
                            className="h-11 w-full rounded-xl border border-[#DDE6F3] bg-white pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />
                    </div>

                    <select value={type} onChange={(e) => setType(e.target.value)} className={selectClass}>
                        <option value="">All document types</option>
                        <option value="TRANSCRIPT">Transcript</option>
                        <option value="CERTIFICATE">Certificate</option>
                        <option value="GRADE_SHEET">Grade Sheet</option>
                    </select>
                </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2EAF5] bg-white shadow-sm">
                {loading ? (
                    <p className="p-10 text-center text-sm text-muted">Loading…</p>
                ) : error ? (
                    <p className="p-10 text-center text-sm font-bold text-[#B13A3A]">{error}</p>
                ) : rows.length === 0 ? (
                    <p className="p-10 text-center text-sm font-bold text-ink">No documents are waiting for collection.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[820px] border-collapse">
                            <thead>
                                <tr className="border-b border-[#E2EAF5] bg-[#F8FAFD]">
                                    {['Application', 'Student', 'Document', 'Delivery', 'Ready since', 'Action'].map((h) => (
                                        <th key={h} className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-wider text-muted">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {rows.map((a) => (
                                    <tr key={a.id} className="border-b border-[#EDF1F6] last:border-b-0 hover:bg-[#FBFCFE]">
                                        <td className="whitespace-nowrap px-4 py-3 text-sm font-extrabold text-primary">
                                            {a.applicationNo}
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="text-sm font-bold text-ink">{a.studentName}</p>
                                            <p className="mt-0.5 text-xs text-muted">{a.registrationNo} · {a.departmentCode}</p>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-sm font-bold text-ink">
                                            {label(a.documentType)}
                                            {a.certificateType && (
                                                <span className="block text-xs font-bold text-muted">{label(a.certificateType)}</span>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-sm text-muted">{tierLabel(a.serviceTier)}</td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                                            {formatDate(a.signedAt ?? a.updatedAt)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    to={`/staff/document-delivery/${a.id}`}
                                                    className="inline-flex rounded-lg border border-[#D7E2F1] bg-white px-3 py-1.5 text-xs font-extrabold text-[#536A84] hover:border-[#2D68C4] hover:text-[#2D68C4]"
                                                >
                                                    Open
                                                </Link>

                                                {!a.signedAt && (
                                                    <span className="inline-flex whitespace-nowrap rounded-full border border-[#F0D9A8] bg-[#FFF8EA] px-2.5 py-1 text-[11px] font-extrabold text-[#8A6416]">
                                                        Not signed
                                                    </span>
                                                )}
                                            </div>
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
