import { Building2, IdCard, ShieldCheck, UserRound } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import ChangePasswordCard from '../../../components/ChangePasswordCard.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'

export default function DocumentVerificationProfile() {
    const user = getCurrentStaffUser()

    const details = [
        { label: 'Staff Name', value: user?.name || 'Document Verification Officer', icon: UserRound },
        { label: 'Staff ID', value: user?.id || 'DVO001', icon: IdCard },
        { label: 'Office', value: 'Document Verification Office', icon: Building2 },
        { label: 'Role', value: 'Document Verification Officer', icon: ShieldCheck },
    ]

    return (
        <StaffLayout
            eyebrow="Document Verification Office"
            title="Profile"
            description="Staff account information for the Document Verification portal."
        >
            <div className="mt-8 max-w-[820px] rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-7">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {details.map(({ label, value, icon: Icon }) => (
                        <div key={label} className="rounded-xl border border-[#E2EAF5] bg-[#FAFCFF] p-4 flex gap-3">
                            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                                <Icon size={18} />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-muted">{label}</p>
                                <p className="mt-1 text-sm font-extrabold text-ink">{value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <ChangePasswordCard />
        </StaffLayout>
    )
}