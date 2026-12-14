import { Building2, IdCard, UserRound } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import ChangePasswordCard from '../../../components/ChangePasswordCard.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'
import { getClearanceOfficeByRole } from '../../../services/clearanceConfig.js'

export default function ClearanceProfile() {
  const staffUser = getCurrentStaffUser()
  const office = getClearanceOfficeByRole(staffUser?.role)
  const isOfficeHead = office?.level === 'head'

  const items = [
    { label: isOfficeHead ? 'Head Name' : 'Officer Name', value: staffUser?.name, icon: UserRound },
    { label: 'Staff ID', value: staffUser?.id, icon: IdCard },
    {
      label: 'Office',
      value: staffUser?.office || office?.office,
      icon: Building2,
    },
    { label: 'Designation', value: staffUser?.designation || office?.designation, icon: UserRound },
  ]

  return (
    <StaffLayout
      title="Profile"
      description=""
    >
      <section className="mt-8 max-w-3xl rounded-2xl border border-[#DDE6F2] bg-white p-6 sm:p-7">
        <div className="grid gap-5 sm:grid-cols-2">
          {items.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl border border-[#E4EAF3] bg-[#FAFCFF] p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FD] text-[#2D68C4]">
                <Icon size={18} />
              </span>
              <p className="mt-3 text-[11px] font-black uppercase tracking-[0.08em] text-muted">{label}</p>
              <p className="mt-1 text-sm font-extrabold text-ink">{value || '—'}</p>
            </div>
          ))}
        </div>
      </section>
        <ChangePasswordCard />
    </StaffLayout>
  )
}
