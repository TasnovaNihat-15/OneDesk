import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import PasswordRevealModal from '../../../components/staff/superAdmin/PasswordRevealModal.jsx'
import { useApiData } from '../../../hooks/useApiData.js'
import { adminApi, apiMessage } from '../../../services/api/admin.js'

const EMPTY = {
  registrationNo: '', name: '', email: '', departmentId: '', sessionYear: '', currentSemester: '',
  degree: 'Bachelor of Science (Engineering)', fatherName: '', motherName: '', phone: '',
  nationality: 'Bangladeshi', presentAddress: '', permanentAddress: '', isResidential: false, password: '',
}

function Field({ label, error, hint, required, children }) {
  return (
    <label className="block">
      <span className="text-xs font-black uppercase tracking-[0.08em] text-muted">
        {label}{required && <span className="text-[#B42318]"> *</span>}
      </span>
      <div className="mt-1.5">{children}</div>
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-bold text-[#B42318]">{error}</span>}
    </label>
  )
}

function ImagePicker({ label, currentUrl, file, onChange, required, error }) {
  const [preview, setPreview] = useState(null)
  useEffect(() => {
    if (!file) { setPreview(null); return undefined }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  const shown = preview || currentUrl
  return (
    <div className="rounded-xl border border-[#DDE6F2] p-4">
      <p className="text-xs font-black uppercase tracking-[0.08em] text-muted">{label}{required && <span className="text-[#B42318]"> *</span>}</p>
      <div className="mt-3 flex items-center gap-4">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E3EAF4] bg-[#F8FAFD] text-xs text-muted">
          {shown ? <img src={shown} alt={label} className="h-full w-full object-contain" onError={(e) => { e.currentTarget.style.display = 'none' }} /> : 'None'}
        </div>
        <input type="file" accept="image/png,image/jpeg" onChange={(e) => onChange(e.target.files?.[0] ?? null)} className="min-w-0 text-xs" />
      </div>
      <p className="mt-2 text-xs text-muted">JPG or PNG, up to 2 MB.</p>
      {error && <p className="mt-1 text-xs font-bold text-[#B42318]">{error}</p>}
    </div>
  )
}

export default function SuperAdminStudentForm() {
  const { studentId } = useParams()
  const isEdit = Boolean(studentId)
  const navigate = useNavigate()

  const departments = useApiData(() => adminApi.departments(), [])
  const semesters = useApiData(() => adminApi.semesters(), [])
  const existing = useApiData(() => (isEdit ? adminApi.getStudent(studentId) : Promise.resolve(null)), [studentId])

  const [values, setValues] = useState(EMPTY)
  const [photo, setPhoto] = useState(null)
  const [signature, setSignature] = useState(null)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [created, setCreated] = useState(null)
  const [imageVersion, setImageVersion] = useState(Date.now())

  useEffect(() => {
    const s = existing.data
    if (!s) return
    setValues({
      ...EMPTY, registrationNo: s.registrationNo, name: s.name, email: s.email ?? '', departmentId: String(s.departmentId),
      sessionYear: s.sessionYear, currentSemester: s.currentSemester ?? '', degree: s.degree ?? '', fatherName: s.fatherName ?? '',
      motherName: s.motherName ?? '', phone: s.phone ?? '', nationality: s.nationality ?? '',
      presentAddress: s.presentAddress ?? '', permanentAddress: s.permanentAddress ?? '', isResidential: s.isResidential,
    })
  }, [existing.data])

  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
    setErrors((er) => ({ ...er, [key]: undefined }))
  }

  async function submit(e) {
    e.preventDefault()
    if (!isEdit && (!photo || !signature)) {
      setErrors({ ...(!photo && { photo: 'Photo is required' }), ...(!signature && { signature: 'Signature is required' }) })
      return
    }
    setSaving(true); setErrors({}); setFormError('')
    const body = { ...values, isResidential: String(values.isResidential), photo, signature }
    try {
      if (isEdit) {
        delete body.registrationNo; delete body.password
        await adminApi.updateStudent(studentId, body)
        setPhoto(null); setSignature(null); setImageVersion(Date.now())
        navigate('/staff/super-admin/students')
      } else {
        const res = await adminApi.createStudent(body)
        setCreated({ loginId: res.student.registrationNo, password: res.temporaryPassword ?? values.password, custom: !res.temporaryPassword })
      }
    } catch (err) {
      const data = err?.response?.data
      if (data?.field) setErrors({ [data.field]: data.message })
      else setFormError(apiMessage(err))
    } finally { setSaving(false) }
  }

  const loadingExisting = isEdit && existing.loading
  const text = (key, props = {}) => <input className="form-input" value={values[key]} onChange={set(key)} {...props} />

  return (
    <StaffLayout  title={isEdit ? 'Edit student' : 'New student'} description={isEdit ? 'Update the student profile. The registration number cannot be changed.' : 'Create a student account. The student can log in right away with the registration number.'}>
      <Link to="/staff/super-admin/students" className="mt-6 inline-flex items-center gap-2 text-sm font-extrabold text-primary"><ArrowLeft size={16} /> Back to students</Link>

      {existing.error && <p className="mt-4 text-sm font-bold text-[#B42318]">{apiMessage(existing.error, 'Could not load student')}</p>}

      {!loadingExisting && !existing.error && (
        <form onSubmit={submit} className="mt-4 space-y-5">
          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
            <h2 className="text-base font-black text-ink">Account</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <Field label="Registration number" required error={errors.registrationNo} hint="10 digits. This is the login ID.">
                {text('registrationNo', { disabled: isEdit, inputMode: 'numeric', maxLength: 10, required: true })}
              </Field>
              <Field label="Full name" required error={errors.name}>{text('name', { required: true })}</Field>
              <Field label="Email" required error={errors.email}>{text('email', { type: 'email', required: true })}</Field>
              {!isEdit && (
                <Field label="Initial password" error={errors.password} hint="Leave empty to generate one. It is shown once after saving.">
                  {text('password', { type: 'text', autoComplete: 'off', placeholder: 'Auto-generate' })}
                </Field>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
            <h2 className="text-base font-black text-ink">Academic information</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <Field label="Department" required error={errors.departmentId}>
                <select className="form-input" value={values.departmentId} onChange={set('departmentId')} required>
                  <option value="">Select department</option>
                  {(departments.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}
                </select>
              </Field>
              <Field label="Degree" required error={errors.degree}>{text('degree', { required: true })}</Field>
              <Field label="Session" required error={errors.sessionYear} hint="Format: 2022-23">{text('sessionYear', { placeholder: '2022-23', required: true })}</Field>
              <Field label="Current semester" required error={errors.currentSemester}>
                <select className="form-input" value={values.currentSemester} onChange={set('currentSemester')} required>
                  <option value="">Select semester</option>
                  {(semesters.data ?? []).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </Field>
            </div>
          </section>

          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
            <h2 className="text-base font-black text-ink">Personal information</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <Field label="Father's name" required error={errors.fatherName}>{text('fatherName', { required: true })}</Field>
              <Field label="Mother's name" required error={errors.motherName}>{text('motherName', { required: true })}</Field>
              <Field label="Phone" required error={errors.phone}>{text('phone', { type: 'tel', required: true })}</Field>
              <Field label="Nationality" error={errors.nationality}>{text('nationality')}</Field>
              <Field label="Present address" error={errors.presentAddress}>{text('presentAddress')}</Field>
              <Field label="Permanent address" error={errors.permanentAddress}>{text('permanentAddress')}</Field>
            </div>
            <label className="mt-5 flex items-center gap-3 text-sm font-bold text-ink">
              <input type="checkbox" checked={values.isResidential} onChange={set('isResidential')} className="h-4 w-4" />
              Residential student (lives in a hall)
            </label>
          </section>

          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
            <h2 className="text-base font-black text-ink">Photo and signature</h2>
            <p className="mt-1 text-sm text-muted">Required. Students cannot upload these themselves, and cannot submit document applications without both.</p>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <ImagePicker label="Photo" required={!isEdit} error={errors.photo} file={photo} onChange={(f) => { setPhoto(f); setErrors((er) => ({ ...er, photo: undefined })) }} currentUrl={isEdit && existing.data?.hasPhoto ? adminApi.studentImageUrl(studentId, 'photo', imageVersion) : null} />
              <ImagePicker label="Signature" required={!isEdit} error={errors.signature} file={signature} onChange={(f) => { setSignature(f); setErrors((er) => ({ ...er, signature: undefined })) }} currentUrl={isEdit && existing.data?.hasSignature ? adminApi.studentImageUrl(studentId, 'signature', imageVersion) : null} />
            </div>
          </section>

          {formError && <p className="rounded-xl border border-[#F5D5D5] bg-[#FFF5F5] px-4 py-3 text-sm font-bold text-[#B42318]">{formError}</p>}

          <div className="flex justify-end gap-3">
            <Link to="/staff/super-admin/students" className="inline-flex h-12 items-center rounded-xl border border-[#DDE6F2] bg-white px-5 text-sm font-extrabold text-ink">Cancel</Link>
            <button type="submit" disabled={saving} className="h-12 rounded-xl bg-primary px-6 text-sm font-extrabold text-white hover:bg-primary-dark disabled:opacity-60">
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create student'}
            </button>
          </div>
        </form>
      )}

      {created && (
        <PasswordRevealModal
          title="Student account created"
          loginId={created.loginId}
          password={created.password}
          onClose={() => navigate('/staff/super-admin/students')}
        />
      )}
    </StaffLayout>
  )
}
