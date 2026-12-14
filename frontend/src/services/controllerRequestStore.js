import {
  controllerOfficeRequests,
  documentProcessingStages,
  mockStudent,
} from '../data/mockData.js'
import {
  createRequestActivityEntry,
  getCurrentStaffActor,
} from './requestActivity.js'
import { applySuperAdminOverride } from './superAdminOverrides.js'

const STUDENT_REQUESTS_KEY = 'onedesk_demo_requests'
const CONTROLLER_ACTIONS_KEY = 'onedesk_controller_request_actions'

const CONTROLLER_OFFICE = 'Controller of Examinations Office'
const CONTROLLER_STAGE = 'Application Scrutiny'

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

function controllerActor() {
  return getCurrentStaffActor({
    officerName: 'Md. Arif Hossain',
    officerId: 'CTRL001',
    designation: 'Application Scrutiny Officer',
  })
}

function receivedActivity(request) {
  return createRequestActivityEntry({
    requestId: request.id,
    stage: CONTROLLER_STAGE,
    office: CONTROLLER_OFFICE,
    action: 'Application Received',
    officerName: '',
    officerId: '',
    designation: 'Application Scrutiny Queue',
    fromOffice: 'Student Submission',
    toOffice: CONTROLLER_OFFICE,
    remarks: 'Application received by the Controller of Examinations Office for initial scrutiny.',
    timestamp: request.submittedAtISO || request.submittedAt,
  })
}

function historicalControllerAction(request) {
  if (!request.controllerStatus || request.controllerStatus === 'Pending') return null

  const actionMap = {
    Completed: {
      action: 'Accepted',
      toOffice: 'Academic Document Preparation Office',
      remarks: request.controllerRemarks || 'Application scrutiny completed and forwarded for document preparation.',
    },
    Rejected: {
      action: 'Rejected',
      toOffice: 'Application Closed',
      remarks: request.controllerRemarks || 'Application rejected during scrutiny.',
    },
    'Sent Back': {
      action: 'Sent Back',
      toOffice: 'Student Submission / Previous Stage',
      remarks: request.controllerRemarks || 'Application sent back to the previous stage.',
    },
    'Edit Requested': {
      action: 'Edit Requested',
      toOffice: 'Student',
      remarks: request.controllerRemarks || 'Student correction requested before processing can continue.',
    },
  }

  const config = actionMap[request.controllerStatus]
  if (!config) return null

  const actor = controllerActor()
  return createRequestActivityEntry({
    requestId: request.id,
    stage: CONTROLLER_STAGE,
    office: CONTROLLER_OFFICE,
    action: config.action,
    ...actor,
    fromOffice: CONTROLLER_OFFICE,
    toOffice: config.toOffice,
    remarks: config.remarks,
    timestamp: request.controllerActionAt || request.submittedAtISO || request.submittedAt,
  })
}

function ensureActivityLog(request) {
  if (Array.isArray(request.activityLog) && request.activityLog.length) return request

  const first = receivedActivity(request)
  const historical = historicalControllerAction(request)

  return {
    ...request,
    activityLog: historical ? [first, historical] : [first],
  }
}

