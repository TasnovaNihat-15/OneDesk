import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, KeyRound, Pencil, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import PasswordRevealModal from '../../../components/staff/superAdmin/PasswordRevealModal.jsx'
import { useApiData } from '../../../hooks/useApiData.js'
import { adminApi, apiMessage } from '../../../services/api/admin.js'
import { removeAccount, toggleBan } from '../../../services/api/accountActions.js'

const PAGE_SIZE = 20

export default function SuperAdminStudents() {
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [status, setStatus] = useState('')
  const [session, setSession] = useState('')
  const [semester, setSemester] = useState('')
  const [missing, setMissing] = useState(false)
  const [page, setPage] = useState(0)
  const [revealed, setRevealed] = useState(null)
  const [actionError, setActionError] = useState('')

  // Wait for the admin to stop typing before asking the server.
  useEffect(() => {
    const t = setTimeout(() => { setSearch(q.trim()); setPage(0) }, 300)
    return () => clearTimeout(t)
  }, [q])

  const departments = useApiData(() => adminApi.departments(), [])
  const semesters = useApiData(() => adminApi.semesters(), [])
  const students = useApiData(
    () => adminApi.listStudents({ q: search || undefined, departmentId: departmentId || undefined, status: status || undefined, session: session.trim() || undefined, semester: semester || undefined, images: missing ? 'missing' : undefined, limit: PAGE_SIZE, offset: page * PAGE_SIZE }),
    [search, departmentId, status, session, semester, missing, page],
  )

  const total = students.data?.total ?? 0
  const rows = students.data?.students ?? []
  const lastPage = Math.max(Math.ceil(total / PAGE_SIZE) - 1, 0)

  async function toggleActive(s) {
    setActionError('')
    if (await toggleBan({ ...s, loginId: s.registrationNo }, setActionError)) students.reload()
  }

  async function remove(s) {
    setActionError('')
    if (await removeAccount({ ...s, loginId: s.registrationNo }, setActionError)) students.reload()
  }

  async function resetPassword(s) {
    if (!window.confirm(`Reset the password for ${s.name}? Their current password stops working.`)) return
    setActionError('')
    try {
      const { temporaryPassword } = await adminApi.resetPassword(s.id)
      setRevealed({ loginId: s.registrationNo, password: temporaryPassword })
    } catch (e) { setActionError(apiMessage(e)) }
  }

  return (
    <StaffLayout title="Students" description="Create and manage student accounts. Students log in with their registration number.">
      <section className="mt-7 rounded-2xl border border-[#DDE6F2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#EDF1F6] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input className="form-input pl-10" placeholder="Search by name, registration no. or email" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <select className="form-input sm:w-56" value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setPage(0) }}>
              <option value="">All departments</option>
              {(departments.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}
            </select>
            <select className="form-input sm:w-36" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }}>
              <option value="">All status</option>
              <option value="active">Active</option>
              <option value="inactive">Banned</option>
            </select>
          </div>
          <Link to="/staff/super-admin/students/new" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-extrabold text-white hover:bg-primary-dark">
            <Plus size={16} /> New student
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-b border-[#EDF1F6] px-5 py-3">
          <input className="form-input !min-h-[42px] w-36" placeholder="Session 2022-23" value={session} onChange={(e) => { setSession(e.target.value); setPage(0) }} />
          <select className="form-input !min-h-[42px] w-44" value={semester} onChange={(e) => { setSemester(e.target.value); setPage(0) }}>
            <option value="">All semesters</option>
            {(semesters.data ?? []).map((sm) => <option key={sm.id} value={sm.name}>{sm.name}</option>)}
          </select>
          <label className="flex items-center gap-2 text-xs font-bold text-ink">
            <input type="checkbox" checked={missing} onChange={(e) => { setMissing(e.target.checked); setPage(0) }} /> Missing photo or signature
          </label>
          <Link to="/staff/super-admin/students/bulk" className="ml-auto text-xs font-extrabold text-primary">Bulk import</Link>
        </div>

        {actionError && <p className="border-b border-[#F5D5D5] bg-[#FFF5F5] px-5 py-3 text-sm font-bold text-[#B42318]">{actionError}</p>}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F8FAFD] text-xs font-black uppercase tracking-[0.08em] text-muted">
              <tr>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Session / Semester</th>
                <th className="px-5 py-3">Profile images</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F6]">
              {students.loading && <tr><td colSpan={6} className="px-5 py-8 text-center text-muted">Loading students...</td></tr>}
              {students.error && <tr><td colSpan={6} className="px-5 py-8 text-center font-bold text-[#B42318]">{apiMessage(students.error, 'Could not load students')}</td></tr>}
              {!students.loading && !students.error && rows.length === 0 && <tr><td colSpan={6} className="px-5 py-8 text-center text-muted">No students found.</td></tr>}
              {rows.map((s) => (
                <tr key={s.id} className={s.isActive ? '' : 'bg-[#FAFBFC] text-muted'}>
                  <td className="px-5 py-4">
                    <Link to={`/staff/super-admin/students/${s.id}`} className="font-extrabold text-ink hover:text-primary">{s.name}</Link>
                    <p className="text-xs text-muted">{s.registrationNo} · {s.email}</p>
                  </td>
                  <td className="px-5 py-4 font-bold">{s.departmentCode}</td>
                  <td className="px-5 py-4">{s.sessionYear} · {s.currentSemester}</td>
                  <td className="px-5 py-4">
                    {s.hasPhoto && s.hasSignature
                      ? <span className="text-xs font-bold text-[#067647]">Complete</span>
                      : <span className="text-xs font-bold text-[#B54708]">Missing {[!s.hasPhoto && 'photo', !s.hasSignature && 'signature'].filter(Boolean).join(' & ')}</span>}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-extrabold ${s.isActive ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#F2F4F7] text-[#475467]'}`}>
                      {s.isActive ? 'Active' : 'Banned'}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <Link to={`/staff/super-admin/students/${s.id}/edit`} title="Edit" className="rounded-lg p-2 text-primary hover:bg-primary-soft"><Pencil size={16} /></Link>
                      <button type="button" title="Reset password" onClick={() => resetPassword(s)} className="rounded-lg p-2 text-primary hover:bg-primary-soft"><KeyRound size={16} /></button>
                      <button type="button" title={s.isActive ? 'Ban' : 'Unban'} onClick={() => toggleActive(s)} className="rounded-lg p-2 text-primary hover:bg-primary-soft">
                        {s.isActive ? <Ban size={16} /> : <ShieldCheck size={16} />}
                      </button>
                      <button type="button" title="Delete" onClick={() => remove(s)} className="rounded-lg p-2 text-[#B42318] hover:bg-[#FFF5F5]"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#EDF1F6] px-5 py-4 text-xs font-bold text-muted">
          <span>{total} student{total === 1 ? '' : 's'}</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-[#DDE6F2] px-3 py-1.5 disabled:opacity-40">Previous</button>
            <span>Page {page + 1} of {lastPage + 1}</span>
            <button type="button" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-[#DDE6F2] px-3 py-1.5 disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>

      {revealed && <PasswordRevealModal title="Password reset" loginId={revealed.loginId} password={revealed.password} onClose={() => setRevealed(null)} />}
    </StaffLayout>
  )
}
