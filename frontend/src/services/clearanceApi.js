import client from './api/client'
import { getClearanceOfficeByKey } from './clearanceConfig.js'
import { getCurrentStaffUser } from './session.js'


export const applyForClearance = () => client.post('/clearance').then((res) => res.data)
export const getMyClearances = () => client.get('/clearance/mine').then((res) => res.data)
export const getClearanceQueue = () => client.get('/clearance/queue').then((res) => res.data)
export const getClearanceHistory = () => client.get('/clearance/history').then((res) => res.data)
export const getClearance = (id) => client.get(`/clearance/${id}`).then((res) => res.data)
export const actOnClearanceTask = (taskId, payload) =>
  client.post(`/clearance/tasks/${taskId}/actions`, payload).then((res) => res.data)
export const resubmitClearance = (id, remark) =>
  client.patch(`/clearance/${id}`, remark ? { remark } : {}).then((res) => res.data)

// The server's message when it sent one ("You already have an active clearance application").
export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) return err.response.data.message
  if (err?.request && !err?.response) return 'Could not reach the server.'
  return fallback
}

// ---------------------------------------------------------------------
// Offices: backend enum -> the labels kept in clearanceConfig.js
// ---------------------------------------------------------------------
const OFFICE_KEY = {
  LIBRARY: 'library',
  PROVOST_HALL: 'hall-provost',
  STUDENT_WELFARE: 'student-guidance',
  TREASURER: 'student-union',
  MEDICAL: 'medical-centre',
  PROCTOR: 'store',
  DEPARTMENT: 'department',
}

export function officeInfo(office) {
  return getClearanceOfficeByKey(OFFICE_KEY[office])
}

export function officeName(office) {
  return officeInfo(office)?.name || office
}

// ---------------------------------------------------------------------
// Status vocabulary used by the existing staff UI (badge, labels)
// ---------------------------------------------------------------------
export function uiStatus(task) {
  if (!task) return 'locked'
  switch (task.status) {
    case 'PENDING':
      return 'pending'
    case 'HEAD_PENDING':
      return task.finding === 'DUE' ? 'due' : 'head-pending'
    case 'CLEARED':
      return 'no-due'
    case 'SENT_BACK':
      return 'head-rejected'
    case 'EDIT_REQUESTED':
      return 'edit-requested'
    case 'REJECTED':
      return 'rejected'
    default:
      return 'pending'
  }
}

const APPLICATION_STATUS_LABEL = {
  IN_PROGRESS: 'In Progress',
  EDIT_REQUESTED: 'Edit Requested',
  REJECTED: 'Rejected',
  CLEARED: 'Cleared',
}
export const applicationStatusLabel = (status) => APPLICATION_STATUS_LABEL[status] || status || '—'

