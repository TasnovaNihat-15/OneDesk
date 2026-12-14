import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { FileText, ExternalLink, User, Hash, GraduationCap } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import StageActionPanel from '../../../components/staff/StageActionPanel.jsx'
import ApplicationTimeline from '../../../components/staff/ApplicationTimeline.jsx'
import StageNotes from '../../../components/staff/StageNotes.jsx'
import client from '../../../services/api/client.js'
import { label, tierLabel, formatDate } from '../../../utils/applicationLabels.js'

const ACTION_SUCCESS_LABEL = {
    APPROVE: 'Forwarded to Central Audit.',
    REJECT: 'Rejected.',
    EDIT_REQUEST: 'Correction requested.',
}

const CERT_TYPE_LABEL = {
    PROVISIONAL: 'Provisional',
    ORIGINAL: 'Original',
    DUPLICATE: 'Duplicate',
}

export default function DeptHeadRequestDetails() {
    const { requestId } = useParams()
    const navigate = useNavigate()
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

    async function handleAction(action, remark) {
        await client.post(`/applications/${requestId}/actions`, { type: action, remark })
        setJustActed(action)
        await load()
    }

    if (loading) {
        return (
            <StaffLayout eyebrow="Department Head" title="Loading…">
                <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-8 text-center">
                    <p className="text-sm text-muted">Loading…</p>
                </div>
            </StaffLayout>
        )
    }

    if (!request) {
        return (
            <StaffLayout eyebrow="Department Head" title="Application Not Found">
                <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-8 text-center">
                    <p className="text-sm text-muted">
                        {error || 'Application not found.'}
                    </p>
                </div>
            </StaffLayout>
        )
    }

    const typeLabel = label(request.documentType)
    const backTo = `/staff/dept-head/${typeLabel.toLowerCase().replace(' ', '-')}s`
    const finalizedCount = (request.records ?? []).filter((r) => r.finalized).length
    const cert = request.formData?.certificate ?? null

    return (
        <StaffLayout title={`${typeLabel} Application`}>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() => navigate(backTo)}
                    className="inline-flex items-center gap-2 text-sm font-extrabold text-primary hover:underline"
                >
                    ← Back to queue
                </button>

                <ApplicationTimeline
                    timeline={request.timeline}
                    title={`${request.applicationNo} · ${typeLabel} · ${request.student.name}`}
                />
            </div>

            {justActed && (
                <div className="mt-5 rounded-xl border border-[#BFE7CD] bg-[#EAF8EF] px-4 py-3">
                    <p className="text-sm font-extrabold text-[#257A45]">
                        {ACTION_SUCCESS_LABEL[justActed] || 'Done.'}
                    </p>
                </div>
            )}

            <StageNotes request={request} />

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-8 items-start">
                {/* Request information */}
                <div className="order-1 space-y-6">
                    <section>
                        <p className="text-xs font-black uppercase tracking-wide text-muted">
                            Application
                        </p>

                        <div className="mt-2 rounded-2xl border border-[#E2EAF5] bg-white p-5 space-y-2 shadow-xs">
                            <div className="flex items-center justify-between border-b border-[#F0F4F9] pb-3">
                                <div>
                                    <p className="text-xs font-bold text-muted uppercase">
                                        Application No
                                    </p>
                                    <p className="text-base font-black text-ink">
                                        {request.applicationNo}
                                    </p>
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
                                    <Hash size={15} className="text-muted" />
                                    {request.student.registrationNo} • {request.student.departmentCode}
                                </p>

                                <p className="flex items-center gap-2 text-muted">
                                    <GraduationCap size={15} className="text-muted" />
                                    {request.student.degree || '—'} • Session {request.student.sessionYear}
                                    {request.student.currentSemester && ` • ${request.student.currentSemester}`}
                                </p>
                            </div>
                        </div>
                    </section>

                    <section>
                        <p className="text-xs font-black uppercase tracking-wide text-muted">
                            Scope
                        </p>

                        <div className="mt-2 rounded-2xl border border-[#E2EAF5] bg-white p-5 space-y-2 text-sm shadow-xs">
                            <div className="flex justify-between">
                                <span className="text-muted">Document:</span>
                                <span className="font-bold text-ink">{typeLabel}</span>
                            </div>

                            {request.certificateType && (
                                <div className="flex justify-between">
                                    <span className="text-muted">Certificate type:</span>
                                    <span className="font-bold text-ink">
                                        {CERT_TYPE_LABEL[request.certificateType] ?? request.certificateType}
                                    </span>
                                </div>
                            )}

                            <div className="flex justify-between">
                                <span className="text-muted">Delivery:</span>
                                <span className="font-bold text-ink">
                                    {tierLabel(request.serviceTier)}
                                </span>
                            </div>

                            {request.semesters.length > 0 ? (
                                <div className="flex justify-between gap-4">
                                    <span className="text-muted">Semesters:</span>
                                    <span className="font-bold text-ink text-right">
                                        {request.semesters.map((s) => s.name).join(', ')}
                                    </span>
                                </div>
                            ) : (
                                <div className="flex justify-between">
                                    <span className="text-muted">Copies:</span>
                                    <span className="font-bold text-ink">{request.copies}</span>
                                </div>
                            )}

                            {request.expectedDeliveryDate && (
                                <div className="flex justify-between">
                                    <span className="text-muted">Expected delivery:</span>
                                    <span className="font-bold text-ink">
                                        {formatDate(request.expectedDeliveryDate)}
                                    </span>
                                </div>
                            )}

                            <div className="flex justify-between border-t border-[#F0F4F9] pt-2">
                                <span className="text-muted">Submitted:</span>
                                <span className="font-bold text-ink">
                                    {formatDate(request.submittedAt)}
                                </span>
                            </div>
                        </div>
                    </section>

                    {cert && (
                        <section>
                            <p className="text-xs font-black uppercase tracking-wide text-muted">
                                Certificate
                            </p>

                            <div className="mt-2 rounded-2xl border border-[#E2EAF5] bg-white p-5 space-y-2 text-sm shadow-xs">
                                <div className="flex justify-between gap-4">
                                    <span className="text-muted">Examination:</span>
                                    <span className="font-bold text-ink text-right">
                                        {cert.examinationName}
                                    </span>
                                </div>

                                <div className="flex justify-between">
                                    <span className="text-muted">Examination year:</span>
                                    <span className="font-bold text-ink">
                                        {cert.examinationYear}
                                    </span>
                                </div>

                                <div className="flex justify-between">
                                    <span className="text-muted">Completed credits:</span>
                                    <span className="font-bold text-ink">
                                        {cert.completedCredits}
                                    </span>
                                </div>

                                <div className="flex justify-between">
                                    <span className="text-muted">CGPA:</span>
                                    <span className="font-bold text-ink">
                                        {Number(cert.cgpa).toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        </section>
                    )}

                    <section>
                        <p className="text-xs font-black uppercase tracking-wide text-muted">
                            Academic Record
                        </p>

                        <div className="mt-2 rounded-2xl border border-[#E2EAF5] bg-white p-5 space-y-3 text-sm shadow-xs">
                            {request.records?.length > 0 && (
                                <>
                                    {request.documentType === 'CERTIFICATE' && (
                                        <p className="rounded-lg bg-[#F3F7FE] px-3 py-2 text-xs font-bold text-[#2D68C4]">
                                            {finalizedCount} of {request.records.length} semesters finalized
                                        </p>
                                    )}

                                    {request.records.map((sem) => (
                                        <details
                                            key={sem.semesterId}
                                            className="rounded-xl border border-[#E2EAF5]"
                                        >
                                            <summary className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5">
                                                <span className="font-bold text-ink">
                                                    {sem.semesterName}
                                                </span>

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
                                                                <td className="px-3 py-1.5 font-bold text-ink">
                                                                    {c.courseCode}
                                                                </td>
                                                                <td className="px-3 py-1.5 text-muted">
                                                                    {c.courseTitle}
                                                                </td>
                                                                <td className="px-3 py-1.5 text-muted">
                                                                    {c.credits}
                                                                </td>
                                                                <td className="px-3 py-1.5 font-bold text-ink">
                                                                    {c.grade}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            )}
                                        </details>
                                    ))}
                                </>
                            )}
                        </div>
                    </section>

                    {request.attachments.length > 0 && (
                        <section>
                            <p className="text-xs font-black uppercase tracking-wide text-muted">
                                Attachments
                            </p>

                            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {request.attachments.map((file) => (
                                    <div
                                        key={file.id}
                                        className="group flex items-center justify-between rounded-xl border border-[#E2EAF5] bg-white p-3 shadow-2xs transition-all hover:border-primary hover:bg-[#F8FAFC]"
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#BFD1EF] bg-[#F3F7FE] text-[#2D68C4]">
                                                <FileText size={16} />
                                            </div>

                                            <div className="truncate">
                                                <p
                                                    className="truncate text-xs font-bold text-ink"
                                                    title={file.fileName}
                                                >
                                                    {file.fileName}
                                                </p>
                                                <p className="text-[10px] font-medium text-muted uppercase tracking-wider">
                                                    {file.label || label(file.kind)}
                                                </p>
                                            </div>
                                        </div>

                                        <a
                                            href={`/api/applications/${request.id}/attachments/${file.id}/file`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-[#2D68C4] opacity-80 group-hover:opacity-100 hover:underline"
                                        >
                                            <span>View</span>
                                            <ExternalLink size={12} />
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>

                {/* Action panel */}
                <div className="order-2 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
                    <StageActionPanel
                        request={request}
                        onAction={handleAction}
                        overrides={{
                            APPROVE: {
                                label: 'Approve Application',
                                header: 'APPROVE APPLICATION',
                                description: '',
                            },
                            EDIT_REQUEST: { description: '' },
                            REJECT: { description: '' },
                        }}
                    />
                </div>
            </div>
        </StaffLayout>
    )
}