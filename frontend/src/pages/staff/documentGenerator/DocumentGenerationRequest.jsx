import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, FileOutput, GraduationCap, Hash, User } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import StageActionPanel from '../../../components/staff/StageActionPanel.jsx'
import ApplicationTimeline from '../../../components/staff/ApplicationTimeline.jsx'
import StageNotes from '../../../components/staff/StageNotes.jsx'
import client from '../../../services/api/client.js'
import { formatDate, formatDateTime, label, tierLabel } from '../../../utils/applicationLabels.js'

const QUEUE_PATH = '/staff/document-generation'

const CERT_TYPE_LABEL = {
    PROVISIONAL: 'Provisional',
    ORIGINAL: 'Original',
    DUPLICATE: 'Duplicate',
}

const PANEL_OVERRIDES = {
    APPROVE: { label: 'Approve & Forward', header: 'APPROVE & FORWARD', description: '' },
    SEND_BACK: { description: '' },
    EDIT_REQUEST: { description: '' },
    REJECT: { description: '' },
}

function successText(action) {
    switch (action) {
        case 'APPROVE':
            return 'Forwarded to Document Verification.'
        case 'SEND_BACK':
            return 'Sent back to Central Audit.'
        case 'EDIT_REQUEST':
            return 'Correction requested.'
        case 'REJECT':
            return 'Rejected.'
        default:
            return 'Done.'
    }
}

