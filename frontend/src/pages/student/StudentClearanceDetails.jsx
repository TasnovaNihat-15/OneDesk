import { AlertCircle, ArrowLeft, CheckCircle2, Clock3, Lock, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import StudentPageShell from '../../components/student/StudentPageShell.jsx'
import {
  applicationStatusLabel,
  errorMessage,
  formatDate,
  formatDateTime,
  formatMoney,
  getClearance,
  officeName,
  resubmitClearance,
  studentTimeline,
} from '../../services/clearanceApi.js'
import { useApiData } from '../../hooks/useApiData.js'

// What a student sees for each office. Officer and head review both read "Under review".
const TASK_LABEL = {
  PENDING: 'Under review',
  HEAD_PENDING: 'Under review',
  SENT_BACK: 'Under review',
  CLEARED: 'Cleared',
  EDIT_REQUESTED: 'Correction needed',
  REJECTED: 'Rejected',
}

function TaskIcon({ status }) {
  if (status === 'CLEARED') return <CheckCircle2 size={18} className="text-[#287947]" />
  if (status === 'EDIT_REQUESTED') return <AlertCircle size={18} className="text-[#A26613]" />
  if (status === 'REJECTED') return <XCircle size={18} className="text-[#B33D3D]" />
  return <Clock3 size={18} className="text-[#6D7A8A]" />
}

function OfficeRow({ task }) {
  const needsCorrection = task.status === 'EDIT_REQUESTED'
  return (
    <div className="rounded-xl border border-[#E3EAF4] bg-[#FAFCFF] p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <TaskIcon status={task.status} />
          <p className="text-sm font-extrabold text-ink">{officeName(task.office)}</p>
        </div>
        <p className="text-sm font-black text-ink">{TASK_LABEL[task.status] || task.status}</p>
      </div>

      {needsCorrection && (
        <div className="mt-3 rounded-lg border border-[#E5C98A] bg-[#FFFBF2] p-3 text-sm">
          {task.finding === 'DUE' && (
            <p className="font-black text-ink">
              Outstanding due: {formatMoney(task.dueAmount)}
              {task.dueReason ? ` — ${task.dueReason}` : ''}
            </p>
          )}
          {task.headRemark && <p className="mt-1 leading-6 text-ink">{task.headRemark}</p>}
        </div>
      )}
      {task.status === 'REJECTED' && task.headRemark && (
        <p className="mt-3 text-sm leading-6 text-[#B33D3D]">{task.headRemark}</p>
      )}
    </div>
  )
}

// One clearance application: progress by office, what to fix if it was returned, and Resubmit.
export default function StudentClearanceDetails() {
  const { id } = useParams()
  const { data: detail, loading, error, reload } = useApiData(() => getClearance(id), [id])
  const [remark, setRemark] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  async function handleResubmit() {
    setBusy(true)
    setActionError('')
    try {
      await resubmitClearance(detail.id, remark.trim())
      setRemark('')
      reload()
    } catch (err) {
      setActionError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const shell = (children) => (
    <StudentPageShell title="Clearance Application">
      <Link to="/student/requests" className="mb-5 inline-flex items-center gap-2 text-sm font-extrabold text-primary">
        <ArrowLeft size={16} /> Back to My Requests
      </Link>
      {children}
    </StudentPageShell>
  )

  if (loading && !detail) return shell(<p className="text-sm font-bold text-muted">Loading...</p>)
  if (!detail) {
    return shell(
      <p className="text-sm font-bold text-red-600">
        {error?.response?.status === 404
          ? 'This clearance application could not be found.'
          : errorMessage(error, 'Could not load this application.')}
      </p>,
    )
  }

  const phaseOne = detail.tasks.filter((task) => task.office !== 'DEPARTMENT')
  const department = detail.tasks.find((task) => task.office === 'DEPARTMENT')
  const returned = detail.tasks.filter((task) => task.status === 'EDIT_REQUESTED')
  const timeline = studentTimeline(detail.timeline)

  return shell(
    <div className="max-w-[860px] space-y-5">
      <section className="rounded-[16px] border border-[#E2EAF5] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#8A96A5]">University Clearance</p>
              <h2 className="text-lg font-black text-ink">{detail.clearanceNo}</h2>
              <p className="text-xs text-muted">Submitted {formatDate(detail.submittedAt)}</p>
            </div>
          </div>
          <span className="text-sm font-black text-ink">{applicationStatusLabel(detail.status)}</span>
        </div>

        {detail.status === 'CLEARED' && (
          <p className="mt-4 rounded-xl border border-[#BFE5CD] bg-[#ECF8F0] p-4 text-sm font-bold leading-6 text-[#287947]">
            Your clearance is approved. You can now apply for a Certificate.
          </p>
        )}
        {detail.status === 'REJECTED' && (
          <p className="mt-4 rounded-xl border border-[#E5A9A9] bg-[#FFF8F8] p-4 text-sm font-bold leading-6 text-[#B33D3D]">
            Your clearance application was rejected. You can apply again when you start a Certificate application.
          </p>
        )}
      </section>

      {detail.viewer.actions.includes('RESUBMIT') && (
        <section className="rounded-[16px] border border-[#E5C98A] bg-[#FFFBF2] p-5 sm:p-6">
          
<h2 className="text-lg font-black text-ink">Please take action</h2>
<p className="mt-1 text-sm leading-6 text-muted">
  {returned.length === 1
    ? 'One office has sent your application back.'
    : `${returned.length} offices have sent your application back.`}
  {' '}Please check the note below and make the necessary changes before submitting again.
</p>

          <textarea
            value={remark}
            onChange={(event) => setRemark(event.target.value)}
            rows="3"
            placeholder="Add a note for the office (optional)"
            className="mt-4 w-full rounded-xl border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#2D68C4]/20"
          />
          {actionError && <p className="mt-2 text-sm font-bold text-red-600">{actionError}</p>}
          <button
            type="button"
            onClick={handleResubmit}
            disabled={busy}
            className="mt-4 rounded-xl bg-primary px-5 py-3 text-sm font-extrabold text-white disabled:opacity-60"
          >
            {busy ? 'Resubmitting...' : 'Resubmit Application'}
          </button>
        </section>
      )}

      <section className="rounded-[16px] border border-[#E2EAF5] bg-white p-5 sm:p-6">
        <h2 className="text-lg font-black text-ink">Central offices</h2>
        <div className="mt-4 space-y-3">
          {phaseOne.map((task) => (
            <OfficeRow key={task.id} task={task} />
          ))}
        </div>

        <h2 className="mt-7 text-lg font-black text-ink">Department</h2>
        <div className="mt-4">
          {department ? (
            <OfficeRow task={department} />
          ) : (
            <div className="rounded-xl border border-dashed border-[#D9E3F0] bg-[#FAFCFF] p-4 text-sm text-muted">
  Currently unavailable. Department review will occur after all central offices have cleared it.
</div>
          )}
        </div>
      </section>

      {timeline.length > 0 && (
        <section className="rounded-[16px] border border-[#E2EAF5] bg-white p-5 sm:p-6">
          <h2 className="text-lg font-black text-ink">Activity</h2>
          <ol className="mt-4 space-y-3">
            {timeline.map((entry) => (
              <li key={entry.id} className="border-l-2 border-[#D7E3F5] pl-4">
                <p className="text-sm font-bold text-ink">{entry.text}</p>
                {entry.remark && <p className="mt-0.5 text-sm leading-6 text-muted">{entry.remark}</p>}
                <p className="mt-0.5 text-xs text-[#8A96A5]">{formatDateTime(entry.createdAt)}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>,
  )
}
