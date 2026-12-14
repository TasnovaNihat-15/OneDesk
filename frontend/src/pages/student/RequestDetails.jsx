import { AlertTriangle, ArrowLeft, Check, ExternalLink, FileText, Info, X } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import StudentPageShell from '../../components/student/StudentPageShell.jsx'
import StatusBadge from '../../components/student/StatusBadge.jsx'
import client from '../../services/api/client.js'
import { useApiData } from '../../hooks/useApiData.js'
import { STAGE_NAME, applicationToRequestRow } from '../../services/documentApplications.js'
import { formatDate, formatDateTime, label, tierLabel, toMoney } from '../../utils/applicationLabels.js'

const STEPS = ['Submitted', 'In Progress', 'Ready for Collection', 'Collected']

// Returns 'completed' | 'current' | 'rejected' | 'pending' for each step.
function stepStates(status) {
  return STEPS.map((_, index) => {
    if (status === 'REJECTED') return index < 1 ? 'completed' : index === 1 ? 'rejected' : 'pending'
    if (status === 'COLLECTED') return 'completed'
    const current = status === 'READY_FOR_COLLECTION' ? 2 : 1
    return index < current ? 'completed' : index === current ? 'current' : 'pending'
  })
}

// Entries that return null are internal (send-backs, system moves) and stay hidden from the student.
function timelineText(entry) {
  const stage = STAGE_NAME[entry.fromStage]
  switch (entry.type) {
    case 'SUBMIT':
      return 'You submitted your application'
    case 'RESUBMIT':
      return 'You resubmitted your application'
    case 'PAYMENT_VERIFIED':
      return 'Payment verified'
    case 'PAYMENT_FAILED':
      return 'Payment could not be verified automatically. An officer will check it manually'
    case 'APPROVE':
      return stage ? `${stage} approved your application` : 'Your application moved to the next stage'
    case 'EDIT_REQUEST':
      return stage ? `${stage} returned your application for correction` : 'Your application was returned for correction'
    case 'REJECT':
      return stage ? `${stage} rejected your application` : 'Your application was rejected'
    case 'COLLECTED':
      return 'Document collected'
    default:
      return null
  }
}

