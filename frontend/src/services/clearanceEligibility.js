import { getMockRequests } from './mockRequestStore.js'

const EXPLICIT_CLEARANCE_KEY = 'onedesk_certificate_clearance_status'
const ADMIN_APPLICATIONS_KEY = 'onedesk_applications'

const completedStatuses = new Set([
  'cleared',
  'approved',
  'completed',
  'ready for certificate',
  'ready for collection',
])

function normalize(value) {
  return String(value || '').trim().toLowerCase()
}

function isClearanceRequest(request, studentId) {
  if (!request) return false

  const requestStudentId = request.studentId || request.registrationNumber || request.registrationNo
  const sameStudent = !requestStudentId || String(requestStudentId) === String(studentId)
  const documentType = normalize(request.documentType)
  const purpose = normalize(request.purpose)

  return sameStudent && (documentType === 'clearance' || purpose.includes('clearance'))
}

function requestIsCompleted(request) {
  if (!request) return false

  const status = normalize(request.status)
  const currentStage = normalize(request.currentStage)

  if (completedStatuses.has(status) || completedStatuses.has(currentStage)) {
    return true
  }

  const stages = Array.isArray(request.stages) ? request.stages : []
  const clearedStage = stages.find((stage) => normalize(stage.name) === 'cleared')
  if (clearedStage && normalize(clearedStage.status) === 'completed') {
    return true
  }

  return false
}

function adminApplicationIsCompleted(application) {
  if (!application) return false

  const status = normalize(application.status)
  if (completedStatuses.has(status)) {
    return true
  }

  return (
    normalize(application.departmentApproval) === 'approved' &&
    normalize(application.hallApproval) === 'approved' &&
    normalize(application.libraryApproval) === 'approved'
  )
}

function readAdminApplications() {
  if (typeof window === 'undefined') return []

  try {
    const value = JSON.parse(window.localStorage.getItem(ADMIN_APPLICATIONS_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export function getCertificateClearanceStatus(studentId) {
  if (typeof window === 'undefined') {
    return { eligible: false, state: 'required', label: 'Clearance Required' }
  }

  const explicitStatus = normalize(window.localStorage.getItem(EXPLICIT_CLEARANCE_KEY))
  if (completedStatuses.has(explicitStatus)) {
    return { eligible: true, state: 'cleared', label: 'Clearance Completed' }
  }

  const adminApplications = readAdminApplications().filter((application) =>
    isClearanceRequest(application, studentId),
  )

  if (adminApplications.some(adminApplicationIsCompleted)) {
    return { eligible: true, state: 'cleared', label: 'Clearance Completed' }
  }

  const clearanceRequests = getMockRequests().filter((request) => isClearanceRequest(request, studentId))

  if (clearanceRequests.some(requestIsCompleted)) {
    return { eligible: true, state: 'cleared', label: 'Clearance Completed' }
  }

  const pendingAdmin = adminApplications.find((application) => {
    const status = normalize(application.status)
    return status && !status.includes('reject')
  })
  const pendingRequest = clearanceRequests.find((request) => {
    const status = normalize(request.status)
    return status && !status.includes('reject')
  })

  const pending = pendingAdmin || pendingRequest
  if (pending) {
    return {
      eligible: false,
      state: 'pending',
      label: pending.status || pending.currentStage || 'Clearance In Progress',
    }
  }

  return { eligible: false, state: 'required', label: 'Clearance Required' }
}

export function hasCompletedCertificateClearance(studentId) {
  return getCertificateClearanceStatus(studentId).eligible
}
