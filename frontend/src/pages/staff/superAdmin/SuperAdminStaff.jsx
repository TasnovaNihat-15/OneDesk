import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, KeyRound, Pencil, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import PasswordRevealModal from '../../../components/staff/superAdmin/PasswordRevealModal.jsx'
import { useApiData } from '../../../hooks/useApiData.js'
import { adminApi, apiMessage } from '../../../services/api/admin.js'
import { removeAccount, toggleBan } from '../../../services/api/accountActions.js'
import { OFFICE_LABELS, ROLE_LABELS } from './staffMeta.js'

const PAGE_SIZE = 20

export default function SuperAdminStaff() {
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [revealed, setRevealed] = useState(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    const t = setTimeout(() => { setSearch(q.trim()); setPage(0) }, 300)
    return () => clearTimeout(t)
  }, [q])

  const staff = useApiData(
    () => adminApi.listStaff({ q: search || undefined, role: role || undefined, status: status || undefined, limit: PAGE_SIZE, offset: page * PAGE_SIZE }),
    [search, role, status, page],
  )
  const total = staff.data?.total ?? 0
  const rows = staff.data?.staff ?? []
  const lastPage = Math.max(Math.ceil(total / PAGE_SIZE) - 1, 0)

  const ban = async (s) => { setActionError(''); if (await toggleBan(s, setActionError)) staff.reload() }
  const remove = async (s) => { setActionError(''); if (await removeAccount(s, setActionError)) staff.reload() }
  async function reset(s) {
    if (!window.confirm(`Reset the password for ${s.name}? Their current password stops working.`)) return
    setActionError('')
    try {
      const { temporaryPassword } = await adminApi.resetUserPassword(s.id)
      setRevealed({ loginId: s.loginId, password: temporaryPassword })
    } catch (e) { setActionError(apiMessage(e)) }
  }

  const scope = (s) => (s.clearanceOffice ? OFFICE_LABELS[s.clearanceOffice] : s.departmentCode ? `${s.departmentCode} · ${s.departmentName}` : '-')

  return (
    <StaffLayout title="Staff" description="Create and manage staff accounts. Each role sees only the queue for its own stage.">
      <section className="mt-7 rounded-2xl border border-[#DDE6F2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#EDF1F6] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input className="form-input pl-10" placeholder="Search by name, login ID or email" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <select className="form-input sm:w-64" value={role} onChange={(e) => { setRole(e.target.value); setPage(0) }}>
              <option value="">All roles</option>
              {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select className="form-input sm:w-36" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }}>
              <option value="">All status</option>
              <option value="active">Active</option>
              <option value="banned">Banned</option>
            </select>
          </div>
          <Link to="/staff/super-admin/staff/new" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-extrabold text-white hover:bg-primary-dark">
            <Plus size={16} /> New staff
          </Link>
        </div>

        {actionError && <p className="border-b border-[#F5D5D5] bg-[#FFF5F5] px-5 py-3 text-sm font-bold text-[#B42318]">{actionError}</p>}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F8FAFD] text-xs font-black uppercase tracking-[0.08em] text-muted">
              <tr><th className="px-5 py-3">Staff member</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Office / Department</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F6]">
              {staff.loading && <tr><td colSpan={5} className="px-5 py-8 text-center text-muted">Loading staff...</td></tr>}
              {staff.error && <tr><td colSpan={5} className="px-5 py-8 text-center font-bold text-[#B42318]">{apiMessage(staff.error, 'Could not load staff')}</td></tr>}
              {!staff.loading && !staff.error && rows.length === 0 && <tr><td colSpan={5} className="px-5 py-8 text-center text-muted">No staff found.</td></tr>}
              {rows.map((s) => (
                <tr key={s.id} className={s.isActive ? '' : 'bg-[#FAFBFC] text-muted'}>
                  <td className="px-5 py-4"><p className="font-extrabold text-ink">{s.name}</p><p className="text-xs text-muted">{s.loginId}{s.email ? ` · ${s.email}` : ''}</p></td>
                  <td className="px-5 py-4 font-bold">{ROLE_LABELS[s.role]}</td>
                  <td className="px-5 py-4">{scope(s)}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-extrabold ${s.isActive ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#FEF3F2] text-[#B42318]'}`}>{s.isActive ? 'Active' : 'Banned'}</span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <Link to={`/staff/super-admin/staff/${s.id}/edit`} title="Edit" className="rounded-lg p-2 text-primary hover:bg-primary-soft"><Pencil size={16} /></Link>
                      <button type="button" title="Reset password" onClick={() => reset(s)} className="rounded-lg p-2 text-primary hover:bg-primary-soft"><KeyRound size={16} /></button>
                      <button type="button" title={s.isActive ? 'Ban' : 'Unban'} onClick={() => ban(s)} className="rounded-lg p-2 text-primary hover:bg-primary-soft">{s.isActive ? <Ban size={16} /> : <ShieldCheck size={16} />}</button>
                      <button type="button" title="Delete" onClick={() => remove(s)} className="rounded-lg p-2 text-[#B42318] hover:bg-[#FFF5F5]"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#EDF1F6] px-5 py-4 text-xs font-bold text-muted">
          <span>{total} staff member{total === 1 ? '' : 's'}</span>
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
