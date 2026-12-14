import { getGeneratedDocuments } from './mockGeneratedDocuments.js'
import { applySuperAdminOverride } from './superAdminOverrides.js'
import {
    createRequestActivityEntry,
    getCurrentStaffActor,
} from './requestActivity.js'

const STORAGE_KEY = 'onedesk_demo_document_generation'

const GENERATION_OFFICE = 'Document Generation Office'
const GENERATION_STAGE = 'Document Preparation'

const SEED_REQUESTS = [
    {
        id: 'OD-2026-0210',
        studentName: 'Nusrat Jahan Rahman',
        studentId: '2022831056',
        department: 'Software Engineering',
        program: 'B.Sc. in Software Engineering',
        document: 'Transcript',
        deliveryType: 'Express',
        submitted: '16 Aug 2026',
        email: 'nusrat.rahman@student.edu',
        phone: '+880 1XXX-XXXXXX',
        session: '2022–2023',
        graduation: '2026',
        remarks: 'Final transcript requested for official academic use.',
        genStatus: 'Pending',
        genRemarks: '',
    },
    {
        id: 'OD-2026-0209',
        studentName: 'Fahim Ahmed Rifat',
        studentId: '2022831042',
        department: 'Computer Science',
        program: 'B.Sc. in Computer Science',
        document: 'Certificate',
        deliveryType: 'Normal',
        submitted: '15 Aug 2026',
        email: 'fahim.rifat@student.edu',
        phone: '+880 1XXX-XXXXXX',
        session: '2022–2023',
        graduation: '2026',
        remarks: 'Graduation certificate generation request.',
        genStatus: 'Pending',
        genRemarks: '',
    },
    {
        id: 'OD-2026-0208',
        studentName: 'Sarah Mahzabin Ivy',
        studentId: '2022831093',
        department: 'Software Engineering',
        program: 'B.Sc. in Software Engineering',
        document: 'Grade Sheet',
        deliveryType: 'Express',
        submitted: '15 Aug 2026',
        email: 'sarah.ivy@student.edu',
        phone: '+880 1XXX-XXXXXX',
        session: '2022–2023',
        graduation: '2026',
        remarks: 'Official grade sheet requested.',
        genStatus: 'Pending',
        genRemarks: '',
    },
    {
        id: 'OD-2026-0214',
        studentName: 'Samin Hossain',
        studentId: '2022312017',
        department: 'Food Engineering & Tea Technology',
        program: 'B.Sc. in Food Engineering & Tea Technology',
        document: 'Transcript',
        deliveryType: 'Express',
        submitted: '18 Aug 2026',
        email: 'samin.hossain@student.edu',
        phone: '+880 1710-111017',
        session: '2022–2023',
        graduation: '2026',
        remarks: 'Required for job application, express processing requested.',
        genStatus: 'Pending',
        genRemarks: '',
    },
    {
        id: 'OD-2026-0213',
        studentName: 'Ayesha Noor',
        studentId: '2022241011',
        department: 'Economics',
        program: 'B.Sc. in Economics',
        document: 'Grade Sheet',
        deliveryType: 'Normal',
        submitted: '17 Aug 2026',
        email: 'ayesha.noor@student.edu',
        phone: '+880 1710-660011',
        session: '2022–2023',
        graduation: '2026',
        remarks: 'Grade sheet requested for personal record.',
        genStatus: 'Pending',
        genRemarks: '',
    },
    {
        id: 'OD-2026-0212',
        studentName: 'Rafi Hasan',
        studentId: '2022122023',
        department: 'Physics',
        program: 'B.Sc. in Physics',
        document: 'Certificate',
        deliveryType: 'Normal',
        submitted: '17 Aug 2026',
        email: 'rafi.hasan@student.edu',
        phone: '+880 1510-550023',
        session: '2022–2023',
        graduation: '2026',
        remarks: 'Provisional certificate for official use.',
        genStatus: 'Pending',
        genRemarks: '',
    },
    {
        id: 'OD-2026-0211',
        studentName: 'Nabila Tabassum',
        studentId: '2022831036',
        department: 'Software Engineering',
        program: 'B.Sc. in Software Engineering',
        document: 'Transcript',
        deliveryType: 'Normal',
        submitted: '17 Aug 2026',
        email: 'nabila.tabassum@student.edu',
        phone: '+880 1710-556677',
        session: '2022–2023',
        graduation: '2026',
        remarks: 'Required for scholarship application.',
        genStatus: 'Pending',
        genRemarks: '',
    },
    {
        id: 'OD-2026-0207',
        studentName: 'Tanvir Islam Shuvo',
        studentId: '2022831031',
        department: 'Computer Science',
        program: 'B.Sc. in Computer Science',
        document: 'Transcript',
        deliveryType: 'Normal',
        submitted: '14 Aug 2026',
        email: 'tanvir.shuvo@student.edu',
        phone: '+880 1XXX-XXXXXX',
        session: '2022–2023',
        graduation: '2026',
        remarks: 'Transcript generated and ready for verification.',
        genStatus: 'Completed',
        genRemarks: '',
    },
    {
        id: 'OD-2026-0206',
        studentName: 'Sadia Afrin Mim',
        studentId: '2022831012',
        department: 'Software Engineering',
        program: 'B.Sc. in Software Engineering',
        document: 'Certificate',
        deliveryType: 'Express',
        submitted: '13 Aug 2026',
        email: 'sadia.mim@student.edu',
        phone: '+880 1XXX-XXXXXX',
        session: '2022–2023',
        graduation: '2026',
        remarks: 'Certificate generated and ready for verification.',
        genStatus: 'Completed',
        genRemarks: '',
    },
]

