import ScrutinyQueuePage from '../../../components/staff/applicationVerification/ScrutinyQueuePage.jsx'

const pageConfig = {
    Transcript: { title: 'Transcript Requests'},
    Certificate: { title: 'Certificate Requests'},
    'Grade Sheet': { title: 'Grade Sheet Requests'},
}

export default function ApplicationVerificationRequestList({ documentType }) {
    const config = pageConfig[documentType]
    return <ScrutinyQueuePage documentType={documentType} title={config.title} description={config.description} />
}