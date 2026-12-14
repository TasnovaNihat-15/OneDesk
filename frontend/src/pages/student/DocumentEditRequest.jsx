import { ArrowLeft, ExternalLink, Upload, CheckCircle2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import StudentPageShell from '../../components/student/StudentPageShell.jsx'
import MockPaymentModal from '../../components/student/MockPaymentModal.jsx'
import {
  ProfileImagesCard,
  PaymentMethodModal,
  loadDraft,
  saveDraft,
  clearDraft,
} from '../../components/student/applicationFormParts.jsx'
import client from '../../services/api/client.js'
import { useApiData } from '../../hooks/useApiData.js'
import { label, toMoney } from '../../utils/applicationLabels.js'

const IMAGE_TYPES = 'image/jpeg,image/png'
const PDF_TYPES = 'application/pdf'
const ID_TYPES = 'image/jpeg,image/png,application/pdf'

// Field name = multipart field the backend expects. kind = attachments.kind in the database.
// Photo and signature are not here: they come from the student's profile and cannot be replaced.
const FIELD = {
  certificateScan: {
    kind: 'CERTIFICATE_SCAN',
    label: 'Certificate Scan Copy',
    accept: PDF_TYPES,
    note: 'PDF only, max 10 MB.',
  },
  gradesheetScan: {
    kind: 'GRADESHEET_SCAN',
    label: 'Gradesheet Scan Copy',
    accept: PDF_TYPES,
    note: 'PDF only, max 10 MB.',
  },
  nomineePhoto: {
    kind: 'NOMINEE_PHOTO',
    label: 'Nominee Photo',
    accept: IMAGE_TYPES,
    note: 'JPG or PNG, max 10 MB.',
  },
  nomineeId: {
    kind: 'NOMINEE_ID',
    label: 'ID document file',
    accept: ID_TYPES,
    note: 'JPG, PNG or PDF, max 10 MB.',
  },
}

const NOMINEE_FIELDS = ['nomineePhoto', 'nomineeId']

// Mirrors requiredFieldsFor in services/submission.js. If one changes, change the other.
function uploadFieldsFor(request) {
  if (request.documentType === 'TRANSCRIPT') {
    return ['certificateScan', 'gradesheetScan']
  }

  if (
    request.documentType === 'CERTIFICATE' &&
    request.certificateType === 'ORIGINAL'
  ) {
    return ['certificateScan']
  }

  return []
}

// For a Certificate the scan is the Provisional Certificate, and photos are accepted too.
function fieldConfig(field, request) {
  if (field === 'certificateScan' && request.documentType === 'CERTIFICATE') {
    return {
      ...FIELD.certificateScan,
      label: 'Provisional Certificate scan',
      accept: 'application/pdf,image/jpeg,image/png',
      note: 'PDF, JPG or PNG, max 10 MB.',
    }
  }

  return FIELD[field]
}

export default function DocumentEditRequest() {
  const navigate = useNavigate()
  const { requestId } = useParams()

  const { data: request, loading, error } = useApiData(
    () => client.get(`/applications/${requestId}`).then((res) => res.data),
    [requestId],
  )

  if (loading || !request) {
    return (
      <StudentPageShell title={loading ? 'Loading…' : 'Request Not Found'}>
        {!loading && (
          <>
            <p className="mb-5 text-sm text-muted">
              {error?.response?.data?.message ??
                'The request you are trying to edit could not be found.'}
            </p>

            <BackButton onClick={() => navigate('/student/requests')}>
              Back to My Requests
            </BackButton>
          </>
        )}
      </StudentPageShell>
    )
  }

  if (request.status !== 'EDIT_REQUESTED') {
    return (
      <StudentPageShell title="Edit Application">
        <p className="mb-5 text-sm text-muted">
          This application has no pending correction request.
        </p>

        <BackButton onClick={() => navigate(`/student/requests/${request.id}`)}>
          Back to Request Details
        </BackButton>
      </StudentPageShell>
    )
  }

  return <EditForm request={request} />
}

function EditForm({ request }) {
  const navigate = useNavigate()
  const contact = request.formData?.contact ?? {}
  const nominee = request.formData?.nominee ?? null

  // One draft per application, so typed text survives a reload or leaving the page.
  const draftKey = `onedesk:draft:EDIT:${request.id}`
  const [draft] = useState(() => loadDraft(draftKey))

  const [form, setForm] = useState(() => ({
    email: contact.email ?? '',
    phone: contact.phone ?? '',
    nationality: contact.nationality ?? '',
    presentAddress: contact.presentAddress ?? '',
    permanentAddress: contact.permanentAddress ?? '',
    additionalDetails: request.formData?.additionalDetails ?? '',
    hasNominee: Boolean(nominee),
    nomineeName: nominee?.name ?? '',
    nomineePhone: nominee?.phone ?? '',
    nomineeEmail: nominee?.email ?? '',
    nomineeIdType: nominee?.idDocumentType ?? 'Student ID',
    ...(draft?.form ?? {}),
  }))

  const [files, setFiles] = useState({})
  // A missing entry means "keep the current file".

  const [remark, setRemark] = useState(draft?.remark ?? '')
  const [repay, setRepay] = useState(draft?.repay ?? null)
  // { attemptId, status } once paid.

  const [payStep, setPayStep] = useState(null)
  // null | 'method' | 'mock'

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  // Save the paid attempt so the student does not have to pay again after a reload.
  useEffect(() => {
    saveDraft(draftKey, { form, remark, repay })
  }, [draftKey, form, remark, repay])

  const lastEditRequest = [...request.timeline]
    .reverse()
    .find((entry) => entry.type === 'EDIT_REQUEST')

  const lastPayment = request.payments.at(-1)
  const uploadFields = uploadFieldsFor(request)

  // Only a failed or timed-out payment can be paid again. The server enforces this too.
  const needsPayment = ['MISMATCH', 'TIMEOUT'].includes(
    lastPayment?.verificationStatus,
  )

  const existing = (field) =>
    request.attachments.find((a) => a.kind === FIELD[field].kind)

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function updateFile(field, file) {
    setFiles((current) => ({ ...current, [field]: file }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (submitting) return

    setSubmitting(true)
    setSubmitError('')

    try {
      const body = new FormData()

      for (const key of [
        'email',
        'phone',
        'nationality',
        'presentAddress',
        'permanentAddress',
        'additionalDetails',
      ]) {
        body.append(key, form[key] ?? '')
      }

      body.append('hasNominee', String(form.hasNominee))

      if (form.hasNominee) {
        body.append('nomineeName', form.nomineeName)
        body.append('nomineePhone', form.nomineePhone)
        body.append('nomineeEmail', form.nomineeEmail)
        body.append('nomineeIdType', form.nomineeIdType)
      }

      if (remark.trim()) {
        body.append('remark', remark.trim())
      }

      // Include payment details only after the student has completed payment.
      if (repay) {
        body.append('paymentMethod', 'MFS')
        body.append('attemptId', String(repay.attemptId))
      }

      for (const [field, file] of Object.entries(files)) {
        if (!file) continue
        if (NOMINEE_FIELDS.includes(field) && !form.hasNominee) continue

        body.append(field, file)
      }

      await client.post(`/applications/${request.id}/resubmit`, body)

      clearDraft(draftKey)
      navigate(`/student/requests/${request.id}`)
    } catch (err) {
      const msg =
        err.response?.data?.message ??
        'Resubmission failed. Please try again.'

      if (/payment/i.test(msg)) {
        setRepay(null)
      }

      setSubmitError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <StudentPageShell title="Edit Application">
      <form onSubmit={handleSubmit} className="space-y-6">
        <BackButton onClick={() => navigate(`/student/requests/${request.id}`)}>
          Back
        </BackButton>

        <Section title="Officer's Reason">
          <div className="md:col-span-3 rounded-xl bg-[#FFF8EC] border border-[#F2DFC1] p-4 text-sm font-medium text-[#7C6849]">
            {lastEditRequest?.remark ||
              'An officer has requested corrections in this application.'}
          </div>
        </Section>

        <Section title="Application Information">
          <ReadOnly label="Application No" value={request.applicationNo} />
          <ReadOnly label="Document Type" value={label(request.documentType)} />
          <ReadOnly label="Name" value={request.student.name} />
          <ReadOnly
            label="Registration Number"
            value={request.student.registrationNo}
          />
          <ReadOnly
            label="Department Code"
            value={request.student.departmentCode}
          />
          <ReadOnly label="Session" value={request.student.sessionYear} />
          <ReadOnly label="Degree" value={request.student.degree} />

          {request.semesters.length > 0 && (
            <ReadOnly
              label="Semesters"
              value={request.semesters.map((s) => s.name).join(', ')}
            />
          )}
        </Section>

        <ProfileImagesCard />

        <p className="-mt-3 text-xs italic text-[#65758B]">
          Your photo and signature come from your university profile and cannot
          be changed here. If the officer flagged one of them, contact the Exam
          Office.
        </p>

        <Section title="Contact Information">
          <Field label="Email" required>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              className="form-input"
            />
          </Field>

          <Field label="Phone" required>
            <input
              required
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              className="form-input"
            />
          </Field>

          <Field label="Nationality">
            <input
              value={form.nationality}
              onChange={(e) => updateField('nationality', e.target.value)}
              className="form-input"
            />
          </Field>

          <Field label="Present Address">
            <textarea
              rows="3"
              value={form.presentAddress}
              onChange={(e) => updateField('presentAddress', e.target.value)}
              className="form-input resize-none"
            />
          </Field>

          <Field label="Permanent Address">
            <textarea
              rows="3"
              value={form.permanentAddress}
              readOnly
              className="form-input resize-none bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>

          <Field label="Additional Details">
            <textarea
              rows="3"
              value={form.additionalDetails}
              onChange={(e) => updateField('additionalDetails', e.target.value)}
              className="form-input resize-none"
            />
          </Field>
        </Section>

        {uploadFields.length > 0 && (
          <Section title="Required Attachments">
            {uploadFields.map((field) => (
              <AttachmentField
                key={field}
                config={fieldConfig(field, request)}
                applicationId={request.id}
                existing={existing(field)}
                file={files[field]}
                onChange={(file) => updateFile(field, file)}
              />
            ))}
          </Section>
        )}

        <section className="rounded-2xl border bg-white p-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <h2 className="text-xl font-black">Nominee Information</h2>

            <div className="inline-flex rounded-xl border border-[#DDE6F3] bg-[#F7F9FC] p-1 self-start">
              <ToggleButton
                selected={form.hasNominee}
                onClick={() => updateField('hasNominee', true)}
              >
                Yes
              </ToggleButton>

              <ToggleButton
                selected={!form.hasNominee}
                onClick={() => updateField('hasNominee', false)}
              >
                No
              </ToggleButton>
            </div>
          </div>

          {form.hasNominee && (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
              <Field label="Nominee Name" required>
                <input
                  required
                  value={form.nomineeName}
                  onChange={(e) => updateField('nomineeName', e.target.value)}
                  className="form-input"
                />
              </Field>

              <Field label="Nominee Phone" required>
                <input
                  required
                  value={form.nomineePhone}
                  onChange={(e) => updateField('nomineePhone', e.target.value)}
                  className="form-input"
                />
              </Field>

              <Field label="Nominee Email" required>
                <input
                  type="email"
                  required
                  value={form.nomineeEmail}
                  onChange={(e) => updateField('nomineeEmail', e.target.value)}
                  className="form-input"
                />
              </Field>

              <Field label="ID document type" required>
                <select
                  value={form.nomineeIdType}
                  onChange={(e) => updateField('nomineeIdType', e.target.value)}
                  className="form-input"
                >
                  <option value="Student ID">Student ID</option>
                  <option value="NID">NID</option>
                </select>
              </Field>

              {NOMINEE_FIELDS.map((field) => (
                <AttachmentField
                  key={field}
                  config={fieldConfig(field, request)}
                  applicationId={request.id}
                  existing={existing(field)}
                  file={files[field]}
                  onChange={(file) => updateFile(field, file)}
                />
              ))}
            </div>
          )}
        </section>

        <Section title="Payment">
          {lastPayment && (
            <ReadOnly
              label="Last payment"
              value={`${toMoney(lastPayment.amount)} · ${label(lastPayment.method)} · ${label(lastPayment.verificationStatus)}`}
            />
          )}

          {needsPayment ? (
            <div className="md:col-span-2">
              <span className="block font-bold mb-2">Pay again</span>

              {repay ? (
                <div className="rounded-xl border border-[#BFE3EE] bg-[#E8F6FA] px-4 py-3 text-sm text-[#0E6F8A]">
                  <span className="font-bold">
                    {repay.status === 'SUCCESS'
                      ? 'New payment confirmed. It will be sent with your correction.'
                      : 'New payment could not be confirmed automatically. An officer will check it.'}
                  </span>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setPayStep('method')}
                    className="rounded-xl border border-primary/30 bg-white px-5 py-3 text-sm font-extrabold text-primary hover:bg-primary-soft"
                  >
                    Pay again
                  </button>

                  <p className="mt-2 text-xs italic text-[#65758B]">
                    Your last payment could not be verified, so a new payment
                    is needed.
                  </p>
                </>
              )}
            </div>
          ) : lastPayment?.verificationStatus === 'VERIFIED' ? (
            <div className="md:col-span-2 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 size={22} />
              </div>

              <div>
                <p className="font-bold text-emerald-800">
                  Payment Verified
                </p>
                <p className="text-sm text-emerald-700">
                  Your payment has been successfully verified. No further
                  payment is required.
                </p>
              </div>
            </div>
          ) : (
            <div className="md:col-span-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="font-bold text-amber-800">
                Payment Under Review
              </p>
              <p className="text-sm text-amber-700">
                An officer is checking your payment. You do not need to pay
                again.
              </p>
            </div>
          )}
        </Section>

        <PaymentMethodModal
          open={payStep === 'method'}
          amount={request.expectedFee ?? lastPayment?.amount ?? 0}
          onClose={() => setPayStep(null)}
          onPickBkash={() => setPayStep('mock')}
        />

        {payStep === 'mock' && (
          <MockPaymentModal
            method="MFS"
            attemptRequest={{ applicationId: request.id }}
            onCancel={() => setPayStep(null)}
            onComplete={({ attemptId, status }) => {
              setRepay({ attemptId, status })
              setPayStep(null)
            }}
          />
        )}

        <Section title="Note to the Officer (optional)">
          <div className="md:col-span-3">
            <textarea
              rows="3"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="form-input resize-none"
              placeholder="Explain what you corrected"
            />
          </div>
        </Section>

        {submitError && (
          <p className="rounded-lg border border-[#F3C6C6] bg-[#FFF0F0] px-4 py-3 text-sm font-bold text-[#B13A3A]">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 rounded-xl bg-primary text-white font-bold disabled:opacity-50"
        >
          {submitting ? 'Submitting…' : 'Submit Correction'}
        </button>
      </form>
    </StudentPageShell>
  )
}

function BackButton({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 text-sm font-extrabold text-primary"
    >
      <ArrowLeft size={16} />
      {children}
    </button>
  )
}

function Section({ title, children }) {
  return (
    <section className="rounded-2xl border bg-white p-6">
      <h2 className="text-xl font-black mb-5">{title}</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">{children}</div>
    </section>
  )
}

function Field({ label: text, required, children }) {
  return (
    <label className="block">
      <span className="block font-bold mb-2">
        {text} {required && <span className="text-[#E32643]">*</span>}
      </span>
      {children}
    </label>
  )
}

function ReadOnly({ label: text, value }) {
  return (
    <div>
      <span className="block font-bold mb-2">{text}</span>
      <input
        className="w-full rounded-xl border px-4 py-3 bg-gray-50"
        value={value ?? ''}
        readOnly
      />
    </div>
  )
}

function ToggleButton({ selected, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-w-[76px] px-4 py-2 rounded-lg text-xs font-extrabold transition-colors ${selected
        ? 'bg-primary text-white shadow-sm'
        : 'bg-transparent text-[#607089] hover:text-primary'
        }`}
    >
      {children}
    </button>
  )
}

// Shows the file already on the application. Picking a file replaces it on submit.
function AttachmentField({ config, applicationId, existing, file, onChange }) {
  const inputId = `upload-${config.kind.toLowerCase()}`

  return (
    <div>
      <span className="block font-bold mb-2">
        {config.label} <span className="text-[#E32643">*</span>
      </span>

      <div className="rounded-xl border border-dashed border-[#CAD6E5] bg-white px-4 py-3 flex items-center gap-3">
        <span className="w-9 h-9 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
          <Upload size={17} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-[#607089]">
            {file
              ? `New: ${file.name}`
              : existing
                ? existing.fileName
                : 'No file yet'}
          </p>

          {!file && existing && (
            <a
              href={`/api/applications/${applicationId}/attachments/${existing.id}/file`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#2D68C4] hover:underline"
            >
              View current <ExternalLink size={11} />
            </a>
          )}
        </div>

        <label
          htmlFor={inputId}
          className="shrink-0 cursor-pointer text-xs font-extrabold text-primary hover:underline"
        >
          {file || existing ? 'Replace' : 'Choose file'}
        </label>

        {file && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="shrink-0 text-xs font-extrabold text-muted hover:underline"
          >
            Undo
          </button>
        )}

        <input
          id={inputId}
          type="file"
          accept={config.accept}
          required={!existing && !file}
          onChange={(event) => {
            onChange(event.target.files?.[0] ?? null)
            event.target.value = ''
            // Lets the same file be picked again after Undo.
          }}
          className="sr-only"
        />
      </div>

      <p className="mt-2 text-xs italic text-[#65758B]">
        Note: {config.note}
      </p>
    </div>
  )
}