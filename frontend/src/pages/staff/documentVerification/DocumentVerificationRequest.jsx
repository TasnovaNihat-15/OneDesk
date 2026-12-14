import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, FileCheck2, Hash, User } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import StageActionPanel from '../../../components/staff/StageActionPanel.jsx'
import ApplicationTimeline from '../../../components/staff/ApplicationTimeline.jsx'
import StageNotes from '../../../components/staff/StageNotes.jsx'
import client from '../../../services/api/client.js'
import { formatDateTime, label, tierLabel } from '../../../utils/applicationLabels.js'

const QUEUE_PATH = '/staff/document-verification/dashboard'

const PANEL_OVERRIDES = {
    APPROVE: { label: 'Approve & Forward', header: 'APPROVE & FORWARD' },
    SEND_BACK: { label: 'Send Back to Generation', header: 'SEND BACK TO GENERATION' },
    EDIT_REQUEST: { label: 'Request Student Correction', header: 'REQUEST STUDENT CORRECTION' },
}

function successText(action) {
    switch (action) {
        case 'APPROVE':
            return 'Forwarded to Signing.'
        case 'SEND_BACK':
            return 'Sent back to Document Generation.'
        case 'EDIT_REQUEST':
            return 'Correction requested.'
        case 'REJECT':
            return 'Rejected.'
        default:
            return 'Done.'
    }
}

export default function DocumentVerificationRequest() {
    const { requestId } = useParams()

    const [request, setRequest] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [justActed, setJustActed] = useState(null)

    const load = useCallback(async () => {
        try {
            const { data } = await client.get(`/applications/${requestId}`)
            setRequest(data)
            setError('')
        } catch (err) {
            setRequest(null)
            setError(err.response?.data?.message ?? 'Could not load the application.')
        } finally {
            setLoading(false)
        }
    }, [requestId])

    useEffect(() => {
        setLoading(true)
        setJustActed(null)
        load()
    }, [load])

    // Throws on failure; the action panel catches it and shows the message.
    async function handleAction(action, remark) {
        await client.post(`/applications/${requestId}/actions`, { type: action, remark })
        setJustActed(action)
        await load()
    }

    if (loading || !request) {
        return (
            <StaffLayout title={loading ? 'Loading…' : 'Application Not Found'}>
                <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-8 text-center">
                    <p className="text-sm text-muted">
                        {loading ? 'Loading…' : error || 'Application not found.'}
                    </p>
                    {!loading && (
                        <Link
                            to={QUEUE_PATH}
                            className="mt-4 inline-block text-sm font-extrabold text-primary hover:underline"
                        >
                            Back to queue
                        </Link>
                    )}
                </div>
            </StaffLayout>
        )
    }

    const typeLabel = label(request.documentType)
    const draft = request.generatedDocument
    const pdfUrl = `/api/applications/${request.id}/document`

    return (
        <StaffLayout title={`${typeLabel} Verification`}>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Link
                    to={QUEUE_PATH}
                    className="inline-flex items-center gap-2 text-sm font-extrabold text-primary hover:underline"
                >
                    <ArrowLeft size={15} />
                    Back to queue
                </Link>

                <ApplicationTimeline
                    timeline={request.timeline}
                    title={`${request.applicationNo} · ${typeLabel} · ${request.student.name}`}
                />
            </div>

            {justActed && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BFE7CD] bg-[#EAF8EF] px-4 py-3">
                    <p className="text-sm font-extrabold text-[#257A45]">{successText(justActed)}</p>
                    <Link to={QUEUE_PATH} className="text-sm font-extrabold text-[#257A45] hover:underline">
                        Back to queue
                    </Link>
                </div>
            )}

            <StageNotes request={request} />

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-8 items-start">
                {/* Draft preview */}
                <div className="order-1">
                    {draft ? (
                        <iframe
                            title="Document draft"
                            src={pdfUrl}
                            className="h-[80vh] w-full rounded-2xl border border-[#E2EAF5] bg-white"
                        />
                    ) : (
                        <div className="rounded-2xl border border-[#E2EAF5] bg-white p-8 text-center">
                            <p className="text-sm font-bold text-[#8A6416]">No draft</p>
                        </div>
                    )}
                </div>

                {/* Details and actions */}
                <div className="order-2 space-y-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
                    <div className="rounded-2xl border border-[#E2EAF5] bg-white p-5">
                        <div className="flex items-center justify-between border-b border-[#F0F4F9] pb-3">
                            <div>
                                <p className="text-xs font-bold text-muted uppercase">Application No</p>
                                <p className="text-base font-black text-ink">{request.applicationNo}</p>
                            </div>

                            <span className="rounded-full border border-[#C8D9F5] bg-[#EEF4FF] px-2.5 py-1 text-xs font-extrabold text-[#2D68C4]">
                                {typeLabel} · {tierLabel(request.serviceTier)}
                            </span>
                        </div>

                        <div className="pt-3 space-y-1.5 text-sm">
                            <p className="flex items-center gap-2 text-ink font-bold">
                                <User size={15} className="text-muted" />
                                {request.student.name}
                            </p>
                            <p className="flex items-center gap-2 text-muted">
                                <Hash size={15} />
                                {request.student.registrationNo} • {request.student.departmentCode}
                            </p>
                        </div>

                        {draft && (
                            <div className="mt-4 space-y-1.5 border-t border-[#F0F4F9] pt-3 text-sm">
                                <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-ink">
                                    <FileCheck2 size={14} />
                                    Document Draft
                                </p>
                                <Row name="Document no" value={draft.documentNo} />
                                <Row name="Generated by" value={draft.generatedByName} />
                                <Row name="Generated at" value={formatDateTime(draft.generatedAt)} />
                            </div>
                        )}

                        {draft && (
                            <a
                                href={pdfUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#BFD1EF] bg-white px-4 py-2.5 text-sm font-extrabold text-[#2D68C4] transition-colors hover:bg-[#F3F7FE]"
                            >
                                Open in new tab
                                <ExternalLink size={14} />
                            </a>
                        )}
                    </div>

                    <StageActionPanel
                        request={request}
                        onAction={handleAction}
                        overrides={PANEL_OVERRIDES}
                    />
                </div>
            </div>
        </StaffLayout>
    )
}

function Row({ name, value }) {
    return (
        <div className="flex justify-between gap-4">
            <span className="text-muted">{name}:</span>
            <span className="font-bold text-ink text-right">{value || '—'}</span>
        </div>
    )
}
