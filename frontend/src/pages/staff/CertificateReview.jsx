import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    CircleAlert,
    FileCheck2,
    Library,
    MessageSquare,
    ShieldCheck,
    XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

const MOCK_REQUEST = {
    id: 'CERT-2026-001',
    studentName: 'Nishat Anjum Tonami',
    studentId: '2022831052',
    department: 'Software Engineering',
    session: '2022-23',
    certificateType: 'Provisional Certificate',
    submittedAt: '10 Aug 2026',
}

const INITIAL_CLEARANCES = [
    {
        id: 'library',
        name: 'Library',
        description: 'No outstanding library dues or unreturned assets.',
        status: 'Cleared',
        icon: Library,
    },
    {
        id: 'hall',
        name: 'Hall / Dormitory',
        description: 'No outstanding hall-related obligations.',
        status: 'Cleared',
        icon: Building2,
    },
    {
        id: 'accounts',
        name: 'Financial Accounts',
        description: 'No outstanding financial dues or holds.',
        status: 'Pending',
        icon: FileCheck2,
    },
    {
        id: 'department',
        name: 'Department',
        description: 'Departmental clearance status.',
        status: 'Cleared',
        icon: ShieldCheck,
    },
]

export default function CertificateReview() {
    const { requestId } = useParams()
    const navigate = useNavigate()

    const [clearances, setClearances] = useState(INITIAL_CLEARANCES)
    const [decision, setDecision] = useState('')
    const [comments, setComments] = useState('')
    const [submitted, setSubmitted] = useState(false)

    const allCleared = clearances.every(
        (clearance) => clearance.status === 'Cleared',
    )

    function approveClearance() {
        setClearances((current) =>
            current.map((clearance) => ({
                ...clearance,
                status: 'Cleared',
            })),
        )

        setDecision('Approved')
        setSubmitted(true)
    }

    function handleDecision(type) {
        if (!comments.trim()) {
            setDecision('comment-required')
            return
        }

        setDecision(type)
        setSubmitted(true)
    }

    if (submitted && decision !== 'comment-required') {
        return (
            <div className="min-h-screen bg-[#F5F8FD] p-5 sm:p-7 lg:p-8">
                <div className="mx-auto max-w-[900px]">
                    <div className="rounded-2xl border border-[#E1E8F2] bg-white p-8 text-center shadow-[0_8px_30px_rgba(31,64,104,0.06)]">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECF8F1] text-[#237A4B]">
                            {decision === 'Approved' ? (
                                <CheckCircle2 size={28} />
                            ) : (
                                <MessageSquare size={28} />
                            )}
                        </div>

                        <h1 className="mt-5 text-2xl font-black text-ink">
                            {decision === 'Approved'
                                ? 'Clearance Approved'
                                : `Request ${decision}`}
                        </h1>

                        <p className="mx-auto mt-2 max-w-[520px] text-sm leading-6 text-muted">
                            The mock request status has been updated for demonstration
                            purposes.
                        </p>

                        <div className="mt-6 rounded-xl bg-[#F7F9FC] p-4 text-left">
                            <p className="text-xs font-bold text-muted">Request</p>
                            <p className="mt-1 font-extrabold text-ink">{requestId}</p>

                            {comments && (
                                <>
                                    <p className="mt-4 text-xs font-bold text-muted">Comments</p>
                                    <p className="mt-1 text-sm text-ink">{comments}</p>
                                </>
                            )}
                        </div>

                        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                            <button
                                type="button"
                                onClick={() => navigate('/staff/certificates')}
                                className="h-11 rounded-xl border border-[#DDE6F3] bg-white px-5 text-sm font-extrabold text-ink hover:bg-[#F7F9FC]"
                            >
                                Back to Queue
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate('/staff/dashboard')}
                                className="h-11 rounded-xl bg-primary px-5 text-sm font-extrabold text-white hover:bg-primary-dark"
                            >
                                Staff Dashboard
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#F5F8FD] p-5 sm:p-7 lg:p-8">
            <div className="mx-auto max-w-[1200px]">
                <Link
                    to="/staff/certificates"
                    className="inline-flex items-center gap-2 text-sm font-bold text-muted hover:text-primary"
                >
                    <ArrowLeft size={16} />
                    Back to Certificate Queue
                </Link>

                <div className="mt-6">
                    <p className="text-xs font-black uppercase tracking-[0.17em] text-primary">
                        Certificate Clearance
                    </p>

                    <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] text-ink">
                                Review Certificate Request
                            </h1>

                            <p className="mt-2 text-sm text-muted">
                                Verify the student's clearance information before approving
                                the request.
                            </p>
                        </div>

                        <span className="w-fit rounded-full bg-[#FFF7E8] px-3 py-1.5 text-xs font-bold text-[#A66B00]">
                            {allCleared ? 'All Clearances Complete' : 'Clearance in Progress'}
                        </span>
                    </div>
                </div>

                <div className="mt-7 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
                    <div className="space-y-6">
                        <section className="rounded-2xl border border-[#E1E8F2] bg-white p-5 shadow-[0_8px_30px_rgba(31,64,104,0.06)]">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF5FF] text-primary">
                                    <FileCheck2 size={19} />
                                </div>

                                <div>
                                    <h2 className="font-extrabold text-ink">
                                        Request Information
                                    </h2>
                                    <p className="text-xs text-muted">
                                        Certificate application details
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 space-y-4">
                                <InfoRow label="Request ID" value={MOCK_REQUEST.id} />
                                <InfoRow label="Student" value={MOCK_REQUEST.studentName} />
                                <InfoRow label="Student ID" value={MOCK_REQUEST.studentId} />
                                <InfoRow label="Department" value={MOCK_REQUEST.department} />
                                <InfoRow label="Session" value={MOCK_REQUEST.session} />
                                <InfoRow
                                    label="Certificate"
                                    value={MOCK_REQUEST.certificateType}
                                />
                                <InfoRow
                                    label="Submitted"
                                    value={MOCK_REQUEST.submittedAt}
                                />
                            </div>
                        </section>

                        <section className="rounded-2xl border border-[#E1E8F2] bg-white p-5 shadow-[0_8px_30px_rgba(31,64,104,0.06)]">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF5FF] text-primary">
                                    <CircleAlert size={19} />
                                </div>

                                <div>
                                    <h2 className="font-extrabold text-ink">
                                        Review Guidance
                                    </h2>
                                    <p className="text-xs text-muted">
                                        Officer decision
                                    </p>
                                </div>
                            </div>

                            <p className="mt-4 text-sm leading-6 text-muted">
                                Verify that there are no pending dues, unreturned assets, or
                                administrative holds before approving the clearance.
                            </p>
                        </section>
                    </div>

                    <section className="rounded-2xl border border-[#E1E8F2] bg-white p-5 shadow-[0_8px_30px_rgba(31,64,104,0.06)]">
                        <div>
                            <h2 className="font-extrabold text-ink">
                                Clearance Checklist
                            </h2>
                            <p className="mt-1 text-xs text-muted">
                                Review the student's status across required offices.
                            </p>
                        </div>

                        <div className="mt-5 space-y-3">
                            {clearances.map((clearance) => {
                                const Icon = clearance.icon
                                const cleared = clearance.status === 'Cleared'

                                return (
                                    <div
                                        key={clearance.id}
                                        className="rounded-xl border border-[#E5EBF3] p-4"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div
                                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cleared
                                                        ? 'bg-[#ECF8F1] text-[#237A4B]'
                                                        : 'bg-[#FFF7E8] text-[#A66B00]'
                                                    }`}
                                            >
                                                <Icon size={18} />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                                    <p className="text-sm font-extrabold text-ink">
                                                        {clearance.name}
                                                    </p>

                                                    <span
                                                        className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${cleared
                                                                ? 'bg-[#ECF8F1] text-[#237A4B]'
                                                                : 'bg-[#FFF7E8] text-[#A66B00]'
                                                            }`}
                                                    >
                                                        {clearance.status}
                                                    </span>
                                                </div>

                                                <p className="mt-1 text-xs leading-5 text-muted">
                                                    {clearance.description}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        <div className="mt-6 border-t border-[#E8EEF5] pt-6">
                            <label className="block">
                                <span className="text-sm font-bold text-ink">
                                    Comments
                                </span>

                                <textarea
                                    value={comments}
                                    onChange={(event) => {
                                        setComments(event.target.value)
                                        if (decision === 'comment-required') {
                                            setDecision('')
                                        }
                                    }}
                                    rows={4}
                                    placeholder="Add comments if returning or rejecting the request..."
                                    className="mt-2 w-full resize-none rounded-xl border border-[#DDE6F3] bg-white p-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                                />
                            </label>

                            {decision === 'comment-required' && (
                                <p className="mt-2 text-xs font-semibold text-[#B54A4A]">
                                    Please add a comment before returning or rejecting the
                                    request.
                                </p>
                            )}

                            <div className="mt-5 grid gap-3 sm:grid-cols-3">
                                <button
                                    type="button"
                                    onClick={approveClearance}
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#237A4B] px-4 text-sm font-extrabold text-white hover:bg-[#1D6840]"
                                >
                                    <CheckCircle2 size={17} />
                                    Approve
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleDecision('Returned')}
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E2B96B] bg-[#FFF9EF] px-4 text-sm font-extrabold text-[#946300] hover:bg-[#FFF4DC]"
                                >
                                    <MessageSquare size={17} />
                                    Return
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleDecision('Rejected')}
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E7B5B5] bg-[#FFF6F6] px-4 text-sm font-extrabold text-[#A94242] hover:bg-[#FFEEEE]"
                                >
                                    <XCircle size={17} />
                                    Reject
                                </button>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}

function InfoRow({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-5 border-b border-[#EEF2F7] pb-3 last:border-0 last:pb-0">
            <span className="text-xs font-semibold text-muted">{label}</span>
            <span className="text-right text-sm font-bold text-ink">{value}</span>
        </div>
    )
}