const ACTION_TO_STATUS = {
    accept: 'Completed',
    reject: 'Rejected',
    sendBack: 'Sent Back',
    editRequest: 'Edit Requested',
}

function loadOverrides() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        return raw ? JSON.parse(raw) : {}
    } catch {
        return {}
    }
}

function saveOverrides(overrides) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides))
}

function mergeRequest(seed, overrides) {
    const override = overrides[seed.id]
    return override ? { ...seed, ...override } : seed
}

// ASSUMPTION: no real generation-office staff identity was provided.
// Placeholder actor — replace once real staff data exists.
function generationActor() {
    return getCurrentStaffActor({
        officerName: 'Registrar Staff',
        officerId: 'GEN001',
        designation: 'Document Generation Officer',
    })
}

function receivedActivity(request) {
    return createRequestActivityEntry({
        requestId: request.id,
        stage: GENERATION_STAGE,
        office: GENERATION_OFFICE,
        action: 'Application Received',
        officerName: '',
        officerId: '',
        designation: 'Generation Queue',
        fromOffice: 'Controller of Examinations Office',
        toOffice: GENERATION_OFFICE,
        remarks: 'Application forwarded to the Document Generation Office after controller approval.',
        timestamp: request.submitted,
    })
}

function historicalGenerationAction(request) {
    if (!request.genStatus || request.genStatus === 'Pending') return null

    const actionMap = {
        Completed: {
            action: 'PDF Generated',
            toOffice: 'Document Verification Office',
            remarks: request.genRemarks || 'Document generated and forwarded for verification.',
        },
        Rejected: {
            action: 'Rejected',
            toOffice: 'Application Closed',
            remarks: request.genRemarks || 'Application rejected during document generation.',
        },
        'Sent Back': {
            action: 'Sent Back',
            toOffice: 'Controller of Examinations Office',
            remarks: request.genRemarks || 'Sent back to the Controller of Examinations Office.',
        },
        'Edit Requested': {
            action: 'Edit Requested',
            toOffice: 'Student',
            remarks: request.genRemarks || 'Student correction requested before document generation can continue.',
        },
    }

    const config = actionMap[request.genStatus]
    if (!config) return null

    const actor = generationActor()
    return createRequestActivityEntry({
        requestId: request.id,
        stage: GENERATION_STAGE,
        office: GENERATION_OFFICE,
        action: config.action,
        ...actor,
        fromOffice: GENERATION_OFFICE,
        toOffice: config.toOffice,
        remarks: config.remarks,
        timestamp: request.submitted,
    })
}

function ensureActivityLog(request) {
    if (Array.isArray(request.activityLog) && request.activityLog.length) return request

    const first = receivedActivity(request)
    const historical = historicalGenerationAction(request)

    return {
        ...request,
        activityLog: historical ? [first, historical] : [first],
    }
}

export function getDocumentGenerationRequests() {
    const overrides = loadOverrides()
    const generatedDocuments = getGeneratedDocuments()

    return SEED_REQUESTS.map((seed) => {
        const request = mergeRequest(seed, overrides)
        const generated = generatedDocuments.find((doc) => doc.requestId === request.id)

        return applySuperAdminOverride(
            ensureActivityLog({
                ...request,
                documentType: request.document,
                isGenerated: Boolean(generated),
                generatedDocumentId: generated?.id || null,
            }),
        )
    })
}

export function getDocumentGenerationRequestById(requestId) {
    return getDocumentGenerationRequests().find((request) => request.id === requestId) || null
}

function generationActionActivity(request, action, note) {
    const actor = generationActor()

    const actionMap = {
        accept: { action: 'PDF Generated', toOffice: 'Document Verification Office' },
        reject: { action: 'Rejected', toOffice: 'Application Closed' },
        sendBack: { action: 'Sent Back', toOffice: 'Controller of Examinations Office' },
        editRequest: { action: 'Edit Requested', toOffice: 'Student' },
    }

    const config = actionMap[action] || actionMap.editRequest

    return createRequestActivityEntry({
        requestId: request.id,
        stage: GENERATION_STAGE,
        office: GENERATION_OFFICE,
        action: config.action,
        ...actor,
        fromOffice: GENERATION_OFFICE,
        toOffice: config.toOffice,
        remarks: note || '',
        timestamp: new Date().toISOString(),
    })
}

export function updateDocumentGenerationRequest(requestId, action, note) {
    const status = ACTION_TO_STATUS[action]
    if (!status) return

    const currentRequest = getDocumentGenerationRequestById(requestId)
    if (!currentRequest) return

    const activityEntry = generationActionActivity(currentRequest, action, note)
    const activityLog = [...(currentRequest.activityLog || []), activityEntry]

    const overrides = loadOverrides()
    overrides[requestId] = {
        ...overrides[requestId],
        genStatus: status,
        genRemarks: note || '',
        activityLog,
    }
    saveOverrides(overrides)
}