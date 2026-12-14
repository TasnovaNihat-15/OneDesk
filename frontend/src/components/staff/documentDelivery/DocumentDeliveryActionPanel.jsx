import { CheckCircle2, CornerUpLeft } from 'lucide-react'
import { useState } from 'react'
import DocumentCollectionConfirmModal from './DocumentCollectionConfirmModal.jsx'

const actionConfig = {
    markCollected: {
        label: 'Mark as Collected',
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
}

export default function DocumentDeliveryActionPanel({
    request,
    onAction,
    compact = false,
}) {
    const [activeAction, setActiveAction] = useState(null)
    const [note, setNote] = useState('')

    if (request?.deliveryStatus === 'Collected') {
        return (
            <span
                className={`inline-flex items-center whitespace-nowrap rounded-full border border-[#BFE7CD] bg-[#EAF8EF] font-extrabold text-[#257A45] ${compact
                    ? 'px-2 py-1 text-[10px]'
                    : 'px-2.5 py-1.5 text-[10px]'
                    }`}
            >
                Collected
            </span>
        )
    }

    function beginAction(action) {
        setActiveAction(action)
        setNote('')
    }

    function closeModal() {
        setActiveAction(null)
        setNote('')
    }

    function submitAction() {
        if (!activeAction) return

        onAction(activeAction, note.trim())
        closeModal()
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

            {activeAction === 'markCollected' && (
                <DocumentCollectionConfirmModal
                    request={request}
                    onCancel={closeModal}
                    onConfirm={submitAction}
                />
            )}

            {activeAction === 'sendBack' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2747]/35 p-5">
                    <div className="w-full max-w-[460px] rounded-2xl border border-[#DFE7F2] bg-white p-5 shadow-xl sm:p-6">
                        <p className="text-[11px] font-black uppercase tracking-[0.14em] text-primary">
                            Send Back
                        </p>

                        <h3 className="mt-2 text-xl font-black text-ink">
                            {request?.id}
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-muted">
                            Add a short note explaining why this document
                            needs to be sent back before collection can
                            continue.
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
                                onClick={closeModal}
                                className="rounded-xl border border-[#DDE6F3] bg-white px-4 py-2.5 text-sm font-bold text-muted hover:bg-[#F7F9FC]"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={submitAction}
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