export default function DocumentGenerationRequest() {
    const { requestId } = useParams()

    const [request, setRequest] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [justActed, setJustActed] = useState(null)
    const [generating, setGenerating] = useState(false)
    const [generateError, setGenerateError] = useState('')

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

    async function handleGenerate() {
        if (generating) return
        setGenerating(true)
        setGenerateError('')
        try {
            await client.post(`/applications/${requestId}/generate`)
            await load()
        } catch (err) {
            setGenerateError(err.response?.data?.message ?? 'Could not generate the document.')
        } finally {
            setGenerating(false)
        }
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
    const stage = request.currentStage
    const canAct = stage === 'DOC_GENERATION' && request.allowedActions.length > 0
    const draft = request.generatedDocument

    const cert = request.formData?.certificate ?? null
    const records = request.records ?? []

    // Approve appears only once a draft exists.
    const panelRequest = {
        ...request,
        allowedActions: draft
            ? request.allowedActions
            : request.allowedActions.filter((a) => a !== 'APPROVE'),
    }

    return (
        <StaffLayout title={`${typeLabel} Application`}>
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
                {/* Draft and actions */}
                <div className="order-2 space-y-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
                    <div className="rounded-2xl border border-[#E2EAF5] bg-white p-5">
                        <div className="flex items-center justify-between gap-3">
                            <p className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-ink">
                                <FileOutput size={16} />
                                Document Draft
                            </p>
                        </div>

                        {draft ? (
                            <div className="mt-3 space-y-1.5 text-sm">
                                <Row name="Document no" value={draft.documentNo} />
                                <Row name="Generated by" value={draft.generatedByName} />
                                <Row name="Generated at" value={formatDateTime(draft.generatedAt)} />
                            </div>
                        ) : (
                            <p className="mt-3 text-sm font-bold text-[#8A6416]">Not generated</p>
                        )}

                        {draft && (
                            <a
                                href={`/api/applications/${request.id}/document`}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2D68C4] px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-[#2459A7]"
                            >
                                View PDF
                                <ExternalLink size={14} />
                            </a>
                        )}

                        {canAct && !draft && (
                            <button
                                type="button"
                                disabled={generating}
                                onClick={handleGenerate}
                                className="mt-4 w-full rounded-xl bg-[#2D68C4] px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-[#2459A7] disabled:opacity-50"
                            >
                                {generating ? 'Generating…' : 'Generate Document'}
                            </button>
                        )}

                        {generateError && (
                            <p className="mt-3 rounded-lg border border-[#F3C6C6] bg-[#FFF0F0] px-3 py-2 text-xs font-bold text-[#B13A3A]">
                                {generateError}
                            </p>
                        )}
                    </div>

                    <StageActionPanel
                        request={panelRequest}
                        onAction={handleAction}
                        overrides={PANEL_OVERRIDES}
                    />
                </div>

                {/* Application information */}
                <div className="order-1 space-y-6">
                    <section>
                        <p className="text-xs font-black uppercase tracking-wide text-muted">Application</p>

                        <div className="mt-2 rounded-2xl border border-[#E2EAF5] bg-white p-5 space-y-2 shadow-xs">
                            <div className="flex items-center justify-between border-b border-[#F0F4F9] pb-3">
                                <div>
                                    <p className="text-xs font-bold text-muted uppercase">Application No</p>
                                    <p className="text-base font-black text-ink">{request.applicationNo}</p>
                                </div>

                                <span className="rounded-full border border-[#C8D9F5] bg-[#EEF4FF] px-2.5 py-1 text-xs font-extrabold text-[#2D68C4]">
                                    {label(request.status)}
                                </span>
                            </div>

                            <div className="pt-1 space-y-1.5 text-sm">
                                <p className="flex items-center gap-2 text-ink font-bold">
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
                        </div>
                    </section>

                    <section>
                        <p className="text-xs font-black uppercase tracking-wide text-muted">Scope</p>

                        <div className="mt-2 rounded-2xl border border-[#E2EAF5] bg-white p-5 space-y-2 text-sm shadow-xs">
                            <Row name="Document" value={typeLabel} />

                            {request.certificateType && (
                                <Row
                                    name="Certificate type"
                                    value={CERT_TYPE_LABEL[request.certificateType] ?? request.certificateType}
                                />
                            )}

                            <Row name="Delivery" value={tierLabel(request.serviceTier)} />

                            {request.semesters.length > 0 ? (
                                <Row name="Semesters" value={request.semesters.map((s) => s.name).join(', ')} />
                            ) : (
                                <Row name="Copies" value={request.copies} />
                            )}

                            {request.expectedDeliveryDate && (
                                <Row name="Expected delivery" value={formatDate(request.expectedDeliveryDate)} />
                            )}
                        </div>
                    </section>

                    {cert && (
                        <section>
                            <p className="text-xs font-black uppercase tracking-wide text-muted">Certificate</p>

                            <div className="mt-2 rounded-2xl border border-[#E2EAF5] bg-white p-5 space-y-2 text-sm shadow-xs">
                                <Row name="Examination" value={cert.examinationName} />
                                <Row name="Examination year" value={cert.examinationYear} />
                                <Row name="Completed credits" value={cert.completedCredits} />
                                <Row name="CGPA" value={Number(cert.cgpa).toFixed(2)} />
                            </div>
                        </section>
                    )}

                    {records.length > 0 && (
                        <section>
                            <p className="text-xs font-black uppercase tracking-wide text-muted">Academic Record</p>

                            <div className="mt-2 rounded-2xl border border-[#E2EAF5] bg-white p-5 space-y-3 text-sm shadow-xs">
                                {records.map((sem) => (
                                    <details key={sem.semesterId} className="rounded-xl border border-[#E2EAF5]">
                                        <summary className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5">
                                            <span className="font-bold text-ink">{sem.semesterName}</span>

                                            <span className="flex items-center gap-2 text-xs">
                                                <span className="font-bold text-muted">
                                                    GPA {sem.gpa == null ? '—' : sem.gpa.toFixed(2)}
                                                </span>

                                                <span
                                                    className={`rounded-full border px-2 py-0.5 font-extrabold ${sem.finalized
                                                        ? 'border-[#BFE7CD] bg-[#EAF8EF] text-[#257A45]'
                                                        : 'border-[#F0D9A8] bg-[#FFF8EA] text-[#8A6416]'
                                                        }`}
                                                >
                                                    {sem.finalized ? 'Finalized' : 'Not finalized'}
                                                </span>
                                            </span>
                                        </summary>

                                        {sem.courses.length > 0 && (
                                            <table className="w-full border-t border-[#F0F4F9] text-xs">
                                                <thead className="bg-[#F7F9FC] text-[10px] font-black uppercase tracking-wide text-muted">
                                                    <tr>
                                                        <th className="px-3 py-1.5 text-left">Code</th>
                                                        <th className="px-3 py-1.5 text-left">Title</th>
                                                        <th className="px-3 py-1.5 text-left">Credits</th>
                                                        <th className="px-3 py-1.5 text-left">Grade</th>
                                                    </tr>
                                                </thead>

                                                <tbody className="divide-y divide-[#F0F4F9]">
                                                    {sem.courses.map((c) => (
                                                        <tr key={c.courseCode}>
                                                            <td className="px-3 py-1.5 font-bold text-ink">{c.courseCode}</td>
                                                            <td className="px-3 py-1.5 text-muted">{c.courseTitle}</td>
                                                            <td className="px-3 py-1.5 text-muted">{c.credits}</td>
                                                            <td className="px-3 py-1.5 font-bold text-ink">{c.grade}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        )}
                                    </details>
                                ))}
                            </div>
                        </section>
                    )}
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
