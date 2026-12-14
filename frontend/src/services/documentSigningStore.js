import {
    getDocumentVerificationRequests,
    updateDocumentSigningRequest,
} from './documentVerificationStore.js'

export function getDocumentSigningRequests() {
    return getDocumentVerificationRequests()
        .filter((request) => request.verifyStatus === 'Completed')
        .map((request) => ({
            ...request,
            signingStatus: request.signingStatus || 'Pending',
            signingRemarks: request.signingRemarks || '',
            signedAt: request.signedAt || '',
            signedBy: request.signedBy || '',
            readyForCollectionAt: request.readyForCollectionAt || '',
        }))
}

export function getDocumentSigningRequestById(requestId) {
    return (
        getDocumentSigningRequests().find(
            (request) => request.id === requestId,
        ) || null
    )
}

export function performDocumentSigningAction(requestId, action, note = '') {
    return updateDocumentSigningRequest(requestId, action, note)
}