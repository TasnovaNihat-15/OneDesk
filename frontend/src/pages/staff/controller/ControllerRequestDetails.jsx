import { ArrowLeft, FileText, Paperclip } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import ControllerActionPanel from '../../../components/staff/controller/ControllerActionPanel.jsx'
import ControllerStatusBadge from '../../../components/staff/controller/ControllerStatusBadge.jsx'
import RequestActivityLog from '../../../components/staff/RequestActivityLog.jsx'
import { getControllerRequestById, updateControllerRequest } from '../../../services/controllerRequestStore.js'

function DetailItem({ label, value }) {
  return (
    <div>
      <p className="text-[11px] font-black uppercase tracking-[0.1em] text-muted">{label}</p>
      <p className="mt-1 text-sm font-bold text-ink break-words">{value || '—'}</p>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-6">
      <h2 className="text-lg font-black text-ink">{title}</h2>
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-5">
        {children}
      </div>
    </section>
  )
}

function attachmentsToEntries(attachments = {}) {
  return Object.entries(attachments).filter(([, value]) => Boolean(value))
}

function readableAttachmentLabel(key) {
  const map = {
    photo: 'Student Photo',
    certificate: 'Certificate Scan Copy',
    gradeSheet: 'Grade Sheet Scan Copy',
    result: 'Result / Grade Sheet',
    universityId: 'University ID',
    provisionalCertificate: 'Provisional Certificate',
    signature: 'Signature',
    nomineePhoto: 'Nominee Photo',
    nomineeId: 'Nominee ID Document',
  }
  return map[key] || key
}

function backRoute(documentType) {
  if (documentType === 'Transcript') return '/staff/controller/transcripts'
  if (documentType === 'Certificate') return '/staff/controller/certificates'
  return '/staff/controller/grade-sheets'
}

