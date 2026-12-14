import {
  applicationVerificationDemoRequests,
  clearanceAuthorities,
  documentProcessingStages,
  requests as seedRequests,
} from '../data/mockData.js'
import { applySuperAdminOverride } from './superAdminOverrides.js'

const STORAGE_KEY = 'onedesk_demo_requests'
const CLEARANCE_OVERRIDES_KEY = 'onedesk_clearance_actions'

function getStoredRequests() {
  const stored = localStorage.getItem(STORAGE_KEY)

  if (!stored) return []

  try {
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    localStorage.removeItem(STORAGE_KEY)
    return []
  }
}

function createDocumentStages(currentKey = 'application-scrutiny') {
  return documentProcessingStages.map((stage) => ({
    ...stage,
    status:
      stage.key === 'submitted'
        ? 'completed'
        : stage.key === currentKey
          ? 'current'
          : 'pending',
  }))
}

function createClearanceUnits() {
  return clearanceAuthorities.map((authority) => ({
    ...authority,
    status: authority.phase === 'final' ? 'locked' : 'pending',
    updatedAt: '',
    officerName: '',
    officerId: '',
    remarks: '',
    dueReason: '',
    headUpdatedAt: '',
    headName: '',
    headId: '',
    headDesignation: '',
    headRemarks: '',
  }))
}

function normalizeLegacyDocumentRequest(request) {
  const existingStages = Array.isArray(request.stages) ? request.stages : []
  const alreadyUsesNewWorkflow = existingStages.some((stage) =>
    documentProcessingStages.some((definition) => definition.key === stage.key),
  )

  if (alreadyUsesNewWorkflow) return request

  const currentStage = String(request.currentStage || '').toLowerCase()
  const status = String(request.status || '').toLowerCase()

  let currentKey = 'application-scrutiny'

  if (currentStage.includes('registrar') || currentStage.includes('processing')) {
    currentKey = 'document-preparation'
  } else if (currentStage.includes('verification') || currentStage.includes('department')) {
    currentKey = 'document-verification'
  } else if (currentStage.includes('ready for collection')) {
    currentKey = 'delivery-collection'
  } else if (currentStage.includes('completed') || status === 'collected') {
    currentKey = 'collected'
  }

  const currentIndex = documentProcessingStages.findIndex((stage) => stage.key === currentKey)
  const stages = documentProcessingStages.map((stage, index) => ({
    ...stage,
    status:
      status === 'collected'
        ? 'completed'
        : index < currentIndex
          ? 'completed'
          : index === currentIndex
            ? 'current'
            : 'pending',
  }))

  const currentDefinition = documentProcessingStages.find((stage) => stage.key === currentKey)

  return {
    ...request,
    verificationStatus: request.verificationStatus || 'Approved',
    feePaid: request.feePaid ?? true,
    currentStage:
      status === 'ready for collection'
        ? 'Delivery & Collection'
        : status === 'collected'
          ? 'Collected'
          : currentDefinition?.name || 'Application Scrutiny',
    currentRole: currentDefinition?.role || 'Application Scrutiny Officer',
    stages,
  }
}

const CURRENT_CLEARANCE_KEYS = new Set([
  'library',
  'store',
  'student-guidance',
  'student-union',
  'medical-centre',
  'hall-provost',
  'department',
])

function normalizeLegacyClearanceRequest(request) {
  const existingKeys = Array.isArray(request.clearanceUnits)
    ? request.clearanceUnits.map((unit) => unit.key)
    : []
  const alreadyCurrentSchema = existingKeys.some((key) => CURRENT_CLEARANCE_KEYS.has(key))

  if (alreadyCurrentSchema) return request

  if (request.verificationStatus === 'Pending') {
    return {
      ...request,
      status: 'In Progress',
      currentStage: 'Application Verification',
      currentRole: 'Application Verification Officer',
    }
  }

  const existingUnits = Array.isArray(request.clearanceUnits) ? request.clearanceUnits : []
  const byKey = new Map(existingUnits.map((unit) => [unit.key, unit]))

  const clearanceUnits = createClearanceUnits().map((definition) => {
    const legacy = byKey.get(definition.key)
    if (!legacy) return definition

    const legacyStatus = String(legacy.status || '').toLowerCase()
    const normalizedStatus = legacyStatus === 'cleared' ? 'no-due' : legacyStatus || definition.status

    return {
      ...definition,
      ...legacy,
      status: normalizedStatus,
    }
  })

  const parallelUnits = clearanceUnits.filter((unit) => unit.phase !== 'final')
  const parallelComplete = parallelUnits.length > 0 && parallelUnits.every((unit) => unit.status === 'no-due')
  const department = clearanceUnits.find((unit) => unit.phase === 'final')
  const fullyCleared = parallelComplete && department?.status === 'no-due'

  const normalizedUnits = clearanceUnits.map((unit) =>
    unit.phase === 'final' && unit.status === 'locked' && parallelComplete
      ? { ...unit, status: 'pending' }
      : unit,
  )

  const superAdminRejected = request.superAdminClearanceStatus === 'Rejected' || request.status === 'Rejected'

  return {
    ...request,
    studentId: request.studentId || request.applicationData?.registrationNumber || '2022831052',
    verificationStatus: request.verificationStatus || 'Approved',
    status: superAdminRejected ? 'Rejected' : fullyCleared ? 'Cleared' : request.status === 'Cleared' ? 'In Progress' : (request.status || 'In Progress'),
    currentStage: superAdminRejected
      ? 'Rejected'
      : fullyCleared
        ? 'Clearance Completed'
        : department?.status === 'head-pending'
          ? 'Department Head Approval'
          : parallelComplete
            ? 'Departmental Clearance Review'
            : 'Parallel Clearance Review',
    clearanceUnits: normalizedUnits,
    stages: [
      {
        key: 'submitted',
        name: 'Submitted',
        role: 'Student',
        status: 'completed',
      },
      {
        key: 'parallel-clearance',
        name: 'Parallel Clearance Review',
        role: 'Six Clearance Offices + Office Heads',
        status: parallelComplete ? 'completed' : 'current',
      },
      {
        key: 'department-officer-clearance',
        name: 'Departmental Clearance Review',
        role: 'Departmental Clearance Officer',
        status: ['head-pending', 'no-due'].includes(department?.status)
          ? 'completed'
          : parallelComplete ? 'current' : 'pending',
      },
      {
        key: 'department-head-clearance',
        name: 'Department Head Approval',
        role: 'Department Head',
        status: fullyCleared ? 'completed' : department?.status === 'head-pending' ? 'current' : 'pending',
      },
      {
        key: 'clearance-completed',
        name: 'Clearance Completed',
        role: 'University Clearance System',
        status: fullyCleared ? 'completed' : 'pending',
      },
    ],
  }
}

