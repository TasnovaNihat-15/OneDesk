import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronDown, KeyRound, Pencil, PenLine } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import PasswordRevealModal from '../../../components/staff/superAdmin/PasswordRevealModal.jsx'
import { useApiData } from '../../../hooks/useApiData.js'
import { adminApi, apiMessage } from '../../../services/api/admin.js'

const label = (v) => String(v ?? '').toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
const date = (v) => (v ? new Date(String(v).replace(' ', 'T')).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-')

function Info({ name, value }) {
  return (
    <div>
      <p className="text-xs font-black uppercase tracking-[0.08em] text-muted">{name}</p>
      <p className="mt-1 text-sm font-extrabold text-ink">{value || '-'}</p>
    </div>
  )
}

function SemesterCard({ sem, studentId }) {
  const [open, setOpen] = useState(false)
  const empty = sem.courses.length === 0
  return (
    <div className="rounded-xl border border-[#E3EAF4]">
      <button type="button" onClick={() => !empty && setOpen((o) => !o)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="flex-1">
          <span className="block text-sm font-extrabold text-ink">{sem.name}</span>
          <span className="block text-xs text-muted">{empty ? 'No results entered' : `${sem.courses.length} courses · GPA ${sem.gpa ?? '-'}`}</span>
        </span>
        {!empty && <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${sem.isFinalized ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#F2F4F7] text-[#475467]'}`}>{sem.isFinalized ? 'Finalized' : 'Draft'}</span>}
        {empty
          ? <Link to={`/staff/super-admin/results/entry?student=${studentId}&level=${sem.level}`} className="text-xs font-extrabold text-primary" onClick={(e) => e.stopPropagation()}>Enter</Link>
          : <ChevronDown size={16} className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />}
      </button>
      {open && (
        <div className="overflow-x-auto border-t border-[#EDF1F6]">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-[#F8FAFD] text-xs font-black uppercase tracking-[0.08em] text-muted">
              <tr><th className="px-4 py-2">Code</th><th className="px-4 py-2">Title</th><th className="px-4 py-2">Credits</th><th className="px-4 py-2">Grade</th><th className="px-4 py-2">Point</th></tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F6]">
              {sem.courses.map((c) => (
                <tr key={c.courseCode}><td className="px-4 py-2 font-bold">{c.courseCode}</td><td className="px-4 py-2">{c.courseTitle}</td><td className="px-4 py-2">{c.credits}</td><td className="px-4 py-2 font-bold">{c.grade}</td><td className="px-4 py-2">{c.gradePoint}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-[#EDF1F6] px-4 py-3 text-right">
            <Link to={`/staff/super-admin/results/entry?student=${studentId}&level=${sem.level}`} className="text-xs font-extrabold text-primary">{sem.isFinalized ? 'View / reopen' : 'Edit results'}</Link>
          </div>
        </div>
      )}
    </div>
  )
}

export default function SuperAdminStudentDetail() {
  const { studentId } = useParams()
  const student = useApiData(() => adminApi.getStudent(studentId), [studentId])
  const results = useApiData(() => adminApi.getResults(studentId), [studentId])
  const activity = useApiData(() => adminApi.getActivity(studentId), [studentId])
  const [revealed, setRevealed] = useState(null)
  const [error, setError] = useState('')
  const s = student.data

  async function resetPassword() {
    if (!window.confirm(`Reset the password for ${s.name}? Their current password stops working.`)) return
    setError('')
    try {
      const { temporaryPassword } = await adminApi.resetPassword(s.id)
      setRevealed({ loginId: s.registrationNo, password: temporaryPassword })
    } catch (e) { setError(apiMessage(e)) }
  }

  return (
    <StaffLayout title="Student details" description="Profile, results and applications for one student.">
      <Link to="/staff/super-admin/students" className="mt-6 inline-flex items-center gap-2 text-sm font-extrabold text-primary"><ArrowLeft size={16} /> Back to students</Link>
      {student.loading && <p className="mt-6 text-sm text-muted">Loading...</p>}
      {student.error && <p className="mt-6 text-sm font-bold text-[#B42318]">{apiMessage(student.error, 'Could not load student')}</p>}
      {error && <p className="mt-4 text-sm font-bold text-[#B42318]">{error}</p>}

      {s && (
        <div className="mt-4 space-y-5">
          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="flex shrink-0 gap-3">
                {[['photo', s.hasPhoto, 'Photo'], ['signature', s.hasSignature, 'Signature']].map(([kind, has, name]) => (
                  <div key={kind} className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-xl border border-[#E3EAF4] bg-[#F8FAFD] text-xs font-bold text-[#B54708]">
                    {has ? <img src={adminApi.studentImageUrl(s.id, kind)} alt={name} className="h-full w-full object-contain" /> : `No ${name.toLowerCase()}`}
                  </div>
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-black text-ink">{s.name}</h2>
                    <p className="text-sm text-muted">{s.registrationNo} · {s.email}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${s.isActive ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#F2F4F7] text-[#475467]'}`}>{s.isActive ? 'Active' : 'Banned'}</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to={`/staff/super-admin/students/${s.id}/edit`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#DDE6F2] px-4 text-xs font-extrabold text-primary hover:bg-primary-soft"><Pencil size={14} /> Edit</Link>
                  <button type="button" onClick={resetPassword} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#DDE6F2] px-4 text-xs font-extrabold text-primary hover:bg-primary-soft"><KeyRound size={14} /> Reset password</button>
                  <Link to={`/staff/super-admin/results/entry?student=${s.id}`} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-white hover:bg-primary-dark"><PenLine size={14} /> Enter results</Link>
                </div>
              </div>
            </div>
            <div className="mt-6 grid gap-5 border-t border-[#EDF1F6] pt-5 sm:grid-cols-2 lg:grid-cols-3">
              <Info name="Department" value={`${s.departmentCode} · ${s.departmentName}`} />
              <Info name="Session" value={s.sessionYear} />
              <Info name="Current semester" value={s.currentSemester} />
              <Info name="Degree" value={s.degree} />
              <Info name="Father" value={s.fatherName} />
              <Info name="Mother" value={s.motherName} />
              <Info name="Phone" value={s.phone} />
              <Info name="Nationality" value={s.nationality} />
              <Info name="Residential" value={s.isResidential ? 'Yes' : 'No'} />
              <Info name="Present address" value={s.presentAddress} />
              <Info name="Permanent address" value={s.permanentAddress} />
              <Info name="Account created" value={date(s.createdAt)} />
            </div>
          </section>

          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-base font-black text-ink">Results</h2>
              {results.data && (
                <p className="text-xs text-muted">CGPA <span className="font-black text-ink">{results.data.cgpa ?? '-'}</span> · {results.data.completedCredits} completed credits <span className="text-[11px]">(finalized semesters only)</span></p>
              )}
            </div>
            {results.error && <p className="mt-3 text-sm font-bold text-[#B42318]">{apiMessage(results.error, 'Could not load results')}</p>}
            <div className="mt-4 space-y-2">
              {(results.data?.semesters ?? []).map((sem) => <SemesterCard key={sem.level} sem={sem} studentId={s.id} />)}
            </div>
          </section>

          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
            <h2 className="text-base font-black text-ink">Applications</h2>
            {activity.data && (
              <>
                <p className="mt-2 text-sm text-muted">
                  Clearance: {activity.data.clearance ? <span className="font-extrabold text-ink">{label(activity.data.clearance.status)} ({activity.data.clearance.clearanceNo})</span> : 'not started'}
                </p>
                {activity.data.applications.length === 0
                  ? <p className="mt-3 text-sm text-muted">No document applications yet.</p>
                  : (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full min-w-[560px] text-left text-sm">
                        <thead className="text-xs font-black uppercase tracking-[0.08em] text-muted"><tr><th className="pb-2">Application</th><th className="pb-2">Document</th><th className="pb-2">Status</th><th className="pb-2">Stage</th><th className="pb-2">Submitted</th></tr></thead>
                        <tbody className="divide-y divide-[#EDF1F6]">
                          {activity.data.applications.map((a) => (
                            <tr key={a.id}>
                              <td className="py-2.5 font-bold">{a.applicationNo}</td>
                              <td className="py-2.5">{label(a.documentType)}{a.certificateType ? ` (${label(a.certificateType)})` : ''}</td>
                              <td className="py-2.5 font-bold">{label(a.status)}</td>
                              <td className="py-2.5">{a.status === 'IN_PROGRESS' || a.status === 'EDIT_REQUESTED' ? label(a.currentStage) : '-'}</td>
                              <td className="py-2.5">{date(a.submittedAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
              </>
            )}
          </section>
        </div>
      )}

      {revealed && <PasswordRevealModal title="Password reset" loginId={revealed.loginId} password={revealed.password} onClose={() => setRevealed(null)} />}
    </StaffLayout>
  )
}
