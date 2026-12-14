import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import PasswordRevealModal from '../../../components/staff/superAdmin/PasswordRevealModal.jsx'
import { useApiData } from '../../../hooks/useApiData.js'
import { adminApi, apiMessage } from '../../../services/api/admin.js'
import { CLEARANCE_ROLES, DEPT_ROLES, OFFICE_LABELS, ROLE_LABELS } from './staffMeta.js'

const EMPTY = { loginId: '', name: '', email: '', role: '', designation: '', departmentId: '', clearanceOffice: '', password: '' }

function Field({ label, error, hint, required, children }) {
  return (
    <label className="block">
      <span className="text-xs font-black uppercase tracking-[0.08em] text-muted">{label}{required && <span className="text-[#B42318]"> *</span>}</span>
      <div className="mt-1.5">{children}</div>
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-bold text-[#B42318]">{error}</span>}
    </label>
  )
}

export default function SuperAdminStaffForm() {
  const { staffId } = useParams()
  const isEdit = Boolean(staffId)
  const navigate = useNavigate()
  const departments = useApiData(() => adminApi.departments(), [])
  const existing = useApiData(() => (isEdit ? adminApi.getStaff(staffId) : Promise.resolve(null)), [staffId])

  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [created, setCreated] = useState(null)

  useEffect(() => {
    const s = existing.data
    if (!s) return
    setValues({ ...EMPTY, loginId: s.loginId, name: s.name, email: s.email ?? '', role: s.role, designation: s.designation ?? '', departmentId: s.departmentId ? String(s.departmentId) : '', clearanceOffice: s.clearanceOffice ?? '' })
  }, [existing.data])

  const set = (key) => (e) => { setValues((v) => ({ ...v, [key]: e.target.value })); setErrors((er) => ({ ...er, [key]: undefined })) }
  const needsOffice = CLEARANCE_ROLES.includes(values.role)
  const needsDept = DEPT_ROLES.includes(values.role)

  async function submit(e) {
    e.preventDefault()
    setSaving(true); setErrors({}); setFormError('')
    const body = {
      name: values.name, email: values.email, designation: values.designation,
      departmentId: needsDept ? values.departmentId : '', clearanceOffice: needsOffice ? values.clearanceOffice : '',
    }
    try {
      if (isEdit) {
        await adminApi.updateStaff(staffId, body)
        navigate('/staff/super-admin/staff')
      } else {
        const res = await adminApi.createStaff({ ...body, loginId: values.loginId, role: values.role, password: values.password })
        setCreated({ loginId: res.staff.loginId, password: res.temporaryPassword ?? values.password })
      }
    } catch (err) {
      const data = err?.response?.data
      if (data?.field) setErrors({ [data.field]: data.message }); else setFormError(apiMessage(err))
    } finally { setSaving(false) }
  }

  return (
    <StaffLayout title={isEdit ? 'Edit staff' : 'New staff'} description={isEdit ? 'Update the staff profile. Login ID and role cannot be changed; create a new account for a different role.' : 'Create a staff account. The role decides which queue the person sees.'}>
      <Link to="/staff/super-admin/staff" className="mt-6 inline-flex items-center gap-2 text-sm font-extrabold text-primary"><ArrowLeft size={16} /> Back to staff</Link>
      {existing.error && <p className="mt-4 text-sm font-bold text-[#B42318]">{apiMessage(existing.error, 'Could not load staff member')}</p>}

      {!(isEdit && existing.loading) && !existing.error && (
        <form onSubmit={submit} className="mt-4 space-y-5">
          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Role" required error={errors.role}>
                <select className="form-input" value={values.role} onChange={set('role')} disabled={isEdit} required>
                  <option value="">Select role</option>
                  {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              <Field label="Login ID" required error={errors.loginId} hint="Letters, digits, - or _. Shown in capitals.">
                <input className="form-input" value={values.loginId} onChange={set('loginId')} disabled={isEdit} required maxLength={30} />
              </Field>
              <Field label="Full name" required error={errors.name}><input className="form-input" value={values.name} onChange={set('name')} required /></Field>
              <Field label="Email" error={errors.email}><input className="form-input" type="email" value={values.email} onChange={set('email')} /></Field>
              <Field label="Designation" error={errors.designation}><input className="form-input" value={values.designation} onChange={set('designation')} placeholder="e.g. Section Officer, Examination Section" /></Field>
              {needsOffice && (
                <Field label="Clearance office" required error={errors.clearanceOffice} hint="This person only sees tasks for this office.">
                  <select className="form-input" value={values.clearanceOffice} onChange={set('clearanceOffice')} required>
                    <option value="">Select office</option>
                    {Object.entries(OFFICE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Field>
              )}
              {needsDept && (
                <Field label="Department" required error={errors.departmentId} hint="This person only sees applications from this department.">
                  <select className="form-input" value={values.departmentId} onChange={set('departmentId')} required>
                    <option value="">Select department</option>
                    {(departments.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}
                  </select>
                </Field>
              )}
              {!isEdit && (
                <Field label="Initial password" error={errors.password} hint="Leave empty to generate one. It is shown once after saving.">
                  <input className="form-input" value={values.password} onChange={set('password')} autoComplete="off" placeholder="Auto-generate" />
                </Field>
              )}
            </div>
          </section>

          {formError && <p className="rounded-xl border border-[#F5D5D5] bg-[#FFF5F5] px-4 py-3 text-sm font-bold text-[#B42318]">{formError}</p>}
          <div className="flex justify-end gap-3">
            <Link to="/staff/super-admin/staff" className="inline-flex h-12 items-center rounded-xl border border-[#DDE6F2] bg-white px-5 text-sm font-extrabold text-ink">Cancel</Link>
            <button type="submit" disabled={saving} className="h-12 rounded-xl bg-primary px-6 text-sm font-extrabold text-white hover:bg-primary-dark disabled:opacity-60">{saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create staff'}</button>
          </div>
        </form>
      )}

      {created && <PasswordRevealModal title="Staff account created" loginId={created.loginId} password={created.password} onClose={() => navigate('/staff/super-admin/staff')} />}
    </StaffLayout>
  )
}
