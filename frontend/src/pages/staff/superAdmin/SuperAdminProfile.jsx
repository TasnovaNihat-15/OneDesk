import StaffLayout from '../../../layouts/StaffLayout.jsx'
import ChangePasswordCard from '../../../components/ChangePasswordCard.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'

export default function SuperAdminProfile() {
  const user = getCurrentStaffUser()
  return (
    <StaffLayout title="Profile" description="Super Administrator account information.">
      <section className="mt-7 max-w-2xl rounded-2xl border border-[#E0E8F3] bg-white p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div><p className="text-xs font-black uppercase tracking-[0.08em] text-muted">Name</p><p className="mt-1 text-sm font-extrabold text-ink">{user?.name || 'System Super Administrator'}</p></div>
          <div><p className="text-xs font-black uppercase tracking-[0.08em] text-muted">Staff ID</p><p className="mt-1 text-sm font-extrabold text-ink">{user?.id || 'SA001'}</p></div>
          <div><p className="text-xs font-black uppercase tracking-[0.08em] text-muted">Role</p><p className="mt-1 text-sm font-extrabold text-ink">Super Administrator</p></div>
          <div><p className="text-xs font-black uppercase tracking-[0.08em] text-muted">Access</p><p className="mt-1 text-sm font-extrabold text-ink">All OneDesk application stages</p></div>
        </div>
      </section>
        <ChangePasswordCard />
    </StaffLayout>
  )
}