function normalizeStoredRequest(request) {
  if (request.documentType === 'Clearance') {
    return normalizeLegacyClearanceRequest(request)
  }

  return normalizeLegacyDocumentRequest(request)
}

function getClearanceOverrides() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CLEARANCE_OVERRIDES_KEY) || '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

export function getMockRequests() {
  const clearanceOverrides = getClearanceOverrides()
  const storedRequests = getStoredRequests()
  const storedIds = new Set(storedRequests.map((request) => request.id))
  const demoRequests = applicationVerificationDemoRequests.filter(
    (request) => !storedIds.has(request.id),
  )
  const combined = [...storedRequests, ...demoRequests, ...seedRequests]

  // Prefer the latest stored request state over demo/seed data with the same ID.
  // This ensures resubmitted edit requests appear as In Progress instead of Edit Requested.
  const uniqueRequests = Array.from(
    combined.reduce((map, request) => {
      if (!map.has(request.id)) {
        map.set(request.id, request)
      }
      return map
    }, new Map()),
  ).map(([, request]) => request)

  return uniqueRequests.map((request) => {
    const withClearanceOverride =
      request.documentType === 'Clearance' && clearanceOverrides[request.id]
        ? { ...request, ...clearanceOverrides[request.id] }
        : request

    return normalizeStoredRequest(applySuperAdminOverride(withClearanceOverride))
  })
}

export function createMockRequest(documentType, formData = {}) {
  const extraRequests = getStoredRequests()

  const now = new Date()
  const requestId = `OD-2026-${String(200 + extraRequests.length + 1).padStart(4, '0')}`
  const submittedAt = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  const commonFields = {
    id: requestId,
    studentId: formData.studentId || '2022831052',
    documentType,
    submittedAt,
    status: 'In Progress',
    verificationStatus: 'Pending',
    feePaid: documentType === 'Clearance' ? null : false,
    purpose: formData.purpose || 'General',
    remarks: formData.remarks || formData.additionalDetails || '',
    semester: formData.semester || formData.selectedSemesters || '',
    certificateType: formData.certificateType || '',
    copies: formData.copies || 1,
    deliveryType: formData.deliveryType || '',
    expectedDeliveryDate: formData.expectedDeliveryDate || '',
    payableAmount: formData.payableAmount || '',
    applicationData: formData.applicationData || {},
  }

  const request =
    documentType === 'Clearance'
      ? {
        ...commonFields,
        currentStage: 'Application Verification',
        currentRole: 'Application Verification Officer',
        clearanceUnits: createClearanceUnits(),
          activityLog: [],
          stages: [
            {
              key: 'submitted',
              name: 'Submitted',
              role: 'Student',
              status: 'completed',
            },
            {
              key: 'parallel-clearance',
              name: 'Parallel Clearance Review',
              role: 'Six Clearance Offices + Office Heads',
              status: 'current',
            },
            {
              key: 'department-officer-clearance',
              name: 'Departmental Clearance Review',
              role: 'Departmental Clearance Officer',
              status: 'pending',
            },
            {
              key: 'department-head-clearance',
              name: 'Department Head Approval',
              role: 'Department Head',
              status: 'pending',
            },
            {
              key: 'clearance-completed',
              name: 'Clearance Completed',
              role: 'University Clearance System',
              status: 'pending',
            },
          ],
        }
      : {
        ...commonFields,
        currentStage: 'Application Verification',
        currentRole: 'Application Verification Officer',
        stages: createDocumentStages('application-verification'),
      }

  extraRequests.unshift(request)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(extraRequests))

  return request
}
