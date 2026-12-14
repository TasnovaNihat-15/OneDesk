import { Megaphone } from 'lucide-react'
import StaffLayout from '../../layouts/StaffLayout.jsx'

const MOCK_NOTICES = [
    {
        id: 'NTC-001',
        title: 'System Maintenance — Document Generation Module',
        date: '16 Aug 2026',
        body: 'The Document Generation module will be briefly unavailable for scheduled maintenance. Pending applications are not affected.',
    },
    {
        id: 'NTC-002',
        title: 'Updated Clearance Verification Guidelines',
        date: '12 Aug 2026',
        body: 'Please review the updated guidelines for processing Library and Hall clearance tasks before approving requests.',
    },
    {
        id: 'NTC-003',
        title: 'Semester Transcript Backlog Notice',
        date: '05 Aug 2026',
        body: 'A higher-than-usual volume of transcript requests is expected this week due to the semester closing. Please prioritize accordingly.',
    },
]

export default function StaffNotices() {
    return (
        <StaffLayout
            eyebrow="Staff Portal"
            title="Notices"
            description="Announcements and updates relevant to staff operations."
        >
            <div className="mt-8 space-y-4 max-w-[820px]">
                {MOCK_NOTICES.map((notice) => (
                    <div key={notice.id} className="rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-6">
                        <div className="flex items-start gap-3">
                            <div className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                                <Megaphone size={16} />
                            </div>
                            <div>
                                <p className="text-[11px] font-black uppercase tracking-[0.1em] text-muted">{notice.date}</p>
                                <h3 className="mt-1 text-base font-black text-ink">{notice.title}</h3>
                                <p className="mt-2 text-sm text-muted leading-6">{notice.body}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </StaffLayout>
    )
}