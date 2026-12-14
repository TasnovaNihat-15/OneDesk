import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import DocumentVerificationRequestTable from '../../../components/staff/documentVerification/DocumentVerificationRequestTable.jsx'
import { getDocumentVerificationRequests, updateDocumentVerificationRequest } from '../../../services/documentVerificationStore.js'

const pageConfig = {
    Transcript: {
        title: 'Transcript Requests',
        description: 'Verify generated transcripts against official records.',
    },
    Certificate: {
        title: 'Certificate Requests',
        description: 'Verify generated certificates against official records.',
    },
    'Grade Sheet': {
        title: 'Grade Sheet Requests',
        description: 'Verify generated grade sheets against official records.',
    },
}

export default function DocumentVerificationRequestList({ documentType }) {
    const [requests, setRequests] = useState([])
    const [query, setQuery] = useState('')
    const [statusFilter, setStatusFilter] = useState('All')
    const config = pageConfig[documentType]

    function refresh() {
        setRequests(getDocumentVerificationRequests().filter((request) => request.document === documentType))
    }

    useEffect(() => {
        refresh()
    }, [documentType])

    function handleAction(requestId, action, note) {
        updateDocumentVerificationRequest(requestId, action, note)
        refresh()
    }

    const filteredRequests = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase()
        return requests.filter((request) => {
            const matchesSearch =
                !normalizedQuery ||
                request.id.toLowerCase().includes(normalizedQuery) ||
                request.studentName.toLowerCase().includes(normalizedQuery) ||
                request.studentId.toLowerCase().includes(normalizedQuery)
            const matchesStatus = statusFilter === 'All' || request.verifyStatus === statusFilter
            return matchesSearch && matchesStatus
        })
    }, [requests, query, statusFilter])

    return (
        <StaffLayout
            eyebrow="Document Verification Office"
            title={config.title}
            description={config.description}
        >
            <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-4 sm:p-5">
                <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
                    <div className="relative w-full md:max-w-[420px]">
                        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B99AA]" />
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search by request ID, student name or ID"
                            className="w-full h-11 rounded-xl border border-[#DDE6F3] bg-white pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                        className="h-11 rounded-xl border border-[#DDE6F3] bg-white px-3.5 text-sm font-bold text-ink outline-none focus:border-primary"
                    >
                        <option value="All">All</option>
                        <option value="Pending">Pending</option>
                        <option value="Completed">Approved</option>
                        <option value="Edit Requested">Correction Requested</option>
                        <option value="Sent Back">Sent Back</option>
                        <option value="Rejected">Rejected</option>
                    </select>
                </div>
            </div>

            <div className="mt-5">
                <DocumentVerificationRequestTable requests={filteredRequests} onAction={handleAction} />
            </div>
        </StaffLayout>
    )
}