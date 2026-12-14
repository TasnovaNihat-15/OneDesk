import { ArrowRight, CalendarClock, History, UserRound, X } from 'lucide-react'
import { useState } from 'react'
import { label, formatDateTime } from '../../utils/applicationLabels.js'

function typeClass(type = '') {
    if (type.includes('REJECT')) return 'border-[#F2C7C7] bg-[#FFF1F1] text-[#B13A3A]'
    if (type.includes('EDIT')) return 'border-[#F1D5A7] bg-[#FFF7E9] text-[#A26613]'
    if (type.includes('SEND_BACK')) return 'border-[#DDE3EA] bg-[#F4F6F9] text-[#596575]'
    if (type.includes('APPROVE') || type.includes('COLLECTED')) return 'border-[#BFE5CD] bg-[#ECF8F0] text-[#287947]'
    return 'border-[#D5E2F4] bg-[#F2F7FE] text-[#2D68C4]'
}

// Inline list: tomorrow's student detail page uses this directly.
export function TimelineList({ timeline = [] }) {
    if (!timeline.length) {
        return <p className="text-sm text-muted">No activity has been recorded yet.</p>
    }
    return (
        <div className="space-y-4">
            {timeline.map((entry) => (
                <div key={entry.id} className="rounded-2xl border border-[#DFE7F2] bg-[#FBFCFE] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-extrabold ${typeClass(entry.type)}`}>
                                {label(entry.type)}
                            </span>
                            {entry.afterReturn && (
                                <span className="text-xs font-bold text-[#8A6416]">
                                    {entry.afterReturn === 'RETURN'
                                        ? 'Approved again after return'
                                        : 'Approved again after correction'}
                                </span>
                            )}
                        </div>
                        <span className="flex items-center gap-1.5 text-xs font-bold text-muted">
                            <CalendarClock size={14} /> {formatDateTime(entry.createdAt)}
                        </span>
                    </div>
                    {(entry.fromStage || entry.toStage) && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                            <span>{label(entry.fromStage)}</span>
                            <ArrowRight size={15} className="text-[#2D68C4]" />
                            <span>{label(entry.toStage)}</span>
                        </div>
                    )}
                    <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                        <UserRound size={14} />
                        {entry.actorName} · {label(entry.actorRole)}
                    </p>
                    {entry.remark && <p className="mt-3 text-sm leading-6 text-ink">{entry.remark}</p>}
                </div>
            ))}
        </div>
    )
}

// Button + slide-over drawer.
export default function ApplicationTimeline({ timeline, title }) {
    const [open, setOpen] = useState(false)
    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[#BFD1EF] bg-white px-3.5 py-2.5 text-sm font-extrabold text-[#2D68C4] hover:bg-[#F3F7FE]"
            >
                <History size={17} />
                See Activity
            </button>
            {open && (
                <div className="fixed inset-0 z-[70]">
                    <button type="button" className="absolute inset-0 bg-[#0F2747]/20" onClick={() => setOpen(false)} aria-label="Close activity log" />
                    <aside className="absolute right-0 top-0 flex h-full w-full max-w-[560px] flex-col border-l border-[#DCE6F3] bg-white shadow-2xl">
                        <div className="flex items-start justify-between gap-4 border-b border-[#E3EAF4] px-5 py-5">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.14em] text-[#2D68C4]">Application Activity</p>
                                <h2 className="mt-1 text-xl font-black text-ink">Processing History</h2>
                                {title && <p className="mt-1 text-sm text-muted">{title}</p>}
                            </div>
                            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-[#DFE7F2] bg-white p-2 text-muted hover:bg-[#F6F8FB]" aria-label="Close">
                                <X size={19} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto px-5 py-5">
                            <TimelineList timeline={timeline} />
                        </div>
                    </aside>
                </div>
            )}
        </>
    )
}