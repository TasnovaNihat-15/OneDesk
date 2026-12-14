import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import client from '../../../services/api/client.js'
import { formatDateTime, label } from '../../../utils/applicationLabels.js'
import { idMethodLabel, receiverTypeLabel } from '../../../utils/collection.js'

const selectClass =
    'h-11 rounded-xl border border-[#DDE6F3] bg-white px-3.5 text-sm font-bold text-ink outline-none focus:border-primary'

export default function CollectedDocuments() {
    const [query, setQuery] = useState('')
    const [search, setSearch] = useState('')
    const [type, setType] = useState('')
    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Wait for the officer to stop typing before asking the server.
    useEffect(() => {
        const t = setTimeout(() => setSearch(query.trim()), 300)
        return () => clearTimeout(t)
    }, [query])

    useEffect(() => {
        let cancelled = false
        setLoading(true)
        setError('')

        client
            .get('/applications/collected', { params: { q: search || undefined, documentType: type || undefined } })
            .then(({ data }) => { if (!cancelled) setRows(data.collected) })
            .catch((err) => { if (!cancelled) setError(err.response?.data?.message ?? 'Could not load collected documents.') })
            .finally(() => { if (!cancelled) setLoading(false) })

        return () => { cancelled = true }
    }, [search, type])

    return (
        <StaffLayout title="Collected Documents">
            <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-4 sm:p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="relative w-full md:max-w-[420px]">
                        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B99AA]" />
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search by application no, student or receiver"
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
                    <p className="p-10 text-center text-sm font-bold text-ink">No collected documents found.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[960px] border-collapse">
                            <thead>
                                <tr className="border-b border-[#E2EAF5] bg-[#F8FAFD]">
                                    {['Application', 'Student', 'Document', 'Collected', 'Received by', 'Surrendered', 'Handed over by', ''].map((h) => (
                                        <th key={h} className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-wider text-muted">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {rows.map((r) => (
                                    <tr key={r.id} className="border-b border-[#EDF1F6] last:border-b-0 hover:bg-[#FBFCFE]">
                                        <td className="whitespace-nowrap px-4 py-3 text-sm font-extrabold text-primary">{r.applicationNo}</td>
                                        <td className="px-4 py-3">
                                            <p className="text-sm font-bold text-ink">{r.studentName}</p>
                                            <p className="mt-0.5 text-xs text-muted">{r.registrationNo} · {r.departmentCode}</p>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-sm font-bold text-ink">
                                            {label(r.documentType)}
                                            {r.certificateType && <span className="block text-xs font-bold text-muted">{label(r.certificateType)}</span>}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{formatDateTime(r.collectedAt)}</td>
                                        <td className="px-4 py-3">
                                            <p className="text-sm font-bold text-ink">
                                                {r.collectedByName || '—'}
                                                {r.collectedByType === 'NOMINEE' && (
                                                    <span className="ml-2 rounded-full border border-[#C8D9F5] bg-[#EEF4FF] px-2 py-0.5 text-[10px] font-extrabold text-[#2D68C4]">
                                                        {receiverTypeLabel(r.collectedByType)}
                                                    </span>
                                                )}
                                            </p>
                                            {r.collectedIdMethod && <p className="mt-0.5 text-xs text-muted">{idMethodLabel(r.collectedIdMethod)}</p>}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-ink">{r.surrenderedDocument || '—'}</td>
                                        <td className="px-4 py-3 text-sm text-muted">{r.deliveredByName || '—'}</td>
                                        <td className="px-4 py-3">
                                            <Link
                                                to={`/staff/document-delivery/${r.id}`}
                                                className="inline-flex rounded-lg border border-[#D7E2F1] bg-white px-3 py-1.5 text-xs font-extrabold text-[#536A84] hover:border-[#2D68C4] hover:text-[#2D68C4]"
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
