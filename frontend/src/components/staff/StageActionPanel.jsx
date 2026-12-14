import { CheckCircle2, PencilLine, Undo2, XCircle } from 'lucide-react'
import { useState } from 'react'
import { label } from '../../utils/applicationLabels.js'

const DEFAULT_CONFIG = {
    APPROVE: {
        label: 'Approve & Advance',
        header: 'APPROVE & ADVANCE',
        icon: CheckCircle2,
        buttonClass: 'bg-[#2D68C4] text-white hover:bg-[#2459A7]',
        confirmButtonClass: 'bg-[#2D68C4] text-white hover:bg-[#2459A7]',
        needsNote: false,
    },
    SEND_BACK: {
        label: 'Send Back',
        header: 'SEND BACK',
        icon: Undo2,
        buttonClass: 'border border-[#F0D9A8] bg-[#FFF8EA] text-[#8A6416] hover:bg-[#FFF2D6]',
        confirmButtonClass: 'bg-[#8A6416] text-white hover:bg-[#6F5112]',
        needsNote: true,
    },
    EDIT_REQUEST: {
        label: 'Request Correction',
        header: 'REQUEST CORRECTION',
        icon: PencilLine,
        buttonClass: 'border border-[#BFD1EF] bg-[#F3F7FE] text-[#2D68C4] hover:bg-[#EAF2FD]',
        confirmButtonClass: 'bg-[#2D68C4] text-white hover:bg-[#2459A7]',
        needsNote: true,
    },
    REJECT: {
        label: 'Reject Application',
        header: 'REJECT APPLICATION',
        icon: XCircle,
        buttonClass: 'border border-[#E7BABA] bg-white text-[#B23D3D] hover:bg-[#FFF4F4]',
        confirmButtonClass: 'bg-[#B23D3D] text-white hover:bg-[#9A3232]',
        needsNote: true,
    },
}

const ACTION_ORDER = ['APPROVE', 'SEND_BACK', 'EDIT_REQUEST', 'REJECT']

