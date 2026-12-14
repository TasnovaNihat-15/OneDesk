import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import DocumentDeliveryRequestTable from "../../../components/staff/documentDelivery/DocumentDeliveryRequestTable.jsx";
import {
    getDocumentDeliveryRequests,
    performDocumentDeliveryAction,
} from '../../../services/documentDeliveryStore.js'

const pageConfig = {
    Transcript: { title: 'Transcript Requests', description: 'Transcripts authorized and ready for student collection.' },
    Certificate: { title: 'Certificate Requests', description: 'Certificates authorized and ready for student collection.' },
    'Grade Sheet': { title: 'Grade Sheet Requests', description: 'Grade sheets authorized and ready for student collection.' },
}

export default function DocumentDeliveryRequestList({ documentType }) {
    const config = pageConfig[documentType]
    const [requests, setRequests] = useState([])
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('All')

    function refresh() {
        setRequests(getDocumentDeliveryRequests().filter((request) => request.document === documentType))
    }

    useEffect(() => {
        refresh()
    }, [documentType])

    function handleAction(requestId, action, note) {
        performDocumentDeliveryAction(requestId, action, note)
        refresh()
    }

    const filteredRequests = useMemo(() => {
        const query = search.trim().toLowerCase()
        return requests.filter((request) => {
            const matchesSearch =
                !query ||
                request.id.toLowerCase().includes(query) ||
                request.studentName.toLowerCase().includes(query) ||
                request.studentId.toLowerCase().includes(query)
            const matchesStatus = statusFilter === 'All' || request.deliveryStatus === statusFilter
            return matchesSearch && matchesStatus
        })
    }, [requests, search, statusFilter])

    return (
        <StaffLayout eyebrow="Delivery & Collection Office" title={config.title} description={config.description}>
            <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-4 sm:p-5">
                <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
                    <div className="relative w-full md:max-w-[420px]">
                        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B99AA]" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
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
                        <option value="Ready for Collection">Ready for Collection</option>
                        <option value="Collected">Collected</option>
                    </select>
                </div>
            </div>

            <div className="mt-5">
                <DocumentDeliveryRequestTable requests={filteredRequests} onAction={handleAction} />
            </div>
        </StaffLayout>
    )
}