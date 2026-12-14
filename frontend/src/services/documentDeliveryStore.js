import {
    getDocumentVerificationRequests,
    updateDocumentDeliveryRequest,
} from './documentVerificationStore.js'

export function getDocumentDeliveryRequests() {
    return getDocumentVerificationRequests()
        .filter((request) => request.signingStatus === 'Signed')
        .map((request) => ({
            ...request,

            deliveryStatus:
                request.deliveryStatus || 'Ready for Collection',

            collectedAt:
                request.collectedAt || '',

            collectedBy:
                request.collectedBy || '',

            collectionRemarks:
                request.collectionRemarks || '',
        }))
}

export function getDocumentDeliveryRequestById(requestId) {
    return (
        getDocumentDeliveryRequests().find(
            (request) => request.id === requestId,
        ) || null
    )
}

export function performDocumentDeliveryAction(
    requestId,
    action,
    note = '',
) {
    return updateDocumentDeliveryRequest(
        requestId,
        action,
        note,
    )
}