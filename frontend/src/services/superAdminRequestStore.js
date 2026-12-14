import {
  clearanceAuthorities,
  controllerOfficeRequests,
  documentProcessingStages,
  mockStudent,
  requests as seedRequests,
} from '../data/mockData.js'
import { createRequestActivityEntry } from './requestActivity.js'
import { applySuperAdminOverride, saveSuperAdminOverride } from './superAdminOverrides.js'

const STUDENT_REQUESTS_KEY = 'onedesk_demo_requests'

const SUPER_ADMIN_OFFICE = 'OneDesk Super Administration'
const SUPER_ADMIN_ACTOR = {
  officerName: 'System Super Administrator',
  officerId: 'SA001',
  designation: 'Super Administrator',
}

const STAGE_ORDER = [
  'Submitted',
  'Application Scrutiny',
  'Document Preparation',
  'Document Verification',
  'Authorization & Signing',
  'Delivery & Collection',
  'Ready for Collection',
  'Collected',
]

const STAGE_ROLE = {
  Submitted: 'Submission Queue',
  'Application Scrutiny': 'Application Scrutiny Officer',
  'Document Preparation': 'Academic Document Preparation Officer',
  'Document Verification': 'Document Verification Officer',
  'Authorization & Signing': 'Authorized Signatory',
  'Delivery & Collection': 'Document Delivery Officer',
  'Ready for Collection': 'Document Delivery Officer',
  Collected: 'Student',
}

// One signing-stage seed keeps the global admin view representative of every
// document-processing stage until all downstream staff modules share one backend.
const SUPER_ADMIN_STAGE_SEEDS = [
  {
    id: 'OD-2026-0111',
    studentName: 'Nabila Rahman',
    studentId: '2021331041',
    departmentCode: 'CSE',
    department: 'Computer Science & Engineering',
    documentType: 'Transcript',
    submittedAt: '29 Jul 2026',
    submittedAtISO: '2026-07-29T10:25:00+06:00',
    status: 'In Progress',
    currentStage: 'Authorization & Signing',
    currentRole: 'Authorized Signatory',
    deliveryType: 'Normal',
    copies: 1,
    payableAmount: 250,
    expectedDeliveryDate: '21 Aug 2026',
    applicationData: {
      name: 'NABILA RAHMAN',
      fatherName: 'MD. HABIBUR RAHMAN',
      motherName: 'NASRIN AKTER',
      email: 'nabila.rahman@example.com',
      phone: '01710000111',
      nationality: 'Bangladeshi',
      presentAddress: 'Sylhet, Bangladesh',
      permanentAddress: 'Dhaka, Bangladesh',
      registrationNumber: '2021331041',
      session: '2021-2022',
      degree: 'Bachelor of Science (Engineering)',
      school: 'School of Applied Sciences & Technology',
      departmentCode: 'CSE',
      rate: 250,
      attachments: {
        photo: 'nabila-photo.jpg',
        certificate: 'certificate.pdf',
        gradeSheet: 'grade-sheets.pdf',
        signature: 'signature.png',
      },
    },
  },
]

