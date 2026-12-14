import {
    CheckCircle2,
    CornerUpLeft,
    XCircle,
} from 'lucide-react'
import { useState } from 'react'

const actionConfig = {
    signApprove: {
        label: 'Sign & Approve',
        icon: CheckCircle2,
        buttonClass:
            'bg-[#2D68C4] text-white hover:bg-[#2459A7]',
        needsNote: false,
    },

    sendBack: {
        label: 'Send Back',
        icon: CornerUpLeft,
        buttonClass:
            'border border-[#D8E0EB] bg-white text-[#526070] hover:bg-[#F7F9FC]',
        needsNote: true,
    },

    reject: {
        label: 'Reject',
        icon: XCircle,
        buttonClass:
            'border border-[#E7BABA] bg-white text-[#B23D3D] hover:bg-[#FFF4F4]',
        needsNote: true,
    },
}

export default function DocumentSigningActionPanel({
    request,
    onAction,
    compact = false,
}) {
    const [activeAction, setActiveAction] = useState(null)
    const [note, setNote] = useState('')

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

    if (request?.signingStatus === 'Signed') {
        return (
            <span className="inline-flex items-center whitespace-nowrap rounded-full border border-[#BFE7CD] bg-[#EAF8EF] px-2.5 py-1.5 text-[10px] font-extrabold text-[#257A45]">
                Signed
            </span>
        )
    }

    if (
        request?.signingStatus === 'Rejected' ||
        request?.signingStatus === 'Sent Back'
    ) {
        const config =
            request.signingStatus === 'Rejected'
                ? 'border-[#F3C6C6] bg-[#FFF0F0] text-[#B13A3A]'
                : 'border-[#DDE2E9] bg-[#F2F4F8] text-[#5D6673]'

        return (
            <span
                className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[10px] font-extrabold ${config}`}
            >
                {request.signingStatus}
            </span>
        )
    }

    return (
        <>
            <div
                className={`flex flex-nowrap items-center ${compact ? 'gap-1' : 'gap-1.5'
                    }`}
            >
                {Object.entries(actionConfig).map(
                    ([key, config]) => {
                        const Icon = config.icon

                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => beginAction(key)}
                                className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap font-extrabold transition-colors ${compact
                                        ? 'gap-1 rounded-lg px-2 py-1.5 text-[10px]'
                                        : 'gap-1.5 rounded-lg px-2.5 py-2 text-[11px]'
                                    } ${config.buttonClass}`}
                            >
                                <Icon
                                    size={compact ? 11 : 13}
                                />

                                {config.label}
                            </button>
                        )
                    },
                )}
            </div>

            {activeAction && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2747]/35 p-5">
                    <div className="w-full max-w-[460px] rounded-2xl border border-[#DFE7F2] bg-white p-5 shadow-xl sm:p-6">
                        <p className="text-[11px] font-black uppercase tracking-[0.14em] text-primary">
                            {actionConfig[activeAction].label}
                        </p>

                        <h3 className="mt-2 text-xl font-black text-ink">
                            {request?.id}
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-muted">
                            {activeAction === 'sendBack'
                                ? 'Add a short note explaining what needs to be reviewed before authorization can continue.'
                                : 'Provide a reason for rejecting this document.'}
                        </p>

                        <textarea
                            value={note}
                            onChange={(event) =>
                                setNote(event.target.value)
                            }
                            rows={4}
                            placeholder="Enter remarks..."
                            className="mt-4 w-full rounded-xl border border-[#DDE6F3] bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />

                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveAction(null)
                                    setNote('')
                                }}
                                className="rounded-xl border border-[#DDE6F3] bg-white px-4 py-2.5 text-sm font-bold text-muted"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={submitNote}
                                disabled={!note.trim()}
                                className="rounded-xl bg-[#2D68C4] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#2459A7] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}