// ---------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------
export function formatDate(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatMoney(value) {
  if (value == null || value === '') return ''
  return `৳${Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })}`
}

// The server stores a finding at the start of the log remark: "NO_DUE", "NO_DUE | note",
// or "DUE (150): reason | note". Turn it into readable text.
export function formatFindingRemark(remark = '') {
  const [head, ...rest] = String(remark || '').split(' | ')
  const note = rest.join(' | ')
  let text = head
  if (head.startsWith('NO_DUE')) {
    text = 'No outstanding due'
  } else {
    const match = head.match(/^DUE \(([\d.]+)\): ([\s\S]*)$/)
    if (match) text = `Due of ${formatMoney(match[1])}: ${match[2]}`
  }
  return note ? `${text}. ${note}` : text
}

// ---------------------------------------------------------------------
// Staff list rows and links
// ---------------------------------------------------------------------
// A queue item (one task) as a table row.
export function toRow(item) {
  return {
    key: item.id,
    clearanceId: item.clearanceId,
    clearanceNo: item.clearanceNo,
    studentName: item.student?.name || '—',
    studentId: item.student?.loginId || '—',
    session: item.student?.session || '—',
    departmentCode: item.student?.departmentCode || '—',
    submittedAt: formatDate(item.submittedAt),
    status: uiStatus(item),
  }
}

// The Department Head uses the /staff/dept-head/* routes; everyone else /staff/clearance/*.
function isDeptHead() {
  return getCurrentStaffUser()?.role === 'dept-head'
}

export function clearanceListPath() {
  return isDeptHead() ? '/staff/dept-head/clearance' : '/staff/clearance/applications'
}

export function clearanceDetailsPath(clearanceId) {
  return `${clearanceListPath()}/${clearanceId}`
}

// ---------------------------------------------------------------------
// History and activity log adapters
// ---------------------------------------------------------------------
// Category names used by the history page filter.
export function historyCategory(entry) {
  switch (entry.type) {
    case 'FINDING_RECORDED':
      return entry.finding === 'DUE' ? 'Due' : 'Approved' // officer "Not Due"
    case 'APPROVE':
      return 'Approved'
    case 'SEND_BACK':
      return 'Sent Back'
    case 'REJECT':
      return 'Rejected'
    case 'EDIT_REQUEST':
      return 'Edit Requested'
    default:
      return entry.type
  }
}

const ACTIVITY_LABEL = {
  SUBMIT: 'Application Submitted',
  RESUBMIT: 'Resubmitted',
  APPROVE: 'Approved',
  SEND_BACK: 'Sent Back',
  REJECT: 'Rejected',
  EDIT_REQUEST: 'Edit Requested',
  STAGE_CHANGED: 'Department Review Unlocked',
}

// Backend timeline -> the entry shape RequestActivityLog already renders.
export function timelineToActivities(timeline = []) {
  return timeline.map((entry) => {
    const isStudentEvent = entry.type === 'SUBMIT' || entry.type === 'RESUBMIT'
    const isSystem = entry.type === 'STAGE_CHANGED'
    const info = officeInfo(entry.office)
    let action = ACTIVITY_LABEL[entry.type] || entry.type
    let remarks = entry.remark
    if (entry.type === 'FINDING_RECORDED') {
      action = String(entry.remark || '').startsWith('DUE') ? 'Due' : 'No Due Recommended'
      remarks = formatFindingRemark(entry.remark)
    }
    return {
      id: entry.id,
      stage: info ? `${info.name} Review` : 'Clearance Workflow',
      office: info?.office || 'OneDesk Clearance Workflow',
      action,
      officerName: entry.actorName,
      designation: isStudentEvent ? 'Student Submission' : isSystem ? 'System Workflow' : entry.actorDesignation,
      timestamp: entry.createdAt,
      remarks,
    }
  })
}

// ---------------------------------------------------------------------
// Student side: clearance shown inside My Requests and Action Required
// ---------------------------------------------------------------------
// Status words from the StatusBadge vocabulary.
export function studentStatusLabel(application) {
  switch (application.status) {
    case 'EDIT_REQUESTED':
      return 'Action Required'
    case 'REJECTED':
      return 'Rejected'
    case 'CLEARED':
      return 'Cleared'
    default:
      return 'In Progress'
  }
}

export function studentStageLabel(application) {
  const tasks = application.tasks || []
  const central = tasks.filter((task) => task.office !== 'DEPARTMENT')
  switch (application.status) {
    case 'CLEARED':
      return 'Clearance Completed'
    case 'REJECTED':
      return 'Rejected'
    case 'EDIT_REQUESTED': {
      const count = tasks.filter((task) => task.status === 'EDIT_REQUESTED').length
      return `Correction needed (${count} office${count === 1 ? '' : 's'})`
    }
    default:
      return application.departmentUnlocked
        ? 'Department Review'
        : `Central Offices (${central.filter((task) => task.status === 'CLEARED').length}/${central.length} cleared)`
  }
}

// A clearance application as a row in the student's request lists.
export function clearanceToRequestRow(application) {
  return {
    key: `clearance-${application.id}`,
    id: application.clearanceNo,
    documentType: 'Clearance',
    submittedAt: formatDate(application.submittedAt),
    applyDate: formatDate(application.submittedAt),
    status: studentStatusLabel(application),
    currentStage: studentStageLabel(application),
    expectedDeliveryDate: null,
    detailsPath: `/student/requests/clearance/${application.id}`,
  }
}

// What the student sees in the activity list: their own submissions and each office's
// final decisions. Officers' findings and send-backs are internal and stay hidden.
const STUDENT_VISIBLE = new Set(['SUBMIT', 'RESUBMIT', 'APPROVE', 'EDIT_REQUEST', 'REJECT', 'STAGE_CHANGED'])

export function studentTimeline(timeline = []) {
  return timeline
    .filter((entry) => STUDENT_VISIBLE.has(entry.type))
    .map((entry) => {
      const office = entry.office ? officeName(entry.office) : ''
      let text
      switch (entry.type) {
        case 'SUBMIT':
          text = 'You submitted your clearance application'
          break
        case 'RESUBMIT':
          text = 'You resubmitted your application'
          break
        case 'APPROVE':
          text = `${office} cleared your application`
          break
        case 'EDIT_REQUEST':
          text = `${office} returned your application for correction`
          break
        case 'REJECT':
          text = `${office} rejected your application`
          break
        default:
          text = 'All central offices cleared. Department review started'
      }
      return { id: entry.id, text, remark: entry.type === 'APPROVE' ? '' : entry.remark, createdAt: entry.createdAt }
    })
}