function readStoredRequests() {
  try {
    const value = JSON.parse(localStorage.getItem(STUDENT_REQUESTS_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function sortNewestFirst(a, b) {
  const aTime = Date.parse(a.submittedAtISO || a.submittedAt || '') || 0
  const bTime = Date.parse(b.submittedAtISO || b.submittedAt || '') || 0
  return bTime - aTime
}

function normalizeRequest(request) {
  const data = request.applicationData || {}
  const studentName = request.studentName || data.name || mockStudent.name
  const studentId = request.studentId || data.registrationNumber || mockStudent.id

  return {
    ...request,
    studentName,
    studentId,
    departmentCode: request.departmentCode || data.departmentCode || mockStudent.departmentCode,
    department: request.department || data.department || data.discipline || mockStudent.department,
    submittedAt: request.submittedAt || '—',
    status: request.status || 'In Progress',
    currentStage: request.currentStage || (request.documentType === 'Clearance' ? 'Parallel Clearance Review' : 'Application Scrutiny'),
    currentRole: request.currentRole || STAGE_ROLE[request.currentStage] || '',
    activityLog: Array.isArray(request.activityLog) ? request.activityLog : [],
  }
}

function dedupeRequests(requests) {
  const byId = new Map()
  requests.forEach((request) => {
    if (!request?.id) return
    const existing = byId.get(request.id)
    // Prefer records containing application form data and richer workflow metadata.
    if (!existing || (!existing.applicationData && request.applicationData)) {
      byId.set(request.id, request)
      return
    }
    byId.set(request.id, { ...request, ...existing })
  })
  return [...byId.values()]
}

function normalizeClearanceUnits(request) {
  const currentUnits = Array.isArray(request.clearanceUnits) ? request.clearanceUnits : []
  const byKey = new Map(currentUnits.map((unit) => [unit.key, unit]))
  return clearanceAuthorities.map((definition) => ({
    ...definition,
    ...(byKey.get(definition.key) || {}),
  }))
}

function buildDocumentStages(currentStage) {
  const stageKeyByName = new Map(documentProcessingStages.map((stage) => [stage.name, stage.key]))
  const currentKey = stageKeyByName.get(currentStage)
  const currentIndex = documentProcessingStages.findIndex((stage) => stage.key === currentKey)

  if (currentStage === 'Ready for Collection') {
    return documentProcessingStages.map((stage) => ({
      ...stage,
      status: stage.key === 'collected' ? 'pending' : 'completed',
    }))
  }
  if (currentStage === 'Collected') {
    return documentProcessingStages.map((stage) => ({ ...stage, status: 'completed' }))
  }
  if (currentIndex === -1) return undefined

  return documentProcessingStages.map((stage, index) => ({
    ...stage,
    status: index < currentIndex ? 'completed' : index === currentIndex ? 'current' : 'pending',
  }))
}

export function getSuperAdminRequests(documentType = '') {
  const local = readStoredRequests()
  const combined = dedupeRequests([
    ...local,
    ...seedRequests,
    ...controllerOfficeRequests,
    ...SUPER_ADMIN_STAGE_SEEDS,
  ])

  return combined
    .map(normalizeRequest)
    .map((request) => applySuperAdminOverride(request))
    .filter((request) => !documentType || request.documentType === documentType)
    .sort(sortNewestFirst)
}

export function getSuperAdminRequestById(requestId) {
  return getSuperAdminRequests().find((request) => request.id === requestId) || null
}

function nextDocumentStage(currentStage) {
  if (currentStage === 'Student Correction Required') return 'Application Scrutiny'
  const index = STAGE_ORDER.indexOf(currentStage)
  if (index === -1) return 'Application Scrutiny'
  return STAGE_ORDER[Math.min(index + 1, STAGE_ORDER.length - 1)]
}

function previousDocumentStage(currentStage, request) {
  if (currentStage === 'Student Correction Required') return request.superAdminPreviousStage || 'Application Scrutiny'
  const index = STAGE_ORDER.indexOf(currentStage)
  if (index <= 0) return 'Submitted'
  return STAGE_ORDER[index - 1]
}

function documentStatusForStage(stage) {
  if (stage === 'Collected') return 'Collected'
  if (stage === 'Ready for Collection') return 'Ready for Collection'
  return 'In Progress'
}

function controllerStatusFor(stage, action) {
  if (action === 'reject') return 'Rejected'
  if (action === 'editRequest') return 'Edit Requested'
  if (stage === 'Application Scrutiny') return 'Pending'
  return 'Completed'
}

function generatorStatusFor(stage, action) {
  if (action === 'reject') return 'Rejected'
  if (action === 'editRequest') return 'Edit Requested'
  if (stage === 'Document Preparation') return 'Pending'
  return STAGE_ORDER.indexOf(stage) > STAGE_ORDER.indexOf('Document Preparation') ? 'Completed' : undefined
}

function verifierStatusFor(stage, action) {
  if (action === 'reject') return 'Rejected'
  if (action === 'editRequest') return 'Edit Requested'
  if (stage === 'Document Verification') return 'Pending'
  return STAGE_ORDER.indexOf(stage) > STAGE_ORDER.indexOf('Document Verification') ? 'Completed' : undefined
}

function createSuperAdminActivity(request, action, fromStage, toStage, note) {
  const actionLabels = {
    accept: request.documentType === 'Clearance' ? 'Clearance Accepted (Override)' : 'Accepted (Override)',
    reject: 'Rejected (Override)',
    sendBack: 'Sent Back (Override)',
    editRequest: 'Edit Requested (Override)',
  }

  return createRequestActivityEntry({
    requestId: request.id,
    stage: fromStage,
    office: SUPER_ADMIN_OFFICE,
    action: actionLabels[action] || action,
    ...SUPER_ADMIN_ACTOR,
    fromOffice: fromStage,
    toOffice: toStage,
    remarks: note || (action === 'accept' ? 'Super Administrator approved this request at the current stage.' : 'Action performed by Super Administrator.'),
    timestamp: new Date().toISOString(),
  })
}

function saveStudentRequestPatch(requestId, patch) {
  const stored = readStoredRequests()
  const index = stored.findIndex((request) => request.id === requestId)
  if (index === -1) return
  stored[index] = { ...stored[index], ...patch }
  localStorage.setItem(STUDENT_REQUESTS_KEY, JSON.stringify(stored))
}

export function updateSuperAdminRequest(requestId, action, note = '') {
  const request = getSuperAdminRequestById(requestId)
  if (!request) return { success: false, message: 'Application not found.' }

  const terminal = ['Rejected', 'Collected', 'Cleared'].includes(request.status) || ['Rejected', 'Collected', 'Clearance Completed'].includes(request.currentStage)
  if (terminal) return { success: false, message: 'This application is already in a final state.' }

  if (request.documentType === 'Clearance') {
    if (!['accept', 'reject'].includes(action)) {
      return { success: false, message: 'Super Admin can only Accept or Reject clearance applications.' }
    }
    if (action === 'reject' && !note.trim()) {
      return { success: false, message: 'Please provide a rejection reason.' }
    }

    const actedAt = new Date().toISOString()
    const allNoDueUnits = normalizeClearanceUnits(request).map((unit) => ({
      ...unit,
      status: 'no-due',
      updatedAt: actedAt,
      officerName: SUPER_ADMIN_ACTOR.officerName,
      officerId: SUPER_ADMIN_ACTOR.officerId,
      designation: SUPER_ADMIN_ACTOR.designation,
      remarks: 'Clearance completed through Super Administrator override.',
      dueReason: '',
    }))
    const toStage = action === 'accept' ? 'Clearance Completed' : 'Rejected'
    const activity = createSuperAdminActivity(request, action, request.currentStage, toStage, note)

    const patch = action === 'accept'
      ? {
          status: 'Cleared',
          currentStage: 'Clearance Completed',
          currentRole: 'Super Administrator',
          clearanceUnits: allNoDueUnits,
          superAdminClearanceStatus: 'Accepted',
          superAdminDecision: 'Accepted',
          superAdminRemarks: note || 'Clearance granted by Super Administrator override.',
          activityLog: [...(request.activityLog || []), activity],
        }
      : {
          status: 'Rejected',
          currentStage: 'Rejected',
          currentRole: 'Super Administrator',
          superAdminClearanceStatus: 'Rejected',
          superAdminDecision: 'Rejected',
          superAdminRemarks: note.trim(),
          activityLog: [...(request.activityLog || []), activity],
        }

    saveSuperAdminOverride(request.id, patch)
    saveStudentRequestPatch(request.id, patch)
    return { success: true, request: getSuperAdminRequestById(request.id) }
  }

  if (!['accept', 'reject', 'sendBack', 'editRequest'].includes(action)) {
    return { success: false, message: 'Invalid action.' }
  }
  if (['reject', 'sendBack', 'editRequest'].includes(action) && !note.trim()) {
    return { success: false, message: 'Please provide a reason or remark.' }
  }

  const fromStage = request.currentStage || 'Application Scrutiny'
  let toStage = fromStage
  let status = request.status || 'In Progress'

  if (action === 'accept') {
    toStage = nextDocumentStage(fromStage)
    status = documentStatusForStage(toStage)
  } else if (action === 'reject') {
    toStage = 'Rejected'
    status = 'Rejected'
  } else if (action === 'sendBack') {
    toStage = previousDocumentStage(fromStage, request)
    status = 'In Progress'
  } else if (action === 'editRequest') {
    toStage = 'Student Correction Required'
    status = 'Action Required'
  }

  const activity = createSuperAdminActivity(request, action, fromStage, toStage, note)
  const patch = {
    status,
    currentStage: toStage,
    currentRole: toStage === 'Rejected' ? 'Super Administrator' : (STAGE_ROLE[toStage] || (toStage === 'Student Correction Required' ? 'Student' : '')),
    superAdminDecision: action === 'accept' ? 'Accepted' : action === 'reject' ? 'Rejected' : action === 'sendBack' ? 'Sent Back' : 'Edit Requested',
    superAdminRemarks: note || '',
    superAdminPreviousStage: action === 'editRequest' ? fromStage : request.superAdminPreviousStage,
    activityLog: [...(request.activityLog || []), activity],
  }

  const stages = buildDocumentStages(toStage)
  if (stages) patch.stages = stages

  const controllerStatus = controllerStatusFor(toStage, action)
  if (controllerStatus) patch.controllerStatus = controllerStatus
  const genStatus = generatorStatusFor(toStage, action)
  if (genStatus) patch.genStatus = genStatus
  const verifyStatus = verifierStatusFor(toStage, action)
  if (verifyStatus) patch.verifyStatus = verifyStatus

  saveSuperAdminOverride(request.id, patch)
  saveStudentRequestPatch(request.id, patch)
  return { success: true, request: getSuperAdminRequestById(request.id) }
}

export function getSuperAdminDashboardSummary() {
  const requests = getSuperAdminRequests()
  return {
    total: requests.length,
    clearance: requests.filter((request) => request.documentType === 'Clearance').length,
    transcript: requests.filter((request) => request.documentType === 'Transcript').length,
    certificate: requests.filter((request) => request.documentType === 'Certificate').length,
    gradeSheet: requests.filter((request) => request.documentType === 'Grade Sheet').length,
  }
}
