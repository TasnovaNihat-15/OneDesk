import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import StudentPageShell from '../../../components/student/StudentPageShell.jsx'
import { useProfile } from '../../../hooks/useProfile.js'
import { applyForClearance, errorMessage } from '../../../services/clearanceApi.js'

export default function ClearanceApplication() {
  const navigate = useNavigate()
  const { profile, loading, error } = useProfile()
  const [submitted, setSubmitted] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  // Your details come from the university record. Nothing here is sent to the server:
  // it knows who you are from your login. Email and phone are changed on the Profile page.
  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setSubmitError('')
    try {
      setSubmitted(await applyForClearance())
    } catch (err) {
      setSubmitError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <StudentPageShell
  title="Apply for Clearance"
  description="Provide the information required to initiate your clearance request."
>
        <section className="max-w-[760px] rounded-[20px] border border-[#DCE8E2] bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-black text-ink">Application submitted successfully</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Your clearance request is now in the administrative workflow. You can follow its progress in My Requests.
          </p>
          <div className="mt-6 rounded-2xl bg-[#F7F9FC] border border-[#E4EAF3] p-5">
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#8A96A5]">Request ID</p>
            <p className="mt-1 font-extrabold text-ink">{submitted.clearanceNo}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/requests')}
            className="mt-6 px-5 py-3 rounded-xl bg-primary text-white text-sm font-extrabold"
          >
            View My Requests
          </button>
        </section>
      </StudentPageShell>
    )
  }

  const shell = (children) => (
    <StudentPageShell
      title="Apply for Clearance"
      description="Provide the information required to initiate your clearance request."
    >
      {children}
    </StudentPageShell>
  )

  if (loading) return shell(<p className="text-sm font-bold text-muted">Loading your details...</p>)
  if (error) return shell(<p className="text-sm font-bold text-red-600">Could not load your details.</p>)

  return shell(
    <section className="rounded-[10px] border border-[#E2EAF5] bg-white p-6 sm:p-7">
      <h2 className="text-xl sm:text-2xl font-black text-ink pb-4 border-b border-[#E4EAF3]">Personal Information</h2>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="grid md:grid-cols-2 gap-5">
          <Field label="Full Name" required>
            <ReadOnly value={(profile.name || '').toUpperCase()} />
          </Field>
          <Field label="Registration No" required>
            <ReadOnly value={profile.loginId} />
          </Field>
          <Field label="Email">
            <ReadOnly value={profile.email || ''} />
          </Field>
          <Field label="Phone">
            <ReadOnly value={profile.phone || ''} />
          </Field>
          <Field label="Department Code" required>
            <ReadOnly value={profile.departmentCode || ''} />
          </Field>
          <Field label="School">
            <ReadOnly value={profile.school || ''} />
          </Field>
        </div>

        <Field label="Permanent Address">
          <textarea
            value={profile.permanentAddress || ''}
            readOnly
            aria-readonly="true"
            rows="4"
            className="form-input resize-none bg-[#F0F4F8] cursor-not-allowed"
          />
        </Field>

        <p className="text-xs text-muted">To change your email or phone, update them on your Profile page first.</p>

        {submitError && (
          <p className="rounded-xl border border-[#F1CFCF] bg-[#FFF5F5] px-4 py-3 text-sm font-bold text-[#B42318]">
            {submitError}
          </p>
        )}

        <div className="pt-4 border-t border-[#E4EAF3] flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/student/apply')} className="px-5 py-3 rounded-xl border border-[#DDE6F3] bg-white text-[#536176] text-sm font-extrabold">
            Go Back
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-3 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-primary-dark transition-colors disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </form>
    </section>,
  )
}

function ReadOnly({ value }) {
  return <input value={value} readOnly aria-readonly="true" className="form-input bg-[#F0F4F8] cursor-not-allowed" />
}

function Field({ label, required, children }) {
  return (
    <label className="block">
      <span className="text-sm sm:text-base font-medium text-ink">
        {label} {required && <span className="text-[#E32643]">*</span>}
      </span>
      <div className="mt-2">{children}</div>
    </label>
  )
}
