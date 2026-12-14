import { FolderCheck, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import { getAcceptedApplications } from '../../../services/applicationVerificationStore.js'

const DOCUMENT_TYPES = ['Clearance', 'Transcript', 'Certificate', 'Grade Sheet']

export default function AcceptedApplications() {
    const [requests, setRequests] = useState([])
    const [search, setSearch] = useState('')
    const [typeFilter, setTypeFilter] = useState('All')

    useEffect(() => {
        const combined = DOCUMENT_TYPES.flatMap((type) => getAcceptedApplications(type))
        setRequests(combined)
    }, [])

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase()
        return requests.filter((request) => {
            const matchesSearch =
                !query ||
                request.id.toLowerCase().includes(query) ||
                request.studentName.toLowerCase().includes(query) ||
                request.studentId.toLowerCase().includes(query)
            const matchesType = typeFilter === 'All' || request.documentType === typeFilter
            return matchesSearch && matchesType
        })
    }, [requests, search, typeFilter])

    return (
        <StaffLayout
            eyebrow="Application Verification Desk"
            title="Accepted Applications"
            description="Applications that have passed verification and moved forward for processing."
        >
            <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-4 sm:p-5">
                <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
                    <div className="relative w-full md:max-w-[420px]">
                        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B99AA]" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search by request ID, student name or ID"
                            className="h-11 w-full rounded-xl border border-[#DDE6F3] bg-white pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />
                    </div>

                    <select
                        value={typeFilter}
                        onChange={(event) => setTypeFilter(event.target.value)}
                        className="h-11 w-full md:w-auto rounded-xl border border-[#DDE6F3] bg-white px-4 text-sm font-bold text-black outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                    >
                        <option value="All">All Document Types</option>
                        {DOCUMENT_TYPES.map((type) => (
                            <option key={type} value={type}>{type}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="mt-5 rounded-2xl border border-[#E2EAF5] bg-white overflow-hidden shadow-sm">
                {filtered.length ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[820px]">
                            <thead>
                                <tr className="border-b border-[#E2EAF5] bg-[#F8FAFD]">
                                    <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Request ID</th>
                                    <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Student</th>
                                    <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Document</th>
                                    <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Verified On</th>
                                    <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((request) => (
                                    <tr key={request.id} className="border-b border-[#EDF1F6] last:border-b-0 hover:bg-[#FBFCFE]">
                                        <td className="px-4 py-3 text-sm font-extrabold text-primary whitespace-nowrap">{request.id}</td>
                                        <td className="px-4 py-3">
                                            <p className="text-sm font-bold text-ink">{request.studentName}</p>
                                            <p className="mt-0.5 text-xs text-muted">{request.studentId}</p>
                                        </td>
                                        <td className="px-4 py-3 text-sm font-bold text-ink whitespace-nowrap">{request.documentType}</td>
                                        <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                                            {request.intakeActionAt
                                                ? new Date(request.intakeActionAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                                                : '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Link to={`/staff/application-verification/${request.id}`} className="text-xs font-extrabold text-primary hover:text-primary-dark">
                                                View Details
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="p-10 text-center">
                        <FolderCheck size={28} className="mx-auto text-[#B6C2D0]" />
                        <p className="mt-3 text-sm font-bold text-ink">No accepted applications found.</p>
                        <p className="mt-1 text-xs text-muted">Try changing the search or document type filter.</p>
                    </div>
                )}
            </div>
        </StaffLayout>
    )
}