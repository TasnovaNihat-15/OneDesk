const STORAGE_KEY = 'onedesk_demo_generated_documents'

const SEED_DOCUMENTS = [
    {
        id: 'GD-2026-0005',
        requestId: 'OD-2026-0207',
        studentName: 'Tanvir Islam Shuvo',
        studentId: '2022831031',
        document: 'Transcript',
        mode: 'Normal',
        generatedBy: 'Registrar Staff',
        generatedAt: '16 Aug 2026, 10:42 AM',
        verificationStatus: 'Pending Verification',
        signingStatus: 'Not Started',
    },
    {
        id: 'GD-2026-0004',
        requestId: 'OD-2026-0206',
        studentName: 'Sadia Afrin Mim',
        studentId: '2022831012',
        document: 'Certificate',
        mode: 'Express',
        generatedBy: 'Registrar Staff',
        generatedAt: '15 Aug 2026, 03:18 PM',
        verificationStatus: 'Pending Verification',
        signingStatus: 'Not Started',
    },
]

function loadDocuments() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY)

        if (!stored) {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(SEED_DOCUMENTS),
            )

            return SEED_DOCUMENTS
        }

        return JSON.parse(stored)
    } catch {
        return SEED_DOCUMENTS
    }
}

function saveDocuments(documents) {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(documents),
    )
}

export function getGeneratedDocuments() {
    return loadDocuments()
}

export function getGeneratedDocumentByRequestId(requestId) {
    return loadDocuments().find(
        (document) => document.requestId === requestId,
    )
}

export function createGeneratedDocument(request) {
    const documents = loadDocuments()

    const existing = documents.find(
        (document) => document.requestId === request.id,
    )

    if (existing) {
        return existing
    }

    const document = {
        id: `GD-2026-${String(documents.length + 1).padStart(4, '0')}`,
        requestId: request.id,
        studentName: request.studentName,
        studentId: request.studentId,
        document: request.document,
        mode: request.mode,
        generatedBy: 'Registrar Staff',
        generatedAt: new Date().toLocaleString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }),
        verificationStatus: 'Pending Verification',
        signingStatus: 'Not Started',
    }

    const updated = [document, ...documents]

    saveDocuments(updated)

    return document
}