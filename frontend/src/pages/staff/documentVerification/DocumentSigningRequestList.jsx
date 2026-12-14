import {
    ArrowLeft,
    FileCheck2,
    FileText,
    ClipboardList,
    Search,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import StaffLayout from '../../../layouts/StaffLayout.jsx'
import DocumentSigningRequestTable from '../../../components/staff/documentVerification/DocumentSigningRequestTable.jsx'
import {
    getDocumentSigningRequests,
} from '../../../services/documentSigningStore.js'

export default function DocumentSigningRequestList({ documentType }) {
    const navigate = useNavigate()

    const [requests, setRequests] = useState([])
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('Pending')

    function refresh() {
        setRequests(getDocumentSigningRequests())
    }

    useEffect(() => {
        refresh()
    }, [])

    const documentRequests = useMemo(() => {
        return requests.filter(
            (request) => request.document === documentType,
        )
    }, [requests, documentType])

    const filteredRequests = useMemo(() => {
        const query = search.trim().toLowerCase()

        return documentRequests.filter((request) => {
            const matchesSearch =
                !query ||
                request.id.toLowerCase().includes(query) ||
                request.studentName.toLowerCase().includes(query) ||
                request.studentId.toLowerCase().includes(query)

            const matchesStatus =
                statusFilter === 'All' ||
                request.signingStatus === statusFilter

            return matchesSearch && matchesStatus
        })
    }, [
        documentRequests,
        search,
        statusFilter,
    ])

    const getDocumentIcon = () => {
        if (documentType === 'Transcript') {
            return FileText
        }

        if (documentType === 'Certificate') {
            return FileCheck2
        }

        return ClipboardList
    }

    const DocumentIcon = getDocumentIcon()

    return (
        <StaffLayout
            eyebrow="DOCUMENT AUTHORIZATION OFFICE"
            title={`${documentType} Requests`}
            description={`Review ${documentType.toLowerCase()} documents that have completed verification and are awaiting authorization.`}
        >
            <div className="mt-8 w-full">

                {/* Back */}
                <button
                    type="button"
                    onClick={() =>
                        navigate('/staff/document-signing')
                    }
                    className="inline-flex items-center gap-2 text-[12px] font-extrabold text-[#2D68C4] hover:text-[#1E55A6]"
                >
                    <ArrowLeft size={16} />
                    Back to Signing Queue
                </button>

                {/* Heading */}
                <div className="mt-7">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF4FF]">
                            <DocumentIcon
                                size={19}
                                className="text-[#2D68C4]"
                            />
                        </div>

                        <div>
                            <p className="text-[11px] font-black uppercase tracking-[0.14em] text-primary">
                                SIGNING QUEUE
                            </p>

                            <h2 className="mt-1 text-[22px] font-black tracking-[-0.025em] text-[#132238]">
                                {documentType} Requests
                            </h2>
                        </div>
                    </div>

                    <p className="mt-2 text-[12px] text-[#71849A]">
                        {documentRequests.length === 0
                            ? `No ${documentType.toLowerCase()} documents are currently awaiting authorization.`
                            : `${documentRequests.length} ${documentType.toLowerCase()} document${documentRequests.length === 1 ? '' : 's'} available for authorization.`}
                    </p>
                </div>

                {/* Filters */}
                <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-4 sm:p-5">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">

                        {/* Search */}
                        <div className="relative w-full md:max-w-[420px]">
                            <Search
                                size={17}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B99AA]"
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search by request ID, student name or ID"
                                className="h-11 w-full rounded-xl border border-[#DDE6F3] bg-white pl-10 pr-4 text-sm font-bold text-black outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                            />
                        </div>

                        {/* Status Filter */}
                        <select
                            value={statusFilter}
                            onChange={(event) =>
                                setStatusFilter(event.target.value)
                            }
                            className="h-11 w-full md:w-auto rounded-xl border border-[#DDE6F3] bg-white px-4 text-sm font-bold text-black outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                        >
                            <option value="Pending">
                                Awaiting Authorization
                            </option>

                            <option value="Signed">
                                Signed
                            </option>

                            <option value="All">
                                All
                            </option>
                        </select>
                    </div>
                </div>

                {/* Table */}
                <div className="mt-5">
                    <DocumentSigningRequestTable
                        requests={filteredRequests}
                        onAction={() => {
                            refresh()
                        }}
                        onView={(requestId) =>
                            navigate(
                                `/staff/document-signing/${requestId}`,
                            )
                        }
                    />
                </div>
            </div>
        </StaffLayout>
    )
}