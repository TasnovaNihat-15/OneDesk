import { Eye, FileOutput, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import DocumentGenerationActionPanel from '../../../components/staff/documentGenerator/DocumentGenerationActionPanel.jsx'
import DocumentGenerationStatusBadge from '../../../components/staff/documentGenerator/DocumentGenerationStatusBadge.jsx'
import {
    getDocumentGenerationRequests,
    updateDocumentGenerationRequest,
} from '../../../services/documentGenerationStore.js'

const pageConfig = {
    Transcript: {
        title: 'Transcript Requests',
        description: 'Review and generate transcripts approved by the Controller Office.',
    },
    Certificate: {
        title: 'Certificate Requests',
        description: 'Review and generate certificates approved by the Controller Office.',
    },
    'Grade Sheet': {
        title: 'Grade Sheet Requests',
        description: 'Review and generate grade sheets approved by the Controller Office.',
    },
}

export default function DocumentGenerationRequestList({ documentType }) {
    const navigate = useNavigate()
    const config = pageConfig[documentType]

    const [requests, setRequests] = useState([])
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('All')

    function refresh() {
        setRequests(
            getDocumentGenerationRequests().filter(
                (request) => request.document === documentType
            )
        )
    }

    useEffect(() => {
        refresh()
    }, [documentType])

    function handleAction(requestId, action, note) {
        updateDocumentGenerationRequest(requestId, action, note)
        refresh()
    }

    function viewDetails(requestId) {
        navigate(`/staff/document-generation/${requestId}`)
    }

    function generatePdf(requestId) {
        navigate(`/staff/document-generation/${requestId}/preview`)
    }

    const filteredRequests = useMemo(() => {
        const query = search.trim().toLowerCase()

        return requests.filter((request) => {
            const matchesSearch =
                !query ||
                request.id.toLowerCase().includes(query) ||
                request.studentName.toLowerCase().includes(query) ||
                request.studentId.toLowerCase().includes(query)

            const matchesStatus =
                statusFilter === 'All' || request.genStatus === statusFilter

            return matchesSearch && matchesStatus
        })
    }, [requests, search, statusFilter])

    return (
        <StaffLayout
            title="Document Generation"
            eyebrow="DOCUMENT GENERATION OFFICE"
            description={config.description}
        >
            <div className="w-full mt-8">

                <div>
                    <p className="text-[11px] font-black uppercase tracking-[0.14em] text-primary">
                        DOCUMENT GENERATION
                    </p>
                    <h2 className="mt-2 text-[22px] font-black tracking-[-0.025em] text-[#132238]">
                        {config.title}
                    </h2>
                    <p className="mt-1 text-[12px] text-[#71849A]">
                        {config.description}
                    </p>
                </div>

                {/* Filters */}
                <div className="mt-5 rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-[0_3px_14px_rgba(31,71,127,0.04)]">
                    <div className="flex flex-col lg:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search
                                size={16}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#91A0B1]"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search by request ID, student name, or student ID"
                                className="w-full h-10 rounded-xl border border-[#DCE5F0] bg-[#FBFCFE] pl-9 pr-3 text-[12px] font-semibold text-[#17283D] outline-none focus:border-[#2D68C4]"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(event) => setStatusFilter(event.target.value)}
                            className="h-10 rounded-xl border border-[#DCE5F0] bg-[#FBFCFE] px-3 text-[12px] font-bold text-[#536A84] outline-none focus:border-[#2D68C4]"
                        >
                            <option value="All">All</option>
                            <option value="Pending">Pending</option>
                            <option value="Completed">Accepted</option>
                            <option value="Rejected">Rejected</option>
                            <option value="Sent Back">Sent Back</option>
                            <option value="Edit Requested">Edit Requested</option>
                        </select>
                    </div>
                </div>

                {/* Table */}
                <div className="mt-5 rounded-2xl border border-[#DCE5F0] bg-white overflow-hidden shadow-[0_3px_14px_rgba(31,71,127,0.05)]">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1345px] table-fixed border-collapse">
                            <thead>
                                <tr className="bg-[#FBFCFE] border-b border-[#E7EDF5]">
                                    <th className="w-[110px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wide text-[#526982]">Request ID</th>
                                    <th className="w-[170px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wide text-[#526982]">Student</th>
                                    <th className="w-[130px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wide text-[#526982]">Department</th>
                                    <th className="w-[105px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wide text-[#526982]">Delivery Type</th>
                                    <th className="w-[95px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wide text-[#526982]">Submitted</th>
                                    <th className="w-[95px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wide text-[#526982]">Status</th>
                                    <th className="w-[90px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wide text-[#526982]">Details</th>
                                    <th className="w-[150px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wide text-[#526982]">Generate</th>
                                    <th className="w-[400px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wide text-[#526982]">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredRequests.length > 0 ? (
                                    filteredRequests.map((request) => (
                                        <tr key={request.id} className="border-b border-[#EDF1F6] last:border-b-0 align-middle">
                                            <td className="px-3 py-3">
                                                <span className="text-[11.5px] font-black text-[#2D68C4] whitespace-nowrap">{request.id}</span>
                                            </td>

                                            <td className="px-3 py-3">
                                                <p className="text-[11.5px] font-extrabold text-[#132238]">{request.studentName}</p>
                                                <p className="mt-1 text-[10px] text-[#71849A]">{request.studentId}</p>
                                            </td>

                                            <td className="px-3 py-3">
                                                <span className="text-[11px] font-bold text-[#536A84]">{request.department}</span>
                                            </td>

                                            <td className="px-3 py-3">
                                                <span className="text-[10.5px] font-bold text-[#536A84]">{request.deliveryType}</span>
                                            </td>

                                            <td className="px-3 py-3">
                                                <span className="text-[10.5px] font-bold text-[#536A84] whitespace-nowrap">{request.submitted}</span>
                                            </td>

                                            <td className="px-3 py-3">
                                                <DocumentGenerationStatusBadge status={request.genStatus} />
                                            </td>

                                            <td className="px-3 py-3">
                                                <button
                                                    type="button"
                                                    onClick={() => viewDetails(request.id)}
                                                    className="inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#D7E2F1] bg-white px-2 py-1.5 text-[10px] font-extrabold text-[#536A84] hover:border-[#2D68C4] hover:text-[#2D68C4]"
                                                >
                                                    <Eye size={13} />
                                                    View
                                                </button>
                                            </td>

                                            <td className="px-3 py-3">
                                                <button
                                                    type="button"
                                                    onClick={() => generatePdf(request.id)}
                                                    disabled={request.isGenerated}
                                                    className="inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#8CB5ED] bg-white px-2 py-1.5 text-[10px] font-extrabold text-[#2D68C4] hover:bg-[#F4F8FF] disabled:border-[#E6EAF0] disabled:bg-[#F7F8FA] disabled:text-[#B8BEC8] disabled:cursor-not-allowed"
                                                >
                                                    <FileOutput size={13} />
                                                    {request.isGenerated ? 'Generated' : 'Generate PDF'}
                                                </button>
                                            </td>

                                            <td className="px-3 py-3">
                                                <DocumentGenerationActionPanel
                                                    request={request}
                                                    onAction={(action, note) => handleAction(request.id, action, note)}
                                                    compact
                                                />
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="9" className="px-6 py-14 text-center">
                                            <FileOutput size={30} className="mx-auto text-[#B6C2D0]" />
                                            <p className="mt-3 text-[13px] font-black text-[#536A84]">No applications found</p>
                                            <p className="mt-1 text-[11px] text-[#8A99AA]">Try changing your search or status filter.</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </StaffLayout>
    )
}