export default function ControllerRequestDetails() {
  const { requestId } = useParams()
  const navigate = useNavigate()
  const [request, setRequest] = useState(null)

  function refresh() {
    setRequest(getControllerRequestById(requestId))
  }

  useEffect(() => {
    refresh()
  }, [requestId])

  const data = request?.applicationData || {}
  const attachments = useMemo(() => attachmentsToEntries(data.attachments), [data.attachments])

  if (!request) {
    return (
      <StaffLayout eyebrow="Controller of Examinations Office" title="Application Not Found">
        <div className="mt-8 rounded-2xl border border-[#E2EAF5] bg-white p-8 text-center">
          <p className="text-sm text-muted">The requested application could not be found.</p>
          <button onClick={() => navigate('/staff/controller/dashboard')} className="mt-4 text-sm font-extrabold text-primary">Back to Dashboard</button>
        </div>
      </StaffLayout>
    )
  }

  function handleAction(action, note) {
    updateControllerRequest(request.id, action, note)
    refresh()
  }

  return (
    <StaffLayout
      eyebrow="Application Scrutiny"
      title={`${request.documentType} Application`}
      description={`Review the submitted application and supporting information before taking an action.`}
    >
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link to={backRoute(request.documentType)} className="inline-flex items-center gap-2 text-sm font-extrabold text-primary">
          <ArrowLeft size={17} />
          Back to {request.documentType} Requests
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <RequestActivityLog request={request} />
          <ControllerStatusBadge status={request.controllerStatus} />
        </div>
      </div>

      <section className="mt-5 rounded-2xl border border-[#D7E3F3] bg-[#F7FAFF] p-5 sm:p-6">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-primary">{request.id}</p>
            <h2 className="mt-2 text-xl font-black text-ink">{request.studentName}</h2>
            <p className="mt-1 text-sm text-muted">{request.studentId} · {request.departmentCode || '—'}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 xl:min-w-[560px]">
            <DetailItem label="Document" value={request.documentType} />
            <DetailItem label="Submitted" value={request.submittedAt} />
            <DetailItem label="Delivery" value={request.deliveryType} />
            <DetailItem label="Payable" value={request.payableAmount ? `৳${request.payableAmount}` : '—'} />
          </div>
        </div>

        {request.controllerRemarks && (
          <div className="mt-5 rounded-xl border border-[#DDE6F3] bg-white px-4 py-3">
            <p className="text-xs font-black text-muted">LATEST CONTROLLER REMARKS</p>
            <p className="mt-1 text-sm text-ink">{request.controllerRemarks}</p>
          </div>
        )}

        <ControllerActionPanel request={request} onAction={handleAction} />
      </section>

      <div className="mt-5 space-y-5">
        <Section title="Personal Information">
          <DetailItem label="Name" value={data.name || request.studentName} />
          <DetailItem label="Father Name" value={data.fatherName} />
          <DetailItem label="Mother Name" value={data.motherName} />
          <DetailItem label="Email" value={data.email} />
          <DetailItem label="Phone" value={data.phone} />
          <DetailItem label="Nationality" value={data.nationality} />
          <DetailItem label="Present Address" value={data.presentAddress} />
          <DetailItem label="Permanent Address" value={data.permanentAddress} />
          {request.documentType === 'Certificate' && data.nameBangla && <DetailItem label="Name (Bangla)" value={data.nameBangla} />}
          {request.documentType === 'Certificate' && data.fatherNameBangla && <DetailItem label="Father Name (Bangla)" value={data.fatherNameBangla} />}
        </Section>

        <Section title="Academic Information">
          <DetailItem label="Registration Number" value={data.registrationNumber || request.studentId} />
          <DetailItem label="Session" value={data.session} />
          <DetailItem label="Degree" value={data.degree} />
          <DetailItem label="School" value={data.school} />
          <DetailItem label="Department / Discipline" value={data.discipline || data.departmentCode || request.departmentCode} />
        </Section>

        {request.documentType === 'Transcript' && (
          <Section title="Transcript Information">
            <DetailItem label="Delivery Type" value={request.deliveryType} />
            <DetailItem label="Copies" value={request.copies} />
            <DetailItem label="Rate" value={data.rate ? `৳${data.rate}` : '—'} />
            <DetailItem label="Payable Amount" value={request.payableAmount ? `৳${request.payableAmount}` : '—'} />
            <DetailItem label="Expected Delivery Date" value={request.expectedDeliveryDate} />
            <DetailItem label="Additional Details" value={data.additionalDetails || request.remarks} />
          </Section>
        )}

        {request.documentType === 'Certificate' && (
          <Section title="Certificate Information">
            <DetailItem label="Certificate Type" value={request.certificateType || data.certificateType} />
            <DetailItem label="Examination Name" value={data.examinationName} />
            <DetailItem label="Examination Year" value={data.examinationYear} />
            <DetailItem label="Completed Credits" value={data.completedCredits} />
            <DetailItem label="CGPA" value={data.cgpa} />
            <DetailItem label="Letter Grade" value={data.letterGrade} />
            <DetailItem label="Delivery Type" value={request.deliveryType} />
            <DetailItem label="Copies" value={request.copies} />
            <DetailItem label="Rate" value={data.rate ? `৳${data.rate}` : '—'} />
            <DetailItem label="Payable Amount" value={request.payableAmount ? `৳${request.payableAmount}` : '—'} />
            <DetailItem label="Expected Delivery Date" value={request.expectedDeliveryDate} />
          </Section>
        )}

        {request.documentType === 'Grade Sheet' && (
          <Section title="Grade Sheet Information">
            <DetailItem label="Selected Semesters" value={Array.isArray(data.selectedSemesters) ? data.selectedSemesters.join(', ') : request.semester} />
            <DetailItem label="Delivery Type" value={request.deliveryType} />
            <DetailItem label="Rate (Per Semester)" value={data.rate ? `৳${data.rate}` : '—'} />
            <DetailItem label="Payable Amount" value={request.payableAmount ? `৳${request.payableAmount}` : '—'} />
            <DetailItem label="Expected Delivery Date" value={request.expectedDeliveryDate} />
            <DetailItem label="Additional Details" value={data.additionalDetails || request.remarks} />
          </Section>
        )}

        {data.nomineeEnabled && (
          <Section title="Nominee Information">
            <DetailItem label="Nominee Name" value={data.nomineeName} />
            <DetailItem label="Nominee Phone" value={data.nomineePhone} />
            <DetailItem label="Nominee Email" value={data.nomineeEmail} />
            <DetailItem label="ID Document Type" value={data.nomineeIdType} />
          </Section>
        )}

        <section className="rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Paperclip size={18} className="text-primary" />
            <h2 className="text-lg font-black text-ink">Submitted Attachments</h2>
          </div>
          {attachments.length ? (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {attachments.map(([key, filename]) => (
                <div key={key} className="rounded-xl border border-[#E2EAF5] bg-[#FAFCFF] px-4 py-3 flex items-start gap-3">
                  <FileText size={17} className="mt-0.5 text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-ink">{readableAttachmentLabel(key)}</p>
                    <p className="mt-1 text-xs text-muted break-all">{filename}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">No attachment metadata is available for this mock request.</p>
          )}
        </section>

        <section className="rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-black text-ink">Take Action</h2>
              <p className="mt-1 max-w-[650px] text-sm text-muted">
                Review the application details above, then accept, reject, send back, or request a correction from the student.
              </p>
            </div>
            <ControllerActionPanel request={request} onAction={handleAction} />
          </div>
        </section>
      </div>
    </StaffLayout>
  )
}