function StatusBar({ status }) {
  const states = stepStates(status)

  return (
    <section className="rounded-[24px] border border-[#E2EAF5] bg-white p-5 sm:p-6">
      <h2 className="text-lg font-black text-ink">Processing Progress</h2>
      <div className="mt-7 grid gap-0" style={{ gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))` }}>
        {STEPS.map((name, index) => {
          const state = states[index]
          return (
            <div key={name} className="min-w-0">
              <div className="flex items-center">
                <span
                  className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0 border-2 ${state === 'rejected'
                    ? 'bg-[#FFF0F0] border-[#D85B5B] text-[#B24747]'
                    : state === 'completed'
                      ? 'bg-primary border-primary text-white'
                      : state === 'current'
                        ? 'bg-white border-primary text-primary ring-4 ring-primary/10'
                        : 'bg-white border-[#DCE4EE] text-[#8B97A6]'
                    }`}
                >
                  {state === 'rejected' ? (
                    <X size={15} strokeWidth={3} />
                  ) : state === 'completed' ? (
                    <Check size={15} strokeWidth={3} />
                  ) : (
                    <span className="text-[11px] font-black">{index + 1}</span>
                  )}
                </span>
                {index < STEPS.length - 1 && (
                  <span
                    className={`h-[3px] flex-1 ${state === 'completed' ? 'bg-primary' : state === 'rejected' ? 'bg-[#F2CACA]' : 'bg-[#E3E9F1]'
                      }`}
                  />
                )}
              </div>
              <p
                className={`mt-2 pr-2 text-[11px] leading-4 font-extrabold ${state === 'rejected'
                  ? 'text-[#B24747]'
                  : state === 'current'
                    ? 'text-primary'
                    : state === 'completed'
                      ? 'text-ink'
                      : 'text-[#7F8B9A]'
                  }`}
              >
                {name}
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Detail({ title, children }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-[0.08em] font-bold text-[#8995A5]">{title}</p>
      <p className="mt-1 text-sm font-extrabold text-ink">{children || '—'}</p>
    </div>
  )
}

export default function RequestDetails() {
  const navigate = useNavigate()
  const { requestId } = useParams()
  const { data: request, loading, error } = useApiData(
    () => client.get(`/applications/${requestId}`).then((res) => res.data),
    [requestId],
  )

  if (loading || !request) {
    return (
      <StudentPageShell title={loading ? 'Loading…' : 'Request Not Found'}>
        {!loading && (
          <>
            <p className="mb-5 text-sm text-muted">
              {error?.response?.data?.message ?? 'The request you are trying to view could not be found.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/student/requests')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-white text-sm font-extrabold"
            >
              <ArrowLeft size={16} />
              Back to My Requests
            </button>
          </>
        )}
      </StudentPageShell>
    )
  }

  const row = applicationToRequestRow(request)
  const newestFirst = [...request.timeline].reverse()
  const lastEditRequest = newestFirst.find((entry) => entry.type === 'EDIT_REQUEST')
  const lastReject = newestFirst.find((entry) => entry.type === 'REJECT')
  const payment = request.payments.at(-1)
  const nominee = request.formData?.nominee
  const visibleTimeline = newestFirst.map((entry) => ({ entry, text: timelineText(entry) })).filter((item) => item.text)

  return (
    <StudentPageShell
      title="Request Details"
      description="View request information and track its current processing status."
    >
      <button
        type="button"
        onClick={() => navigate('/student/requests')}
        className="mb-5 inline-flex items-center gap-2 text-sm font-extrabold text-primary"
      >
        <ArrowLeft size={16} />
        Back to My Requests
      </button>

      <div className="space-y-5">
        <StatusBar status={request.status} />

        {request.status === 'EDIT_REQUESTED' && (
          <section className="rounded-[24px] bg-[#FFF8EC] border border-[#F2DFC1] p-5">
            <h3 className="text-sm font-black text-[#8B5B16]">Correction Requested</h3>
            <p className="mt-2 text-xs leading-6 text-[#7C6849]">
              {lastEditRequest?.remark || 'An officer has requested corrections in this application.'}
            </p>
            <button
              type="button"
              onClick={() => navigate(`/student/edit-request/${request.id}`)}
              className="mt-4 px-5 py-3 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-primary-dark"
            >
              Edit Application
            </button>
          </section>
        )}

        {request.status === 'REJECTED' && (
          <section className="rounded-2xl border border-[#F2CACA] bg-[#FFF7F7] px-4 py-3.5">
            <div className="flex items-start gap-3">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#B24747]" />
              <div>
                <p className="text-xs font-black text-[#A33E3E]">Application Rejected</p>
                <p className="mt-1 text-xs leading-5 text-[#7E5555]">
                  {lastReject?.remark || 'This application has been rejected.'}
                </p>
              </div>
            </div>
          </section>
        )}

        {request.status === 'READY_FOR_COLLECTION' && (
          <section className="rounded-[24px] bg-[#EAF8F0] border border-[#CDE8D9] p-5">
            <div className="flex items-start gap-3">
              <Info size={20} className="text-[#258357] mt-0.5" />
              <div>
                <h3 className="text-sm font-black text-[#276D4C]">Ready for Collection</h3>
                <p className="mt-2 text-xs leading-6 text-[#4E7663]">
                  Processing is complete. Please collect the document from the designated university delivery counter during office hours.
                </p>
              </div>
            </div>
          </section>
        )}

        <section className="rounded-[24px] border border-[#E2EAF5] bg-white overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-[#EDF1F6] flex items-start gap-4">
            <span className="w-12 h-12 rounded-2xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <FileText size={22} />
            </span>
            <div>
              <p className="text-xs font-black uppercase tracking-[0.14em] text-primary">{request.applicationNo}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-black text-ink">{label(request.documentType)}</h2>
                <StatusBadge status={row.status} />
              </div>
              <p className="mt-2 text-sm text-muted">Applied on {formatDate(request.submittedAt)}</p>
            </div>
          </div>

          <div className="p-5 sm:p-6 grid sm:grid-cols-2 gap-x-8 gap-y-6">
            <Detail title="Current Stage">{row.currentStage}</Detail>
            <Detail title="Delivery Type">{tierLabel(request.serviceTier)}</Detail>
            {request.expectedDeliveryDate && (
              <Detail title="Expected Delivery Date">
                {request.status === 'COLLECTED' ? 'Completed' : formatDate(request.expectedDeliveryDate)}
              </Detail>
            )}
            {request.semesters.length > 0 ? (
              <Detail title="Semesters">{request.semesters.map((s) => s.name).join(', ')}</Detail>
            ) : (
              <Detail title="Copies">{request.copies}</Detail>
            )}
            {payment && (
              <Detail title="Payment">
                {toMoney(payment.amount)} · {label(payment.method)} · {label(payment.verificationStatus)}
              </Detail>
            )}
            {nominee && <Detail title="Nominee">{nominee.name}</Detail>}
            {request.formData?.additionalDetails && (
              <Detail title="Additional Details">{request.formData.additionalDetails}</Detail>
            )}
          </div>
        </section>

        {request.attachments.length > 0 && (
          <section className="rounded-[24px] border border-[#E2EAF5] bg-white p-5 sm:p-6">
            <h2 className="text-lg font-black text-ink">Attachments</h2>
            <div className="mt-4 grid sm:grid-cols-2 gap-2.5">
              {request.attachments.map((file) => (
                <div key={file.id} className="flex items-center justify-between rounded-xl border border-[#E2EAF5] p-3">
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-xs font-bold text-ink" title={file.fileName}>{file.fileName}</p>
                    <p className="text-[10px] font-medium text-muted uppercase tracking-wider">{file.label}</p>
                  </div>
                  <a
                    href={`/api/applications/${request.id}/attachments/${file.id}/file`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-[#2D68C4] hover:underline"
                  >
                    View <ExternalLink size={12} />
                  </a>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-[24px] border border-[#E2EAF5] bg-white p-5 sm:p-6">
          <h2 className="text-lg font-black text-ink">Activity</h2>
          <ol className="mt-4 space-y-4">
            {visibleTimeline.map(({ entry, text }) => (
              <li key={entry.id} className="border-l-2 border-[#DCE6F5] pl-4">
                <p className="text-sm font-bold text-ink">{text}</p>
                {entry.remark && <p className="mt-1 text-xs leading-5 text-muted">{entry.remark}</p>}
                <p className="mt-1 text-[11px] text-[#8793A3]">{formatDateTime(entry.createdAt)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </StudentPageShell>
  )
}
