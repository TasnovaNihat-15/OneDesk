import { clearanceAuthorities, mockStudent } from '../data/mockData.js'
import { getCurrentStaffUser } from './mockAuth.js'
import { createRequestActivityEntry } from './requestActivity.js'
import { getMockRequests } from './mockRequestStore.js'
import { applySuperAdminOverride } from './superAdminOverrides.js'
import {
  DEPARTMENT_CLEARANCE_OFFICE,
  PARALLEL_CLEARANCE_OFFICES,
  getClearanceOfficeByRole,
} from './clearanceConfig.js'

const STUDENT_REQUESTS_KEY = 'onedesk_demo_requests'
const CLEARANCE_OVERRIDES_KEY = 'onedesk_clearance_actions'

const KEY_ALIASES = {
  'student-affairs': 'student-union',
  'proctor-hall': 'hall-provost',
}

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function readObject(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

function normalizeUnitStatus(value, fallback = 'pending') {
  const status = String(value || '').trim().toLowerCase()
  if (status === 'cleared' || status === 'approved' || status === 'no due') return 'no-due'
  if (status === 'returned') return 'edit-requested'
  if (
    [
      'pending',
      'locked',
      'head-pending',
      'head-rejected',
      'no-due',
      'due',
      'edit-requested',
    ].includes(status)
  ) return status
  return fallback
}

function clearanceDefinitions() {
  const byKey = new Map(clearanceAuthorities.map((item) => [item.key, item]))
  return [...PARALLEL_CLEARANCE_OFFICES, DEPARTMENT_CLEARANCE_OFFICE].map((office) => ({
    ...byKey.get(office.key),
    ...office,
    phase: office.key === 'department' ? 'final' : 'parallel',
  }))
}

function normalizeUnits(request) {
  const rawUnits = Array.isArray(request.clearanceUnits) ? request.clearanceUnits : []
  const migrated = rawUnits.map((unit) => ({
    ...unit,
    key: KEY_ALIASES[unit.key] || unit.key,
  }))
  const byKey = new Map(migrated.map((unit) => [unit.key, unit]))

  let units = clearanceDefinitions().map((definition) => {
    const existing = byKey.get(definition.key)
    const fallback = definition.phase === 'final' ? 'locked' : 'pending'
    return {
      ...definition,
      ...existing,
      key: definition.key,
      name: definition.name,
      role: definition.designation || definition.role,
      phase: definition.phase,
      status: normalizeUnitStatus(existing?.status, fallback),
      updatedAt: existing?.updatedAt || '',
      officerName: existing?.officerName || '',
      officerId: existing?.officerId || '',
      designation: existing?.designation || definition.designation || '',
      remarks: existing?.remarks || '',
      dueReason: existing?.dueReason || '',
      headUpdatedAt: existing?.headUpdatedAt || '',
      headName: existing?.headName || '',
      headId: existing?.headId || '',
      headDesignation: existing?.headDesignation || definition.headDesignation || '',
      headRemarks: existing?.headRemarks || '',
    }
  })

  const parallelComplete = units
    .filter((unit) => unit.phase === 'parallel')
    .every((unit) => unit.status === 'no-due')

  units = units.map((unit) => {
    if (unit.phase !== 'final') return unit
    if (['no-due', 'due', 'edit-requested', 'head-pending', 'head-rejected'].includes(unit.status)) return unit
    return { ...unit, status: parallelComplete ? 'pending' : 'locked' }
  })

  return units
}

function workflowState(units) {
  const parallel = units.filter((unit) => unit.phase === 'parallel')
  const department = units.find((unit) => unit.phase === 'final')
  const parallelNoDue = parallel.filter((unit) => unit.status === 'no-due').length
  const parallelComplete = parallel.length > 0 && parallelNoDue === parallel.length
  const fullyCleared = parallelComplete && department?.status === 'no-due'
  const hasDue = units.some((unit) => unit.status === 'due')
  const hasEditRequest = units.some((unit) => unit.status === 'edit-requested')
  const hasHeadPending = units.some((unit) => unit.status === 'head-pending')
  const hasHeadRejected = units.some((unit) => unit.status === 'head-rejected')
  const departmentOfficerComplete = ['head-pending', 'no-due'].includes(department?.status)
  const departmentHeadPending = department?.status === 'head-pending'

  return {
    parallelNoDue,
    parallelTotal: parallel.length,
    parallelComplete,
    fullyCleared,
    hasDue,
    hasEditRequest,
    hasHeadPending,
    hasHeadRejected,
    departmentOfficerComplete,
    departmentHeadPending,
    department,
  }
}

function buildStages(state) {
  return [
    { key: 'submitted', name: 'Submitted', role: 'Student', status: 'completed' },
    {
      key: 'parallel-clearance',
      name: 'Parallel Clearance Review',
      role: 'Six Clearance Offices + Office Heads',
      status: state.parallelComplete ? 'completed' : 'current',
    },
    {
      key: 'department-officer-clearance',
      name: 'Departmental Clearance Review',
      role: 'Departmental Clearance Officer',
      status: state.departmentOfficerComplete
        ? 'completed'
        : state.parallelComplete
          ? 'current'
          : 'pending',
    },
    {
      key: 'department-head-clearance',
      name: 'Department Head Approval',
      role: 'Department Head',
      status: state.fullyCleared
        ? 'completed'
        : state.departmentHeadPending
          ? 'current'
          : 'pending',
    },
    {
      key: 'clearance-completed',
      name: 'Clearance Completed',
      role: 'University Clearance System',
      status: state.fullyCleared ? 'completed' : 'pending',
    },
  ]
}

function initialActivity(request) {
  return createRequestActivityEntry({
    requestId: request.id,
    stage: 'Clearance Submission',
    office: 'OneDesk Clearance Workflow',
    action: 'Application Submitted',
    designation: 'Student Submission',
    fromOffice: 'Student',
    toOffice: 'Six Parallel Clearance Offices',
    remarks: 'Clearance application submitted and made available to the six initial clearance offices.',
    timestamp: request.submittedAtISO || request.submittedAt || new Date().toISOString(),
  })
}

function normalizeClearanceRequest(request) {
  const units = normalizeUnits(request)
  const state = workflowState(units)
  const data = request.applicationData || {}
  const existingActivities = Array.isArray(request.activityLog) ? request.activityLog : []

  let status = request.status || 'In Progress'
  const superAdminRejected = request.superAdminClearanceStatus === 'Rejected'
  if (superAdminRejected) status = 'Rejected'
  else if (state.fullyCleared) status = 'Cleared'
  else if (state.hasEditRequest) status = 'Action Required'
  else if (state.hasDue) status = 'Due Exists'
  else status = 'In Progress'

  return {
    ...request,
    studentId: request.studentId || data.registrationNumber || mockStudent.id,
    studentName: data.name || request.studentName || mockStudent.name,
    departmentCode: data.departmentCode || request.departmentCode || mockStudent.departmentCode,
    department: data.department || request.department || mockStudent.department,
    school: data.school || request.school || mockStudent.school,
    email: data.email || request.email || mockStudent.email,
    phone: data.phone || request.phone || mockStudent.phone,
    permanentAddress: data.permanentAddress || request.permanentAddress || mockStudent.permanentAddress,
    clearanceUnits: units,
    status,
    currentStage: superAdminRejected
      ? 'Rejected'
      : state.fullyCleared
        ? 'Clearance Completed'
        : state.departmentHeadPending
          ? 'Department Head Approval'
          : state.parallelComplete
            ? 'Departmental Clearance Review'
            : 'Office Clearance Review',
    stages: buildStages(state),
    activityLog: existingActivities.length ? existingActivities : [initialActivity(request)],
    clearanceProgress: state,
  }
}

function applyOverride(request, overrides) {
  return overrides[request.id] ? { ...request, ...overrides[request.id] } : request
}

function sortNewestFirst(a, b) {
  const aTime = Date.parse(a.submittedAtISO || a.submittedAt || '') || 0
  const bTime = Date.parse(b.submittedAtISO || b.submittedAt || '') || 0
  return bTime - aTime
}

export function getClearanceRequests() {
  const overrides = readObject(CLEARANCE_OVERRIDES_KEY)
  const currentStaff = getCurrentStaffUser()
  const currentOffice = getClearanceOfficeByRole(currentStaff?.role)

  let requests = getMockRequests()
    .filter((request) => request.documentType === 'Clearance')
    .filter((request) => request.verificationStatus === 'Approved')
    .map((request) => applyOverride(request, overrides))
    .map(applySuperAdminOverride)
    .map(normalizeClearanceRequest)
    .sort(sortNewestFirst)

  if (currentOffice?.key === 'department' && currentOffice?.level === 'officer') {
    // Departmental Clearance Officers receive requests only after all six
    // initial office heads have approved their respective clearances.
    requests = requests.filter((request) => request.clearanceProgress?.parallelComplete)
  } else if (currentOffice?.level === 'head') {
    // Every Office Head, including the Department Head, receives a request
    // only after the corresponding officer recommends No Due.
    requests = requests.filter((request) => {
      const unit = request.clearanceUnits?.find((item) => item.key === currentOffice.key)
      const stageAvailable = currentOffice.key !== 'department' || request.clearanceProgress?.parallelComplete
      return stageAvailable && ['head-pending', 'no-due', 'head-rejected'].includes(unit?.status)
    })
  }

  return requests
}

export function getClearanceRequestById(requestId) {
  return getClearanceRequests().find((request) => request.id === requestId) || null
}

export function getMyClearanceOffice() {
  const staff = getCurrentStaffUser()
  if (!staff) return null

  const definition = getClearanceOfficeByRole(staff.role)
  if (!definition) return null

  return {
    ...definition,
    office: staff.office || definition.office,
    designation: staff.designation || definition.designation,
  }
}

export function canCurrentOfficerAct(request) {
  const office = getMyClearanceOffice()
  if (!request || !office) return { allowed: false, reason: 'Clearance staff account required.' }

  const unit = request.clearanceUnits?.find((item) => item.key === office.key)
  if (!unit) return { allowed: false, reason: 'This clearance office is not part of the request.' }

  if (office.level === 'head') {
    if (unit.status === 'head-pending') return { allowed: true, reason: '' }
    if (unit.status === 'no-due') return { allowed: false, reason: 'This office clearance has already been accepted by the Office Head.' }
    if (unit.status === 'head-rejected') return { allowed: false, reason: 'This recommendation was rejected by the Office Head.' }
    return { allowed: false, reason: 'This request will appear for Head review after the Clearance Officer records No Due.' }
  }

  if (office.key === 'department' && !request.clearanceProgress?.parallelComplete) {
    return {
      allowed: false,
      reason: `Departmental clearance becomes available after all ${request.clearanceProgress?.parallelTotal || 6} initial offices are approved by their Office Heads.`,
    }
  }

  if (unit.status === 'head-pending') {
    return { allowed: false, reason: `No Due was submitted and is awaiting ${office.headDesignation || 'Office Head'} approval.` }
  }
  if (unit.status === 'no-due') {
    return { allowed: false, reason: 'This office clearance has been approved by the Office Head.' }
  }

  // If the Head rejected an earlier recommendation, the officer can review it again.
  return { allowed: true, reason: '' }
}

function clearanceActor(office, request) {
  const staff = getCurrentStaffUser() || {}
  const isDepartmentRole = office?.key === 'department'
  return {
    officerName: isDepartmentRole
      ? `${office.level === 'head' ? 'Department Head' : 'Departmental Clearance Officer'} - ${request?.departmentCode || request?.department || 'Department'}`
      : staff.name || `Demo ${office.designation}`,
    officerId: staff.id || office.demoId || '',
    designation: staff.designation || office.designation,
  }
}

function actionRemarks(action, note) {
  if (note) return note
  if (action === 'noDue') return 'No outstanding dues or liabilities were found. Submitted to the Office Head for approval.'
  if (action === 'due') return 'Outstanding due recorded by the clearance office.'
  if (action === 'editRequest') return 'Student correction is required before this office can complete clearance.'
  if (action === 'headAccept') return 'The Office Head accepted the Clearance Officer recommendation. Office clearance completed.'
  if (action === 'headReject') return 'The Office Head rejected the Clearance Officer recommendation and returned it for review.'
  return ''
}

function savePatch(requestId, patch) {
  const overrides = readObject(CLEARANCE_OVERRIDES_KEY)
  overrides[requestId] = {
    ...(overrides[requestId] || {}),
    ...patch,
  }
  localStorage.setItem(CLEARANCE_OVERRIDES_KEY, JSON.stringify(overrides))

  const localRequests = readArray(STUDENT_REQUESTS_KEY)
  const index = localRequests.findIndex((request) => request.id === requestId)
  if (index !== -1) {
    localRequests[index] = {
      ...localRequests[index],
      ...patch,
    }
    localStorage.setItem(STUDENT_REQUESTS_KEY, JSON.stringify(localRequests))
  }
}

export function updateClearanceRequest(requestId, action, note = '') {
  const request = getClearanceRequestById(requestId)
  const office = getMyClearanceOffice()
  if (!request || !office) return { success: false, message: 'Request or clearance office not found.' }

  const permission = canCurrentOfficerAct(request)
  if (!permission.allowed) return { success: false, message: permission.reason }

  if ((action === 'due' || action === 'editRequest' || action === 'headReject') && !note.trim()) {
    return {
      success: false,
      message:
        action === 'due'
          ? 'Please provide the due reason.'
          : action === 'headReject'
            ? 'Please provide the rejection reason.'
            : 'Please provide the correction request reason.',
    }
  }

  const isHead = office.level === 'head'
  if (isHead && !['headAccept', 'headReject'].includes(action)) {
    return { success: false, message: 'Office Heads can only Accept or Reject an officer recommendation.' }
  }
  if (!isHead && ['headAccept', 'headReject'].includes(action)) {
    return { success: false, message: 'This action is available only to the Office Head.' }
  }

  const beforeState = request.clearanceProgress || workflowState(request.clearanceUnits || [])
  const actor = clearanceActor(office, request)
  const actedAt = new Date().toISOString()

  const updatedUnits = request.clearanceUnits.map((unit) => {
    if (unit.key !== office.key) return unit

    if (isHead) {
      return {
        ...unit,
        status: action === 'headAccept' ? 'no-due' : 'head-rejected',
        headUpdatedAt: actedAt,
        headName: actor.officerName,
        headId: actor.officerId,
        headDesignation: actor.designation,
        headRemarks: actionRemarks(action, note.trim()),
      }
    }

    const status = action === 'noDue'
      ? 'head-pending'
      : action === 'due'
        ? 'due'
        : 'edit-requested'

    return {
      ...unit,
      status,
      updatedAt: actedAt,
      officerName: actor.officerName,
      officerId: actor.officerId,
      designation: actor.designation,
      remarks: actionRemarks(action, note.trim()),
      dueReason: action === 'due' ? note.trim() : '',
      // A new officer recommendation replaces the previous Head decision.
      headUpdatedAt: action === 'noDue' ? '' : unit.headUpdatedAt || '',
      headName: action === 'noDue' ? '' : unit.headName || '',
      headId: action === 'noDue' ? '' : unit.headId || '',
      headRemarks: action === 'noDue' ? '' : unit.headRemarks || '',
    }
  })

  let afterState = workflowState(updatedUnits)
  const unlockedUnits = updatedUnits.map((unit) =>
    unit.key === 'department' && unit.status === 'locked' && afterState.parallelComplete
      ? { ...unit, status: 'pending' }
      : unit,
  )
  afterState = workflowState(unlockedUnits)

  let activity
  if (isHead) {
    activity = createRequestActivityEntry({
      requestId: request.id,
      stage: `${office.name} Head Review`,
      office: office.office,
      action: action === 'headAccept' ? 'Accepted' : 'Rejected',
      ...actor,
      fromOffice: `${office.name} Clearance Officer`,
      toOffice: action === 'headAccept' ? `${office.name} Clearance Completed` : `${office.name} Clearance Officer`,
      remarks: actionRemarks(action, note.trim()),
      timestamp: actedAt,
    })
  } else {
    const actionLabel = action === 'noDue'
      ? 'No Due Recommended'
      : action === 'due'
        ? 'Due'
        : 'Edit Requested'

    activity = createRequestActivityEntry({
      requestId: request.id,
      stage: `${office.name} Officer Review`,
      office: office.office,
      action: actionLabel,
      ...actor,
      fromOffice: office.office,
      toOffice:
        action === 'editRequest'
          ? 'Student'
          : action === 'noDue'
            ? `${office.name} Head`
            : office.office,
      remarks: actionRemarks(action, note.trim()),
      timestamp: actedAt,
    })
  }

  const activityLog = [...(request.activityLog || []), activity]

  if (!beforeState.parallelComplete && afterState.parallelComplete) {
    activityLog.push(
      createRequestActivityEntry({
        requestId: request.id,
        stage: 'Parallel Clearance Review',
        office: 'OneDesk Clearance Workflow',
        action: 'Initial Clearances Completed',
        designation: 'System Workflow',
        fromOffice: 'Six Clearance Office Heads',
        toOffice: 'Departmental Clearance Officer',
        remarks: 'All six initial offices were approved by their respective Office Heads. The request is now available for Departmental Clearance Officer review.',
        timestamp: actedAt,
      }),
    )
  }

  if (office.key === 'department' && isHead && action === 'headAccept' && afterState.fullyCleared) {
    activityLog.push(
      createRequestActivityEntry({
        requestId: request.id,
        stage: 'Clearance Completed',
        office: 'OneDesk Clearance Workflow',
        action: 'Clearance Granted',
        designation: 'System Workflow',
        fromOffice: 'Academic Department',
        toOffice: 'Student / Certificate Eligibility',
        remarks: 'All required clearance offices and the Department Head have completed clearance. University clearance is complete.',
        timestamp: actedAt,
      }),
    )
  }

  const status = afterState.fullyCleared
    ? 'Cleared'
    : afterState.hasEditRequest
      ? 'Action Required'
      : afterState.hasDue
        ? 'Due Exists'
        : 'In Progress'

  const patch = {
    clearanceUnits: unlockedUnits,
    activityLog,
    status,
    currentStage: afterState.fullyCleared
      ? 'Clearance Completed'
      : afterState.departmentHeadPending
        ? 'Department Head Approval'
        : afterState.parallelComplete
          ? 'Departmental Clearance Review'
          : 'Office Clearance Review',
    stages: buildStages(afterState),
    completedAt: afterState.fullyCleared ? actedAt : request.completedAt || '',
  }

  savePatch(requestId, patch)

  return { success: true, request: getClearanceRequestById(requestId) }
}

export function getClearanceOfficeSummary(request) {
  const office = getMyClearanceOffice()
  const unit = request?.clearanceUnits?.find((item) => item.key === office?.key)
  return {
    office,
    unit,
    permission: canCurrentOfficerAct(request),
  }
}

export function resetClearanceDemoActions() {
  localStorage.removeItem(CLEARANCE_OVERRIDES_KEY)
}
