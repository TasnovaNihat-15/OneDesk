import {
    Building2,
    IdCard,
    ShieldCheck,
    UserRound,
} from 'lucide-react'

import StaffLayout from '../../../layouts/StaffLayout.jsx'
import ChangePasswordCard from '../../../components/ChangePasswordCard.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'

export default function DocumentSigningProfile() {
    const user = getCurrentStaffUser()

    const details = [
        {
            label: 'Staff Name',
            value: user?.name || 'Document Signing Officer',
            icon: UserRound,
        },
        {
            label: 'Staff ID',
            value: user?.id || 'DSO001',
            icon: IdCard,
        },
        {
            label: 'Office',
            value: 'Document Authorization Office',
            icon: Building2,
        },
        {
            label: 'Role',
            value: 'Document Signing Officer',
            icon: ShieldCheck,
        },
    ]

    return (
        <StaffLayout
            eyebrow="Document Authorization Office"
            title="Profile"
            description="Staff account information for the Document Signing and Authorization portal."
        >
            <div className="mt-8 max-w-[820px] rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-7">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {details.map(({ label, value, icon: Icon }) => (
                        <div
                            key={label}
                            className="flex gap-3 rounded-xl border border-[#E2EAF5] bg-[#FAFCFF] p-4"
                        >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                                <Icon size={18} />
                            </div>

                            <div>
                                <p className="text-xs font-bold text-muted">
                                    {label}
                                </p>

                                <p className="mt-1 text-sm font-extrabold text-ink">
                                    {value}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <ChangePasswordCard />
        </StaffLayout>
    )
}