function normalizeStudentRequest(request) {
  const data = request.applicationData || {}

  return {
    ...request,
    studentName: data.name || mockStudent.name,
    studentId: request.studentId || data.registrationNumber || mockStudent.id,
    departmentCode: data.departmentCode || mockStudent.departmentCode,
    controllerStatus:
      request.controllerStatus ||
      (request.currentStage === 'Application Scrutiny' ? 'Pending' : 'Completed'),
    verificationStatus: request.verificationStatus || 'Approved',
    submittedAtISO: request.submittedAtISO || new Date().toISOString(),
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

export function getControllerRequests() {
  const overrides = readObject(CONTROLLER_ACTIONS_KEY)
  const localStudentRequests = readArray(STUDENT_REQUESTS_KEY)
    .filter((request) => ['Transcript', 'Certificate', 'Grade Sheet'].includes(request.documentType))
    .map(normalizeStudentRequest)

  const localIds = new Set(localStudentRequests.map((request) => request.id))
  const combined = [
    ...localStudentRequests,
    ...controllerOfficeRequests
      .filter((request) => !localIds.has(request.id))
      .map((request) => ({
        ...request,
        verificationStatus: request.verificationStatus || 'Approved',
      })),
  ]

  return combined
    .filter((request) => request.verificationStatus === 'Approved')
    .map((request) => applyOverride(request, overrides))
    .map(applySuperAdminOverride)
    .map(ensureActivityLog)
    .sort(sortNewestFirst)
}

export function getControllerRequestById(requestId) {
  return getControllerRequests().find((request) => request.id === requestId) || null
}

function buildAcceptedStages() {
  return documentProcessingStages.map((stage) => ({
    ...stage,
    status:
      ['submitted', 'application-scrutiny'].includes(stage.key)
        ? 'completed'
        : stage.key === 'document-preparation'
          ? 'current'
          : 'pending',
  }))
}

function actionPatch(action, note) {
  const actionDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  if (action === 'accept') {
    return {
      controllerStatus: 'Completed',
      status: 'In Progress',
      currentStage: 'Document Preparation',
      currentRole: 'Academic Document Preparation Officer',
      controllerActionAt: actionDate,
      controllerRemarks: note || 'Application scrutiny completed and forwarded for document preparation.',
      stages: buildAcceptedStages(),
    }
  }

  if (action === 'reject') {
    return {
      controllerStatus: 'Rejected',
      status: 'Rejected',
      currentStage: 'Rejected',
      currentRole: 'Controller of Examinations Office',
      controllerActionAt: actionDate,
      controllerRemarks: note || 'Application rejected during scrutiny.',
    }
  }

  if (action === 'sendBack') {
    return {
      controllerStatus: 'Sent Back',
      status: 'In Progress',
      currentStage: 'Submitted',
      currentRole: 'Submission Queue',
      controllerActionAt: actionDate,
      controllerRemarks: note || 'Application sent back to the previous submission stage.',
    }
  }

  return {
    controllerStatus: 'Edit Requested',
    status: 'Action Required',
    currentStage: 'Student Correction Required',
    currentRole: 'Student',
    controllerActionAt: actionDate,
    controllerRemarks: note || 'Student correction is required before processing can continue.',
  }
}

function controllerActionActivity(request, action, note, patch) {
  const actor = controllerActor()

  const actionMap = {
    accept: {
      action: 'Accepted',
      toOffice: 'Academic Document Preparation Office',
    },
    reject: {
      action: 'Rejected',
      toOffice: 'Application Closed',
    },
    sendBack: {
      action: 'Sent Back',
      toOffice: 'Student Submission / Previous Stage',
    },
    editRequest: {
      action: 'Edit Requested',
      toOffice: 'Student',
    },
  }

  const config = actionMap[action] || actionMap.editRequest

  return createRequestActivityEntry({
    requestId: request.id,
    stage: CONTROLLER_STAGE,
    office: CONTROLLER_OFFICE,
    action: config.action,
    ...actor,
    fromOffice: CONTROLLER_OFFICE,
    toOffice: config.toOffice,
    remarks: note || patch.controllerRemarks,
    timestamp: new Date().toISOString(),
  })
}

export function updateControllerRequest(requestId, action, note = '') {
  const currentRequest = getControllerRequestById(requestId)
  if (!currentRequest) return null

  const patch = actionPatch(action, note)
  const activityEntry = controllerActionActivity(currentRequest, action, note, patch)
  const activityLog = [...(currentRequest.activityLog || []), activityEntry]
  const finalPatch = {
    ...patch,
    activityLog,
  }

  const overrides = readObject(CONTROLLER_ACTIONS_KEY)
  overrides[requestId] = {
    ...(overrides[requestId] || {}),
    ...finalPatch,
  }
  localStorage.setItem(CONTROLLER_ACTIONS_KEY, JSON.stringify(overrides))

  const localRequests = readArray(STUDENT_REQUESTS_KEY)
  const targetIndex = localRequests.findIndex((request) => request.id === requestId)

  if (targetIndex !== -1) {
    localRequests[targetIndex] = {
      ...localRequests[targetIndex],
      ...finalPatch,
    }
    localStorage.setItem(STUDENT_REQUESTS_KEY, JSON.stringify(localRequests))
  }

  return getControllerRequestById(requestId)
}

export function getControllerDashboardStats(requests = getControllerRequests()) {
  return {
    currentApplications: requests.length,
    pending: requests.filter((request) => request.controllerStatus === 'Pending').length,
    completed: requests.filter((request) => request.controllerStatus === 'Completed').length,
  }
}