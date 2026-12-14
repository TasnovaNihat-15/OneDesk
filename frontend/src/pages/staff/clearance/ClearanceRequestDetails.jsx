import { ArrowLeft } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import RequestActivityLog from '../../../components/staff/RequestActivityLog.jsx'
import ClearanceActionPanel from '../../../components/staff/clearance/ClearanceActionPanel.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'
import { getClearanceOfficeByRole } from '../../../services/clearanceConfig.js'
import {
  actOnClearanceTask,
  applicationStatusLabel,
  clearanceListPath,
  errorMessage,
  formatDate,
  formatMoney,
  getClearance,
  timelineToActivities,
  uiStatus,
} from '../../../services/clearanceApi.js'
import { useApiData } from '../../../hooks/useApiData.js'

const OFFICER_STATUS_LABELS = {
  pending: 'Pending Review',
  'head-pending': 'Awaiting Head Approval',
  'no-due': 'Approved',
  due: 'Awaiting Head Review',
  'edit-requested': 'Returned to Student',
  'head-rejected': 'Returned for Review',
  rejected: 'Rejected',
  locked: 'Locked',
}

const HEAD_STATUS_LABELS = {
  ...OFFICER_STATUS_LABELS,
  pending: 'Waiting for the Officer',
  'head-pending': 'Awaiting Your Approval',
  due: 'Pending Review',
  'head-rejected': 'Sent Back to the Officer',
}

function formatStageStatus(status, isHead) {
  const labels = isHead ? HEAD_STATUS_LABELS : OFFICER_STATUS_LABELS
  return labels[status] || 'Pending Review'
}


function FindingBlock({ unit, title, showForwardedMessage = false }) {
  const isDue = unit.finding === 'DUE'
  const date = formatDate(unit.officerActedAt)

  return (
    <div className="mt-5 rounded-xl border border-[#E3EAF4] bg-[#FAFCFF] p-4 text-sm">
      {title && (
  <p className="text-xs font-bold uppercase tracking-wide text-muted">
    {title}
    {date && ` • ${date}`}
  </p>
)}

      <p className="mt-2 font-black text-ink">
        {isDue ? `Due recorded: ${formatMoney(unit.dueAmount)}` : 'No outstanding due'}
      </p>

      {isDue && unit.dueReason && (
        <p className="mt-1 leading-6 text-ink">{unit.dueReason}</p>
      )}

      {unit.officerRemark && (
        <p className="mt-1 leading-6 text-muted">Note: {unit.officerRemark}</p>
      )}

      {showForwardedMessage && (
        <p className="mt-3 text-sm font-semibold text-muted">
          The application is now forwarded to the office head.
        </p>
      )}
    </div>
  )
}


function OwnOfficeReview({ unit, office, officeLabel, isHead }) {
  return (
    <div className="rounded-2xl border border-[#DDE6F2] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.14em] text-ink">
            {isHead ? 'Stage' : 'Office'}
          </p>
          <h2 className="mt-1 text-lg font-black text-ink">
            {officeLabel || office?.name || 'Clearance Office'}
          </h2>
        </div>
        <span className="text-sm font-black text-ink">
          {formatStageStatus(uiStatus(unit), isHead)}
        </span>
      </div>

      {unit?.officerActedAt && (
        <FindingBlock
            unit={unit}
           title={isHead ? '' : 'Recorded Finding'}
             showForwardedMessage={!isHead && unit.status === 'HEAD_PENDING'}
         />
        )}
    </div>
  )
}

