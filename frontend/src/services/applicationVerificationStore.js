import { getMockRequests } from './mockRequestStore.js'
import { createRequestActivityEntry, getCurrentStaffActor } from './requestActivity.js'

const STUDENT_REQUESTS_KEY = 'onedesk_demo_requests'

const STAGE = 'Application Verification'
const OFFICE = 'Application Verification Desk'

function readArray(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key) || '[]')
        return Array.isArray(value) ? value : []
    } catch {
        return []
    }
}

function intakeActor() {
    return getCurrentStaffActor({
        officerName: 'Application Verification Officer',
        officerId: 'AVO001',
        designation: 'Application Verification Officer',
    })
}

export function getApplicationVerificationRequests(documentType) {
    return getMockRequests()
        .filter((request) => request.documentType === documentType)
        .filter((request) => request.verificationStatus === 'Pending')
}

export function getAcceptedApplications(documentType) {
    return getMockRequests()
        .filter((request) => request.documentType === documentType)
        .filter((request) => request.verificationStatus === 'Approved')
}

export function getApplicationVerificationRequestById(requestId) {
    return getMockRequests().find((request) => request.id === requestId) || null
}

// Demo/seed requests only exist in-memory until the officer acts on them.
// This ensures the request is copied into localStorage on first write so
// subsequent updates have a real record to patch.
function ensureRequestInStorage(requestId) {
    const localRequests = readArray(STUDENT_REQUESTS_KEY)
    const index = localRequests.findIndex((request) => request.id === requestId)

    if (index !== -1) {
        return { localRequests, index }
    }

    const fullRequest = getApplicationVerificationRequestById(requestId)
    if (!fullRequest) {
        return { localRequests, index: -1 }
    }

    localRequests.unshift(fullRequest)
    return { localRequests, index: 0 }
}

function buildPatch(request, action, note) {
    const actionDate = new Date().toISOString()
    const isClearance = request.documentType === 'Clearance'

    if (action === 'approve') {
        return {
            verificationStatus: 'Approved',
            status: 'In Progress',
            currentStage: isClearance ? 'Parallel Clearance Review' : 'Application Scrutiny',
            currentRole: isClearance ? 'Six University Clearance Offices' : 'Application Scrutiny Officer',
            intakeActionAt: actionDate,
            intakeRemarks: note || 'Application form verified and approved.',
        }
    }

    if (action === 'reject') {
        return {
            verificationStatus: 'Rejected',
            status: 'Rejected',
            currentStage: 'Rejected',
            currentRole: 'Application Verification Officer',
            intakeActionAt: actionDate,
            intakeRemarks: note || 'Application rejected during verification.',
        }
    }

    // editRequest / Edit Request
    return {
        verificationStatus: 'Correction Requested',
        status: 'Action Required',
        currentStage: 'Student Correction Required',
        currentRole: 'Student',
        intakeActionAt: actionDate,
        intakeRemarks: note || 'Student correction is required before verification can continue.',
    }
}

export function performApplicationVerificationAction(requestId, action, note = '') {
    const { localRequests, index } = ensureRequestInStorage(requestId)

    if (index === -1) {
        return { success: false, message: 'Request not found in the verification queue.' }
    }

    const current = localRequests[index]

    if ((action === 'reject' || action === 'editRequest') && !note.trim()) {
        return { success: false, message: 'Please provide a reason.' }
    }

    const feeConfirmed = current.documentType === 'Clearance' || current.feePaid

    if (action === 'approve' && !feeConfirmed) {
        return { success: false, message: 'Fee payment must be marked as paid before approving.' }
    }

    const patch = buildPatch(current, action, note.trim())
    const actor = intakeActor()

    const activity = createRequestActivityEntry({
        requestId,
        stage: STAGE,
        office: OFFICE,
        action: action === 'approve' ? 'Approved' : action === 'reject' ? 'Rejected' : 'Correction Requested',
        ...actor,
        fromOffice: OFFICE,
        toOffice: patch.currentRole,
        remarks: patch.intakeRemarks,
        timestamp: patch.intakeActionAt,
    })

    localRequests[index] = {
        ...current,
        ...patch,
        activityLog: [...(current.activityLog || []), activity],
    }

    localStorage.setItem(STUDENT_REQUESTS_KEY, JSON.stringify(localRequests))

    return { success: true, request: localRequests[index] }
}

export function setFeePaidStatus(requestId, paid) {
    const { localRequests, index } = ensureRequestInStorage(requestId)

    if (index === -1) {
        return { success: false, message: 'Request not found.' }
    }

    localRequests[index] = {
        ...localRequests[index],
        feePaid: paid,
    }

    localStorage.setItem(STUDENT_REQUESTS_KEY, JSON.stringify(localRequests))

    return { success: true, request: localRequests[index] }
}