export default function StageActionPanel({
    request,
    onAction,
    overrides = {},
    disabledActions = [],
}) {
    const [activeAction, setActiveAction] = useState(null)
    const [note, setNote] = useState('')
    const [showConfirmModal, setShowConfirmModal] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState('')

    const allowed = request.allowedActions ?? []
    const actionConfig = {}

    for (const key of ACTION_ORDER) {
        if (allowed.includes(key)) {
            actionConfig[key] = { ...DEFAULT_CONFIG[key], ...overrides[key] }
        }
    }

    if (Object.keys(actionConfig).length === 0) {
        return (
            <div className="rounded-2xl border border-[#E2EAF5] bg-white p-6">
                <p className="text-xs font-black uppercase tracking-[0.14em] text-muted">
                    No Action Available
                </p>
                <p className="mt-3 text-sm text-muted leading-6">
                    This application is not waiting for your action. Current stage:{' '}
                    <span className="font-bold text-ink">
                        {label(request.currentStage)}
                    </span>{' '}
                    · Status:{' '}
                    <span className="font-bold text-ink">
                        {label(request.status)}
                    </span>
                </p>
            </div>
        )
    }

    function beginAction(actionKey) {
        setActiveAction(actionKey)
        setNote('')
        setShowConfirmModal(false)
        setSubmitError('')
    }

    function handleInitialSubmit() {
        if (!activeAction) return
        if (actionConfig[activeAction].needsNote && !note.trim()) return

        setShowConfirmModal(true)
    }

    async function submitFinal() {
        if (!activeAction || submitting) return

        setSubmitting(true)
        setSubmitError('')

        try {
            await onAction(activeAction, note.trim())
            setActiveAction(null)
            setNote('')
            setShowConfirmModal(false)
        } catch (err) {
            setSubmitError(
                err.response?.data?.message ?? 'Action failed. Please try again.',
            )
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <>
            <div className="space-y-3">
                {Object.entries(actionConfig).map(([key, config]) => {
                    const Icon = config.icon
                    const isSelected = activeAction === key

                    return (
                        <div
                            key={key}
                            className="rounded-2xl border border-[#E2EAF5] bg-white p-5"
                        >
                            <p className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-ink">
                                <Icon size={16} />
                                {config.header}
                            </p>

                            {config.description && (
                                <p className="mt-2 text-sm text-muted leading-6">
                                    {config.description}
                                </p>
                            )}

                            {!isSelected ? (
                                <button
                                    type="button"
                                    disabled={disabledActions.includes(key)}
                                    onClick={() => beginAction(key)}
                                    className={`mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${config.buttonClass}`}
                                >
                                    {config.label}
                                </button>
                            ) : (
                                <div className="mt-4 space-y-3 pt-3 border-t border-[#E2EAF5]">
                                    <label className="block text-xs font-bold text-muted">
                                        Remarks / Reason{' '}
                                        {config.needsNote && (
                                            <span className="text-red-500 font-bold">
                                                *
                                            </span>
                                        )}
                                    </label>

                                    <textarea
                                        value={note}
                                        onChange={(event) =>
                                            setNote(event.target.value)
                                        }
                                        rows={3}
                                        placeholder={
                                            config.needsNote
                                                ? 'Enter required remarks...'
                                                : 'Enter optional remarks...'
                                        }
                                        className="w-full rounded-xl border border-[#DDE6F3] bg-[#F7F9FC] px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                                    />

                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setActiveAction(null)}
                                            className="w-1/3 rounded-xl border border-[#DDE6F3] bg-white px-3 py-2 text-xs font-bold text-muted"
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="button"
                                            disabled={
                                                config.needsNote && !note.trim()
                                            }
                                            onClick={handleInitialSubmit}
                                            className={`w-2/3 rounded-xl px-3 py-2 text-xs font-extrabold transition-all disabled:opacity-50 ${config.confirmButtonClass}`}
                                        >
                                            Proceed to {config.label}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>

            {showConfirmModal && activeAction && (
                <div className="fixed inset-0 z-50 bg-[#0F2747]/35 p-5 flex items-center justify-center">
                    <div className="w-full max-w-[480px] rounded-2xl bg-white border border-[#DFE7F2] shadow-xl p-5 sm:p-6">
                        <p className="text-xs font-black uppercase tracking-[0.14em] text-primary">
                            Confirm Decision
                        </p>

                        <h3 className="mt-1 text-xl font-black text-ink">
                            {actionConfig[activeAction].label}
                        </h3>

                        <p className="mt-1 text-sm text-muted">
                            Application ID:{' '}
                            <span className="font-bold text-ink">
                                {request.applicationNo}
                            </span>
                        </p>

                        <div className="mt-4 rounded-xl bg-[#F7F9FC] border border-[#E2EAF5] p-3.5">
                            <p className="text-xs font-bold text-muted uppercase tracking-wide">
                                Remarks Note:
                            </p>
                            <p className="mt-1 text-sm font-medium text-ink italic">
                                {note.trim()
                                    ? `"${note.trim()}"`
                                    : 'No additional remarks provided.'}
                            </p>
                        </div>

                        <p className="mt-4 text-xs font-semibold text-muted leading-5">
                            Are you sure you want to finalize this action? It
                            will be recorded in the application's activity
                            history.
                        </p>

                        {submitError && (
                            <p className="mt-3 rounded-lg border border-[#F3C6C6] bg-[#FFF0F0] px-3 py-2 text-xs font-bold text-[#B13A3A]">
                                {submitError}
                            </p>
                        )}

                        <div className="mt-6 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => setShowConfirmModal(false)}
                                className="rounded-xl border border-[#DDE6F3] bg-white px-4 py-2.5 text-sm font-bold text-muted hover:bg-[#F7F9FC] disabled:opacity-50"
                            >
                                Back to Edit
                            </button>

                            <button
                                type="button"
                                disabled={submitting}
                                onClick={submitFinal}
                                className={`rounded-xl px-4 py-2.5 text-sm font-extrabold disabled:opacity-50 ${actionConfig[activeAction].confirmButtonClass}`}
                            >
                                {submitting ? 'Submitting…' : 'Confirm & Submit'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}