export default function ClearanceRequestDetails() {
  const { requestId } = useParams()
  const { data: detail, loading, error, reload } = useApiData(() => getClearance(requestId), [requestId])

  const staffUser = getCurrentStaffUser()
  const myOffice = getClearanceOfficeByRole(staffUser?.role)
  const isHead = myOffice?.level === 'head'
  const viewer = detail?.viewer
  const unit = detail?.tasks?.find((task) => task.id === viewer?.taskId)
  const officeLabel =
    myOffice?.key === 'department' && detail
      ? `${detail.student.departmentCode || 'Department'} Department`
      : null
      const stageStatus = unit ? uiStatus(unit) : ''


const hideActionPanel =
  stageStatus === 'edit-requested' ||
  (!isHead && stageStatus === 'head-pending') ||
  (isHead && unit?.status === 'SENT_BACK') ||
  (isHead && ['no-due', 'rejected'].includes(stageStatus))


  // The activity log component wants the older request-like shape.
  const activityRequest = useMemo(
    () =>
      detail
        ? {
            id: detail.clearanceNo,
            documentType: 'Clearance',
            studentName: detail.student.name,
            activityLog: timelineToActivities(detail.timeline),
          }
        : null,
    [detail],
  )

  // The server decides what this person may do; after an action, load the page again.
  async function handleAction(payload) {
    await actOnClearanceTask(viewer.taskId, payload)
    reload()
  }

  if (loading && !detail) {
    return (
      <StaffLayout title="Clearance Application Details" description="">
        <p className="mt-6 text-sm font-bold text-muted">Loading...</p>
      </StaffLayout>
    )
  }

  if (!detail) {
    const notFound = error?.response?.status === 404
    return (
      <StaffLayout
        title={notFound ? 'Application Not Found' : 'Could Not Load Application'}
        description={
          notFound
            ? 'The clearance request could not be found or is not available to this account.'
            : errorMessage(error, 'Please try again.')
        }
      >
        <Link
          to={clearanceListPath()}
          className="mt-6 inline-flex items-center gap-2 text-sm font-extrabold text-primary"
        >
          <ArrowLeft size={16} /> Back to Clearance Applications
        </Link>
      </StaffLayout>
    )
  }

  const student = detail.student

  return (
    <StaffLayout title="Clearance Application Details" description="">
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={clearanceListPath()}
          className="inline-flex items-center gap-2 text-sm font-extrabold text-primary"
        >
          <ArrowLeft size={16} /> Back to Clearance Applications
        </Link>
        {isHead && <RequestActivityLog request={activityRequest} clearanceOfficeFilter={myOffice?.office || ''} />}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        {/* Left column: this office's review and the action panel */}
        <div className="space-y-5">
          {unit && <OwnOfficeReview unit={unit} office={myOffice} officeLabel={officeLabel} isHead={isHead} />}

          {unit?.status === 'SENT_BACK' && (
            <section className="rounded-2xl border border-[#E5A9A9] bg-[#FFF8F8] p-5">
              <p className="text-xs font-black uppercase tracking-[0.12em] text-[#B33D3D]">
                Returned by Office Head
              </p>
              <p className="mt-2 text-sm font-bold leading-6 text-ink">
                {unit.headRemark || 'The Office Head returned this application for further review.'}
              </p>
            </section>
          )}

          {unit?.status === 'EDIT_REQUESTED' && (
            <section className="rounded-2xl border border-[#E5C98A] bg-[#FFFBF2] p-5">
              <p className="text-xs font-black uppercase tracking-[0.12em] text-[#A26613]">
                Returned to the student for correction
              </p>
              <p className="mt-2 text-sm font-bold leading-6 text-ink">{unit.headRemark}</p>
            </section>
          )}

          {unit?.status === 'REJECTED' && (
            <section className="rounded-2xl border border-[#E5A9A9] bg-[#FFF8F8] p-5">
              <p className="text-xs font-black uppercase tracking-[0.12em] text-[#B33D3D]">Rejected</p>
              <p className="mt-2 text-sm font-bold leading-6 text-ink">{unit.headRemark}</p>
            </section>
          )}

          

{viewer?.taskId && !hideActionPanel && (
  <section className="rounded-2xl border border-[#DDE6F2] bg-white p-6">
    <h2 className="text-lg font-black text-ink">
      {myOffice?.designation || 'Clearance Office'}
    </h2>
    <div className="mt-5">
      <ClearanceActionPanel viewer={viewer} onAction={handleAction} />
    </div>
  </section>
)}


        </div>

        {/* Right column: request summary and academic information */}
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5">
            <h3 className="text-xs font-black uppercase tracking-[0.12em] text-muted">
              Request Details & Summary
            </h3>
            <div className="mt-4 rounded-2xl border border-[#E4EAF3] bg-[#FAFCFF] p-4">
              <p className="text-sm text-muted">
                ID: <span className="font-black text-ink">{detail.clearanceNo}</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                Applicant: <span className="font-black text-ink">{student.name}</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                {student.loginId} • {student.departmentName}
              </p>
              <p className="mt-1 text-sm text-muted">
                Submitted: <span className="font-black text-ink">{formatDate(detail.submittedAt) || '—'}</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                Status: <span className="font-black text-ink">{applicationStatusLabel(detail.status)}</span> |
                Stage:{' '}
                <span className="font-black text-ink">{formatStageStatus(uiStatus(unit), isHead)}</span>
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5">
            <h3 className="text-xs font-black uppercase tracking-[0.12em] text-muted">
              Academic Information
            </h3>
            <div className="mt-4 rounded-2xl border border-[#E4EAF3] bg-[#FAFCFF] p-4">
              <p className="text-sm text-muted">
                Registration: <span className="font-black text-ink">{student.loginId}</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                Department: <span className="font-black text-ink">{student.departmentName}</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                Session: <span className="font-black text-ink">{student.session || '—'}</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                Degree: <span className="font-black text-ink">{student.degree || '—'}</span>
              </p>
            </div>
          </section>
        </div>
      </div>
    </StaffLayout>
  )
}
