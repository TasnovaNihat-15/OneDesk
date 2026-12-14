import { CheckCircle2, CornerUpLeft, PencilLine, XCircle } from 'lucide-react'
import { useState } from 'react'

const actionConfig = {
    approve: {
        label: 'Approve',
        icon: CheckCircle2,
        buttonClass: 'bg-[#2D68C4] text-white hover:bg-[#2459A7]',
        needsNote: false,
    },
    reject: {
        label: 'Reject',
        icon: XCircle,
        buttonClass:
            'border border-[#E7BABA] bg-white text-[#B23D3D] hover:bg-[#FFF4F4]',
        needsNote: true,
    },
    sendBack: {
        label: 'Send Back',
        icon: CornerUpLeft,
        buttonClass:
            'border border-[#D8E0EB] bg-white text-[#526070] hover:bg-[#F7F9FC]',
        needsNote: true,
    },
    requestCorrection: {
        label: 'Edit Request',
        icon: PencilLine,
        buttonClass:
            'border border-[#BFD1EF] bg-[#F3F7FE] text-[#2D68C4] hover:bg-[#EAF2FD]',
        needsNote: true,
    },
}

export default function DocumentVerificationActionPanel({
    request,
    onAction,
    compact = false,
}) {
    const [activeAction, setActiveAction] = useState(null)
    const [note, setNote] = useState('')

    const terminalStatusConfig = {
        Completed: {
            label: 'Approved',
            className: 'border-[#BFE7CD] bg-[#EAF8EF] text-[#257A45]',
        },
        Rejected: {
            label: 'Rejected',
            className: 'border-[#F3C6C6] bg-[#FFF0F0] text-[#B13A3A]',
        },
        'Sent Back': {
            label: 'Sent Back',
            className: 'border-[#DDE2E9] bg-[#F2F4F8] text-[#5D6673]',
        },
        'Edit Requested': {
            label: 'Correction Requested',
            className: 'border-[#C8D9F5] bg-[#EEF4FF] text-[#2D68C4]',
        },
    }

    const terminalStatus = terminalStatusConfig[request?.verifyStatus]

    if (terminalStatus) {
        return (
            <span
                className={`inline-flex items-center whitespace-nowrap rounded-full border font-extrabold ${compact
                        ? 'px-2 py-1 text-[10px]'
                        : 'px-3 py-1.5 text-xs'
                    } ${terminalStatus.className}`}
            >
                {terminalStatus.label}
            </span>
        )
    }

    function beginAction(action) {
        const config = actionConfig[action]

        if (!config.needsNote) {
            onAction(action, '')
            return
        }

        setActiveAction(action)
        setNote('')
    }

    function submitNote() {
        if (!activeAction) return

        onAction(activeAction, note.trim())
        setActiveAction(null)
        setNote('')
    }

    return (
        <>
            <div
                className={`flex flex-nowrap items-center ${compact ? 'gap-1' : 'gap-2'
                    } ${compact ? '' : 'mt-5'}`}
            >
                {Object.entries(actionConfig).map(([key, config]) => {
                    const Icon = config.icon

                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => beginAction(key)}
                            className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap font-extrabold transition-colors ${compact
                                    ? 'gap-1 rounded-lg px-2 py-1.5 text-[10px]'
                                    : 'gap-2 rounded-xl px-3.5 py-2.5 text-xs'
                                } ${config.buttonClass}`}
                        >
                            <Icon size={compact ? 12 : 15} />
                            {config.label}
                        </button>
                    )
                })}
            </div>

            {activeAction && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2747]/35 p-5">
                    <div className="w-full max-w-[480px] rounded-2xl border border-[#DFE7F2] bg-white p-5 shadow-xl sm:p-6">
                        <p className="text-xs font-black uppercase tracking-[0.14em] text-primary">
                            {actionConfig[activeAction].label}
                        </p>

                        <h3 className="mt-2 text-xl font-black text-ink">
                            {request.id}
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-muted">
                            Add a short note so the next person can understand
                            why this action was taken.
                        </p>

                        <textarea
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            rows={4}
                            placeholder="Enter remarks..."
                            className="mt-4 w-full rounded-xl border border-[#DDE6F3] bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />

                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setActiveAction(null)}
                                className="rounded-xl border border-[#DDE6F3] bg-white px-4 py-2.5 text-sm font-bold text-muted"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={submitNote}
                                className="rounded-xl bg-[#2D68C4] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#2459A7]"
                            >
                                Confirm {actionConfig[activeAction].label}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}