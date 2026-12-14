import { ArrowLeft, CheckCircle2, FileText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import StudentPageShell from '../../../components/student/StudentPageShell.jsx'
import MockPaymentModal from '../../../components/student/MockPaymentModal.jsx'
import client from '../../../services/api/client.js'
import {
  AttachmentField,
  Field,
  SectionDivider,
  SectionTitle,
  ToggleButton,
  DeliveryNoticeModal,
  DeliveryNoticeBox,
  PaymentMethodModal,
  InfoCard,
  InfoGrid,
  RouteCard,
  AttachmentsCard,
  PreviewLayout,
  ProfileImagesCard,
  FIELD_KIND,
  loadDraft,
  saveDraft,
  clearDraft,
} from '../../../components/student/applicationFormParts.jsx'

const TIER_LABEL = { REGULAR: 'Normal', URGENT: 'Express' }
const IMAGE_TYPES = 'image/jpeg,image/png'
const PDF_TYPES = 'application/pdf'
const ID_TYPES = 'image/jpeg,image/png,application/pdf'

function formatFuture(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

// Loads everything the form needs in one call, then renders the form once it has the data.
export default function TranscriptApplicationForm() {
  const [state, setState] = useState({
    init: null,
    loading: true,
    error: '',
  })

  useEffect(() => {
    let cancelled = false

    client
      .get('/applications/form-init', {
        params: { documentType: 'TRANSCRIPT' },
      })
      .then(({ data }) => {
        if (!cancelled) {
          setState({ init: data, loading: false, error: '' })
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            init: null,
            loading: false,
            error: err.response?.data?.message ?? 'Could not load the form.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  const message = state.loading
    ? 'Loading…'
    : state.error ||
    (state.init?.blocked
      ? state.init.blocked.message ?? 'You cannot apply right now.'
      : '')

  if (message) {
    return (
      <StudentPageShell
        eyebrow="Document Applications"
        title="Apply for Transcript"
        description=""
      >
        <div className="rounded-2xl border border-[#E2EAF5] bg-white p-8 text-center">
          <p className="text-sm text-muted">{message}</p>
        </div>
      </StudentPageShell>
    )
  }

  return <TranscriptForm init={state.init} />
}

function TranscriptForm({ init }) {
  const navigate = useNavigate()
  const { profile, previous: initPrevious, pricing } = init

  // One draft per student and document type, so another student on the same browser never sees it.
  const draftKey = `onedesk:draft:TRANSCRIPT:${profile.registrationNo}`
  const [draft] = useState(() => loadDraft(draftKey))

  const [form, setForm] = useState(() => ({
    email: profile.email ?? '',
    phone: profile.phone ?? '',
    nationality: profile.nationality ?? '',
    presentAddress: profile.presentAddress ?? '',
    permanentAddress: profile.permanentAddress ?? '',
    serviceTier: '',
    copies: '1',
    additionalDetails: '',
    hasNominee: false,
    nomineeName: '',
    nomineePhone: '',
    nomineeEmail: '',
    nomineeIdType: 'Student ID',
    ...(draft?.form ?? {}),
  }))

  const [files, setFiles] = useState({})
  const [previewing, setPreviewing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitted, setSubmitted] = useState(null)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [pendingTier, setPendingTier] = useState('')
  const [noticeAccepted, setNoticeAccepted] = useState(
    draft?.noticeAccepted ?? false,
  )

  const [payStep, setPayStep] = useState(null) // null | 'method' | 'mock'
  const [paidAttempt, setPaidAttempt] = useState(null) // { id, fp } once the student has paid

  const [picked, setPicked] = useState(draft?.picked ?? {})
  const previous = { ...initPrevious, ...picked }

  useEffect(() => {
    saveDraft(draftKey, { form, noticeAccepted, picked })
  }, [draftKey, form, noticeAccepted, picked])

  const copiesNumber = Number(form.copies)
  const copiesValid =
    Number.isInteger(copiesNumber) &&
    copiesNumber >= 1 &&
    copiesNumber <= pricing.maxCopies

  const rate = pricing.rates[form.serviceTier] ?? 0
  const payableAmount = copiesValid ? rate * copiesNumber : 0
  const days = pricing.deliveryDays?.[form.serviceTier]
  const expectedDeliveryDate = days ? formatFuture(days) : ''

  // If the student changes tier or copies after paying, the old payment no longer matches.
  const feeFp = `${form.serviceTier}|${copiesNumber}`

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function updateFile(field, file, item) {
    setFiles((current) => ({ ...current, [field]: file }))
    if (item) {
      setPicked((current) => ({ ...current, [field]: item }))
    }
  }

  function handleTierChange(value) {
    if (value && !noticeAccepted) {
      setPendingTier(value)
      setNoticeOpen(true)
      return
    }

    updateField('serviceTier', value)
  }

  function acceptNotice() {
    updateField('serviceTier', pendingTier)
    setNoticeAccepted(true)
    setNoticeOpen(false)
  }

  function cancelNotice() {
    setPendingTier('')
    setNoticeOpen(false)
  }

  function attachmentItem(field, label) {
    const file = files[field]
    const prev = previous[field]

    return {
      label,
      field,
      kind: FIELD_KIND[field],
      file,
      id: file ? null : prev?.id ?? null,
      reused: !file && !!prev,
      name: file?.name ?? prev?.fileName ?? '—',
    }
  }

  function handlePreview(event) {
    event.preventDefault()
    setSubmitError('')
    setPreviewing(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function startPayment() {
    // Already paid for exactly this application (a previous submit failed): don't charge twice.
    if (paidAttempt && paidAttempt.fp === feeFp) {
      handleFinalSubmit(paidAttempt.id)
      return
    }

    setPayStep('method')
  }

  async function handleFinalSubmit(attemptId) {
    if (submitting) return

    setSubmitting(true)
    setSubmitError('')

    try {
      const body = new FormData()

      body.append('documentType', 'TRANSCRIPT')
      body.append('serviceTier', form.serviceTier)
      body.append('copies', String(copiesNumber))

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

      body.append('paymentMethod', 'MFS')
      body.append('attemptId', String(attemptId))

      // Photo and signature are NOT sent: the server attaches them from the student's profile.
      const fields = [
        'certificateScan',
        'gradesheetScan',
        ...(form.hasNominee ? ['nomineePhoto', 'nomineeId'] : []),
      ]

      for (const field of fields) {
        if (files[field]) {
          body.append(field, files[field])
        } else if (previous[field]) {
          body.append(`${field}From`, String(previous[field].id))
        }
      }

      const { data } = await client.post('/applications', body)

      clearDraft(draftKey)
      setSubmitted(data)
      setPreviewing(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      const msg =
        err.response?.data?.message ??
        'Submission failed. Please try again.'

      if (/payment/i.test(msg)) {
        setPaidAttempt(null)
      }

      setSubmitError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <StudentPageShell
        eyebrow="Document Applications"
        title="Transcript Application Submitted"
        description="Your transcript request has been recorded successfully."
      >
        <section className="max-w-[780px] rounded-[20px] border border-[#DCE6F5] bg-white p-6 sm:p-8 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-primary-soft text-primary flex items-center justify-center">
            <CheckCircle2 size={25} />
          </div>

          <h2 className="mt-5 text-2xl font-black text-ink">
            Application submitted successfully
          </h2>

          <p className="mt-2 text-sm leading-6 text-muted">
            You can follow the progress of this transcript request from My
            Requests.
          </p>

          {submitted.paymentStatus !== 'VERIFIED' && (
            <p className="mt-4 rounded-xl border border-[#F0D9A8] bg-[#FFF8EA] px-4 py-3 text-sm text-[#6B4E10]">
              Your payment could not be verified automatically. An officer
              will check it manually.
            </p>
          )}

          <div className="mt-6 rounded-2xl bg-[#F7F9FC] border border-[#E4EAF3] p-5">
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#8A96A5]">
              Application No
            </p>
            <p className="mt-1 font-extrabold text-ink">
              {submitted.applicationNo}
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/student/requests')}
            className="mt-6 px-5 py-3 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-primary-dark transition-colors"
          >
            View My Requests
          </button>
        </section>
      </StudentPageShell>
    )
  }

  if (previewing) {
    // Only these are uploads now. Photo and signature come from the profile.
    const attachmentItems = [
      attachmentItem('certificateScan', 'Certificate Scan Copy'),
      attachmentItem('gradesheetScan', 'Gradesheet Scan Copy'),
      ...(form.hasNominee
        ? [
          attachmentItem('nomineePhoto', 'Nominee Photo'),
          attachmentItem('nomineeId', 'Nominee ID'),
        ]
        : []),
    ]

    return (
      <StudentPageShell
        eyebrow="Document Applications"
        title="Transcript Application"
        description="Review everything below, then pay and submit."
      >
        <PreviewLayout
          feeRows={[
            ['Rate', `৳${rate} per copy`],
            ['Copies', copiesNumber],
            ['Delivery type', TIER_LABEL[form.serviceTier]],
          ]}
          payable={payableAmount}
          expectedDelivery={expectedDeliveryDate}
          error={submitError}
          submitting={submitting}
          onEdit={() => setPreviewing(false)}
          onSubmit={startPayment}
        >
          <InfoCard title="Application Summary">
            <InfoGrid
              items={[
                ['Document', 'Transcript'],
                ['Delivery Type', TIER_LABEL[form.serviceTier]],
                ['Copies', copiesNumber],
                ['Expected Delivery', expectedDeliveryDate],
              ]}
            />
            <DeliveryNoticeBox />
          </InfoCard>

          <RouteCard />

          <InfoCard title="Academic Information">
            <InfoGrid
              items={[
                ['Registration Number', profile.registrationNo],
                ['Session', profile.sessionYear],
                ['Degree', profile.degree],
                ['School', profile.school],
                ['Department Code', profile.departmentCode],
              ]}
            />
          </InfoCard>

          <InfoCard title="Personal Information">
            <InfoGrid
              items={[
                ['Name', profile.name],
                ["Father's Name", profile.fatherName],
                ["Mother's Name", profile.motherName],
                ['Email', form.email],
                ['Phone', form.phone],
                ['Nationality', form.nationality],
                ['Present Address', form.presentAddress],
                ['Permanent Address', form.permanentAddress],
              ]}
            />
          </InfoCard>

          <ProfileImagesCard />

          <InfoCard title="Nominee Information">
            {form.hasNominee ? (
              <InfoGrid
                items={[
                  ['Name', form.nomineeName],
                  ['Phone', form.nomineePhone],
                  ['Email', form.nomineeEmail],
                  ['ID Document Type', form.nomineeIdType],
                ]}
              />
            ) : (
              <p className="text-sm text-muted">No nominee added.</p>
            )}
          </InfoCard>

          <AttachmentsCard
            items={attachmentItems}
            disabled={payStep !== null}
            onPick={(field, item) => updateFile(field, null, item)}
          />
        </PreviewLayout>

        <PaymentMethodModal
          open={payStep === 'method'}
          amount={payableAmount}
          onClose={() => setPayStep(null)}
          onPickBkash={() => setPayStep('mock')}
        />

        {payStep === 'mock' && (
          <MockPaymentModal
            method="MFS"
            attemptRequest={{
              documentType: 'TRANSCRIPT',
              serviceTier: form.serviceTier,
              copies: String(copiesNumber),
            }}
            onCancel={() => setPayStep(null)}
            onComplete={({ attemptId }) => {
              setPaidAttempt({ id: attemptId, fp: feeFp })
              setPayStep(null)
              handleFinalSubmit(attemptId)
            }}
          />
        )}
      </StudentPageShell>
    )
  }

  return (
    <StudentPageShell
      eyebrow="Document Applications"
      title="Apply for Transcript"
      description="Complete the transcript application form after agreeing to the application terms and conditions."
    >
      <DeliveryNoticeModal
        open={noticeOpen}
        onCancel={cancelNotice}
        onAccept={acceptNotice}
      />

      <form
        onSubmit={handlePreview}
        className="rounded-[16px] border border-[#DDE6F3] bg-white p-5 sm:p-7 shadow-sm"
      >
        <SectionTitle>Personal Information</SectionTitle>

        <div className="mt-5 grid md:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-5">
          <Field label="Name" required>
            <input
              value={profile.name ?? ''}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>

          <Field label="Father Name" required>
            <input
              value={profile.fatherName ?? ''}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>

          <Field label="Mother Name" required>
            <input
              value={profile.motherName ?? ''}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>

          <Field label="Email" required>
            <input
              type="email"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              required
              className="form-input"
              placeholder="Enter email address"
            />
          </Field>

          <Field label="Phone" required>
            <input
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              required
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
              rows="4"
              value={form.presentAddress}
              onChange={(e) => updateField('presentAddress', e.target.value)}
              className="form-input resize-none"
            />
          </Field>

          <Field label="Permanent Address">
            <textarea
              rows="4"
              value={form.permanentAddress}
              readOnly
              className="form-input resize-none bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>
        </div>

        <div className="mt-6">
          <ProfileImagesCard />
        </div>

        <SectionDivider />
        <SectionTitle>Academic Information</SectionTitle>

        <div className="mt-5 grid md:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-5">
          <Field label="Registration Number" required>
            <input
              value={profile.registrationNo ?? ''}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>

          <Field label="Session" required>
            <input
              value={profile.sessionYear ?? ''}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>

          <Field label="Degree">
            <input
              value={profile.degree ?? ''}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>

          <Field label="School">
            <input
              value={profile.school ?? ''}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>

          <Field label="Department Code" required>
            <input
              value={profile.departmentCode ?? ''}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>
        </div>

        <SectionDivider />
        <SectionTitle>Document Information</SectionTitle>

        <div className="mt-5 grid md:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-5">
          <Field label="Delivery Type" required>
            <select
              value={form.serviceTier}
              onChange={(e) => handleTierChange(e.target.value)}
              required
              className="form-input"
            >
              <option value="">Select delivery type</option>
              <option value="REGULAR">
                Normal (৳{pricing.rates.REGULAR})
              </option>
              <option value="URGENT">
                Express (৳{pricing.rates.URGENT})
              </option>
            </select>
          </Field>

          <Field label="Copies" required>
            <input
              type="number"
              min="1"
              max={pricing.maxCopies}
              step="1"
              value={form.copies}
              onChange={(e) => updateField('copies', e.target.value)}
              required
              className="form-input"
            />
          </Field>

          <Field label="Rate" required>
            <input
              value={rate}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>

          <Field label="Payable Amount" required>
            <input
              value={payableAmount}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>

          <Field label="Expected Delivery Date">
            <input
              value={expectedDeliveryDate}
              readOnly
              className="form-input bg-[#F3F6FA] cursor-not-allowed"
            />
          </Field>
        </div>

        {expectedDeliveryDate && <DeliveryNoticeBox />}

        <SectionDivider />
        <SectionTitle>Additional Details</SectionTitle>

        <div className="mt-5">
          <Field label="Additional Details">
            <textarea
              rows="4"
              value={form.additionalDetails}
              onChange={(e) =>
                updateField('additionalDetails', e.target.value)
              }
              className="form-input resize-none"
              placeholder="Enter any additional details (optional)"
            />
          </Field>
        </div>

        <SectionDivider />
        <SectionTitle>Required Attachments</SectionTitle>

        <div className="mt-5 grid lg:grid-cols-2 gap-x-6 gap-y-6">
          <AttachmentField
            label="Certificate Scan Copy"
            required
            accept={PDF_TYPES}
            previous={previous.certificateScan}
            file={files.certificateScan}
            kind="CERTIFICATE_SCAN"
            onChange={(file, item) =>
              updateFile('certificateScan', file, item)
            }
            note="Please upload a scanned copy of your Provisional/Original Certificate. Make sure to scan both the front and back sides, merge them into a single PDF file, and upload it."
          />

          <AttachmentField
            label="Gradesheet Scan Copy"
            required
            accept={PDF_TYPES}
            previous={previous.gradesheetScan}
            file={files.gradesheetScan}
            kind="GRADESHEET_SCAN"
            onChange={(file, item) =>
              updateFile('gradesheetScan', file, item)
            }
            note="Please merge all of your grade sheets into a single PDF file and upload it."
          />
        </div>

        <SectionDivider />

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <SectionTitle>Nominee Information</SectionTitle>
            <p className="mt-1 text-sm text-muted">
              Select “Yes” to add nominee information. All nominee fields will
              become required.
            </p>
          </div>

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
          <div className="mt-5 space-y-6">
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-5">
              <Field label="Nominee Name" required>
                <input
                  value={form.nomineeName}
                  onChange={(e) =>
                    updateField('nomineeName', e.target.value)
                  }
                  required
                  className="form-input"
                  placeholder="Enter nominee name"
                />
              </Field>

              <Field label="Nominee Phone" required>
                <input
                  value={form.nomineePhone}
                  onChange={(e) =>
                    updateField('nomineePhone', e.target.value)
                  }
                  required
                  className="form-input"
                  placeholder="Enter nominee phone"
                />
              </Field>

              <Field label="Nominee Email" required>
                <input
                  type="email"
                  value={form.nomineeEmail}
                  onChange={(e) =>
                    updateField('nomineeEmail', e.target.value)
                  }
                  required
                  className="form-input"
                  placeholder="Enter nominee email"
                />
              </Field>
            </div>

            <AttachmentField
              label="Nominee Photo"
              required
              accept={IMAGE_TYPES}
              previous={previous.nomineePhoto}
              file={files.nomineePhoto}
              kind="NOMINEE_PHOTO"
              onChange={(file, item) =>
                updateFile('nomineePhoto', file, item)
              }
            />

            <div className="max-w-[460px]">
              <Field label="ID document type" required>
                <select
                  value={form.nomineeIdType}
                  onChange={(e) =>
                    updateField('nomineeIdType', e.target.value)
                  }
                  required
                  className="form-input"
                >
                  <option value="Student ID">Student ID</option>
                  <option value="NID">NID</option>
                </select>
              </Field>
            </div>

            <AttachmentField
              label="ID document file"
              required
              accept={ID_TYPES}
              previous={previous.nomineeId}
              file={files.nomineeId}
              kind="NOMINEE_ID"
              onChange={(file, item) => updateFile('nomineeId', file, item)}
            />
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-[#E4EAF3] flex flex-wrap gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-primary-dark transition-colors shadow-sm"
          >
            <FileText size={16} />
            Preview Application
          </button>

          <button
            type="button"
            onClick={() => navigate('/student/apply')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-primary/30 bg-white text-primary text-sm font-extrabold hover:bg-primary-soft transition-colors"
          >
            <ArrowLeft size={16} />
            Cancel
          </button>
        </div>
      </form>
    </StudentPageShell>
  )
}