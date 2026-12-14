import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, GraduationCap, Hash, Printer, User } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import StageActionPanel from '../../../components/staff/StageActionPanel.jsx'
import ApplicationTimeline from '../../../components/staff/ApplicationTimeline.jsx'
import StageNotes from '../../../components/staff/StageNotes.jsx'
import client from '../../../services/api/client.js'
import { formatDate, formatDateTime, label, tierLabel } from '../../../utils/applicationLabels.js'

const QUEUE_PATH = '/staff/document-signing'

const PANEL_OVERRIDES = {
    APPROVE: {
        label: 'Sign & Approve',
        header: 'SIGN & APPROVE',
        buttonClass: 'bg-[#2D68C4] py-3.5 text-base text-white hover:bg-[#2459A7]',
    },
    SEND_BACK: { label: 'Send Back to Verification', header: 'SEND BACK TO VERIFICATION' },
    EDIT_REQUEST: { label: 'Request Student Correction', header: 'REQUEST STUDENT CORRECTION' },
}

function successText(action) {
    switch (action) {
        case 'APPROVE':
            return 'Recorded as physically signed and stamped. Ready for collection.'
        case 'SEND_BACK':
            return 'Sent back to Document Verification.'
        case 'EDIT_REQUEST':
            return 'Correction requested.'
        case 'REJECT':
            return 'Rejected.'
        default:
            return 'Done.'
    }
}

export default function DocumentSigningRequest() {
    const { requestId } = useParams()
    const frameRef = useRef(null)

    const [request, setRequest] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [justActed, setJustActed] = useState(null)
    const [signed, setSigned] = useState(false)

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
        setSigned(false)
        load()
    }, [load])

    // Throws on failure; the action panel catches it and shows the message.
    async function handleAction(action, remark) {
        let text = remark

        // Only records the hand-signed printed copy. The PDF itself is not signed.
        if (action === 'APPROVE') {
            if (!signed) {
                throw { response: { data: { message: 'Confirm that the printed document was signed and stamped.' } } }
            }
            text = `Physically signed and stamped (printed copy).${remark ? ` ${remark}` : ''}`
        }

        await client.post(`/applications/${requestId}/actions`, { type: action, remark: text })
        setJustActed(action)
        setSigned(false)
        await load()
    }

    function handlePrint() {
        const win = frameRef.current?.contentWindow
        if (!win) return
        win.focus()
        win.print()
    }

    if (loading || !request) {
        return (
            <StaffLayout title={loading ? 'Loading…' : 'Application Not Found'}>
                <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-8 text-center">
                    <p className="text-sm text-muted">
                        {loading ? 'Loading…' : error || 'Application not found.'}
                    </p>
                    {!loading && (
                        <Link to={QUEUE_PATH} className="mt-4 inline-block text-sm font-extrabold text-primary hover:underline">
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
    const canSign = request.allowedActions.includes('APPROVE')

    return (
        <StaffLayout title={`${typeLabel} Signing`}>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Link to={QUEUE_PATH} className="inline-flex items-center gap-2 text-sm font-extrabold text-primary hover:underline">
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
                <div className="order-1 space-y-3">
                    {draft ? (
                        <>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={handlePrint}
                                    className="inline-flex items-center gap-2 rounded-xl bg-[#2D68C4] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#2459A7]"
                                >
                                    <Printer size={15} />
                                    Print
                                </button>

                                <a
                                    href={pdfUrl}
                                    download={`${draft.documentNo}.pdf`}
                                    className="inline-flex items-center gap-2 rounded-xl border border-[#BFD1EF] bg-white px-4 py-2.5 text-sm font-extrabold text-[#2D68C4] hover:bg-[#F3F7FE]"
                                >
                                    <Download size={15} />
                                    Download
                                </a>
                            </div>

                            <iframe
                                ref={frameRef}
                                title="Document draft"
                                src={pdfUrl}
                                className="h-[80vh] w-full rounded-2xl border border-[#E2EAF5] bg-white"
                            />
                        </>
                    ) : (
                        <div className="rounded-2xl border border-[#E2EAF5] bg-white p-8 text-center">
                            <p className="text-sm font-bold text-[#8A6416]">No document</p>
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

                        <div className="space-y-1.5 pt-3 text-sm">
                            <p className="flex items-center gap-2 font-bold text-ink">
                                <User size={15} className="text-muted" />
                                {request.student.name}
                            </p>
                            <p className="flex items-center gap-2 text-muted">
                                <Hash size={15} />
                                {request.student.registrationNo} • {request.student.departmentCode}
                            </p>
                            <p className="flex items-center gap-2 text-muted">
                                <GraduationCap size={15} />
                                {request.student.degree || '—'} • Session {request.student.sessionYear}
                            </p>
                        </div>

                        <div className="mt-4 space-y-1.5 border-t border-[#F0F4F9] pt-3 text-sm">
                            {request.semesters.length > 0 ? (
                                <Row name="Semesters" value={request.semesters.map((s) => s.name).join(', ')} />
                            ) : (
                                <Row name="Copies" value={request.copies} />
                            )}
                            {draft && <Row name="Document no" value={draft.documentNo} />}
                            {draft && <Row name="Generated at" value={formatDateTime(draft.generatedAt)} />}
                            {request.expectedDeliveryDate && (
                                <Row name="Expected delivery" value={formatDate(request.expectedDeliveryDate)} />
                            )}
                        </div>
                    </div>

                    {canSign && (
                        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E2EAF5] bg-white p-4 text-sm font-bold text-ink">
                            <input
                                type="checkbox"
                                checked={signed}
                                onChange={(event) => setSigned(event.target.checked)}
                                className="mt-0.5 h-4 w-4"
                            />
                            I have physically signed and stamped the printed document.
                        </label>
                    )}

                    <StageActionPanel
                        request={request}
                        onAction={handleAction}
                        overrides={PANEL_OVERRIDES}
                        disabledActions={signed ? [] : ['APPROVE']}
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
            <span className="text-right font-bold text-ink">{value || '—'}</span>
        </div>
    )
}