
import client from './api/client'
import { formatDate, label } from '../utils/applicationLabels.js'

export const getMyApplications = () => client.get('/applications/mine').then((res) => res.data)

// API status -> the words StatusBadge already styles.
export const STAGE_NAME = {
    SCRUTINY_FRONT: 'Application Scrutiny',
    DEPT_HEAD: 'Department Head',
    CENTRAL_AUDIT: 'Central Audit',
    DOC_GENERATION: 'Document Generation',
    DOC_VERIFICATION: 'Document Verification',
    SIGNING: 'Signing',
    COUNTER_DELIVERY: 'Delivery Counter',
}

// API status -> the words StatusBadge already styles.
const STATUS_LABEL = {
    IN_PROGRESS: 'In Progress',
    EDIT_REQUESTED: 'Action Required',
    READY_FOR_COLLECTION: 'Ready for Collection',
    COLLECTED: 'Collected',
    REJECTED: 'Rejected',
}

function stageLabel(application) {
    if (application.status === 'COLLECTED') return 'Collected'
    if (application.status === 'REJECTED') return 'Rejected'
    return STAGE_NAME[application.currentStage] ?? label(application.currentStage)
}

// Same row shape as clearanceToRequestRow, so both kinds render in the same table.
export function applicationToRequestRow(application) {
    return {
        key: `application-${application.id}`,
        id: application.applicationNo,
        documentType: label(application.documentType),
        submittedAt: formatDate(application.submittedAt),
        applyDate: formatDate(application.submittedAt),
        status: STATUS_LABEL[application.status] ?? label(application.status),
        rawStatus: application.status,
        currentStage: stageLabel(application),
        expectedDeliveryDate: application.expectedDeliveryDate
            ? formatDate(application.expectedDeliveryDate)
            : null,
        detailsPath: `/student/requests/${application.id}`,
    }
}
