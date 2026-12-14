import { Check, CheckCircle2, Edit3, Wallet } from 'lucide-react'
import { useState } from 'react'
import ApplicationVerificationConfirmModal from './ApplicationVerificationConfirmModal.jsx'

const baseButtonClass = {
    primary: 'bg-[#2D68C4] text-white hover:bg-[#2459A7]',
    neutral: 'border border-[#D8E0EB] bg-white text-[#526070] hover:bg-[#F7F9FC]',
}

export default function ApplicationVerificationActionPanel({
    request,
    onAction,
    onToggleFee,
    compact = false,
}) {
    const [activeAction, setActiveAction] = useState(null)
    const [note, setNote] = useState('')
    const [error, setError] = useState('')

    const isClearance = request?.documentType === 'Clearance'
    const isPending = !request?.verificationStatus || request.verificationStatus === 'Pending'

    if (!isPending) {
        return (
            <span
                className={`inline-flex items-center whitespace-nowrap rounded-full border font-extrabold ${compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[10px]'
                    } ${request.verificationStatus === 'Approved'
                        ? 'border-[#BFE7CD] bg-[#EAF8EF] text-[#257A45]'
                        : request.verificationStatus === 'Rejected'
                            ? 'border-[#F5B5B5] bg-[#FDE8E8] text-[#B42318]'
                            : 'border-[#F3CDA0] bg-[#FCEFE3] text-[#B45309]'
                    }`}
            >
                {request.verificationStatus}
            </span>
        )
    }

    function beginAction(action) {
        setActiveAction(action)
        setNote('')
        setError('')
    }

    function closeModal() {
        setActiveAction(null)
        setNote('')
        setError('')
    }

    function submitAction() {
        if (!activeAction) return

        if (activeAction === 'markFeePaid') {
            const result = onToggleFee(true)
            if (result && result.success === false) {
                setError(result.message || 'Could not update fee status.')
                return
            }
            closeModal()
            return
        }

        if ((activeAction === 'reject' || activeAction === 'editRequest') && !note.trim()) {
            setError('Please provide a reason.')
            return
        }

        const result = onAction(activeAction, note.trim(), {})

        if (result && result.success === false) {
            setError(result.message || 'Action could not be completed.')
            return
        }

        closeModal()
    }

    return (
        <>
            <div className={`flex flex-nowrap items-center ${compact ? 'gap-1' : 'gap-1.5'}`}>
                {!isClearance ? (
                    <button
                        type="button"
                        onClick={() => (request.feePaid ? null : beginAction('markFeePaid'))}
                        disabled={request.feePaid}
                        className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap font-extrabold transition-colors ${compact
                            ? 'gap-1 rounded-lg px-2 py-1.5 text-[10px] w-[104px]'
                            : 'gap-1.5 rounded-lg px-2.5 py-2 text-[11px] w-[132px]'
                            } ${request.feePaid
                                ? 'border border-[#BFE7CD] bg-[#EAF8EF] text-[#257A45] cursor-default'
                                : baseButtonClass.neutral
                            }`}
                    >
                        {request.feePaid ? <Check size={compact ? 11 : 13} /> : <Wallet size={compact ? 11 : 13} />}
                        {request.feePaid ? 'Paid' : 'Mark Fee Paid'}
                    </button>
                ) : (
                    <span aria-hidden="true" className={`shrink-0 ${compact ? 'w-[104px]' : 'w-[132px]'}`} />
                )}

                <button
                    type="button"
                    onClick={() => beginAction('approve')}
                    className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap font-extrabold transition-colors ${compact
                        ? 'gap-1 rounded-lg px-2 py-1.5 text-[10px]'
                        : 'gap-1.5 rounded-lg px-2.5 py-2 text-[11px]'}
                        } ${baseButtonClass.primary}`}
                >
                    <CheckCircle2 size={compact ? 11 : 13} />
                    Approve
                </button>

                <button
                    type="button"
                    onClick={() => beginAction('editRequest')}
                    className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap font-extrabold transition-colors ${compact
                        ? 'gap-1 rounded-lg px-2 py-1.5 text-[10px]'
                        : 'gap-1.5 rounded-lg px-2.5 py-2 text-[11px]'
                        } ${baseButtonClass.neutral}`}
                >
                    <Edit3 size={compact ? 11 : 13} />
                    Edit Request
                </button>

                <button
                    type="button"
                    onClick={() => beginAction('reject')}
                    className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap font-extrabold transition-colors ${compact
                        ? 'gap-1 rounded-lg px-2 py-1.5 text-[10px]'
                        : 'gap-1.5 rounded-lg px-2.5 py-2 text-[11px]'
                        } ${baseButtonClass.neutral}`}
                >
                    Reject
                </button>
            </div>

            {activeAction === 'approve' && (
                <ApplicationVerificationConfirmModal
                    request={request}
                    onCancel={closeModal}
                    onConfirm={submitAction}
                />
            )}

            {activeAction === 'markFeePaid' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2747]/35 p-5">
                    <div className="w-full max-w-[420px] rounded-2xl border border-[#DFE7F2] bg-white p-5 shadow-xl sm:p-6">
                        <p className="text-[11px] font-black uppercase tracking-[0.14em] text-primary">
                            Confirm Fee Payment
                        </p>

                        <h3 className="mt-2 text-xl font-black text-ink">
                            Mark {request?.id} as Fee Paid?
                        </h3>

                        <p className="mt-3 text-sm leading-6 text-muted">
                            Confirm that the required document fee has been paid by the student before marking this request as paid.
                        </p>

                        {error && <p className="mt-2 text-xs font-bold text-[#B42318]">{error}</p>}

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
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D68C4] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#2459A7]"
                            >
                                <Check size={15} />
                                Confirm Paid
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {(activeAction === 'reject' || activeAction === 'editRequest') && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2747]/35 p-5">
                    <div className="w-full max-w-[460px] rounded-2xl border border-[#DFE7F2] bg-white p-5 shadow-xl sm:p-6">
                        <p className="text-[11px] font-black uppercase tracking-[0.14em] text-primary">
                            {activeAction === 'reject' ? 'Reject Application' : 'Edit Request'}
                        </p>

                        <h3 className="mt-2 text-xl font-black text-ink">{request?.id}</h3>

                        <p className="mt-2 text-sm leading-6 text-muted">
                            {activeAction === 'reject'
                                ? 'Provide a reason this application is being rejected.'
                                : 'Provide a reason the student needs to correct before resubmitting.'}
                        </p>

                        <textarea
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            rows={4}
                            placeholder="Enter remarks..."
                            className="mt-4 w-full rounded-xl border border-[#DDE6F3] bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />

                        {error && <p className="mt-2 text-xs font-bold text-[#B42318]">{error}</p>}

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