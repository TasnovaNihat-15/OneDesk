import { CheckCircle2 } from 'lucide-react'

export default function ApplicationVerificationConfirmModal({
    request,
    onCancel,
    onConfirm,
}) {
    if (!request) return null

    const isClearance = request.documentType === 'Clearance'
    const canConfirm = isClearance || request.feePaid

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2747]/35 p-5">
            <div className="w-full max-w-[420px] rounded-2xl border border-[#DFE7F2] bg-white p-5 shadow-xl sm:p-6">
                <p className="text-[11px] font-black uppercase tracking-[0.14em] text-primary">
                    Confirm Approval
                </p>

                <h3 className="mt-2 text-xl font-black text-ink">
                    Approve {request.id}?
                </h3>

                <p className="mt-3 text-sm leading-6 text-muted">
                    {isClearance
                        ? 'This will approve the application form and forward it to the six parallel clearance offices.'
                        : 'This will approve the application form and forward it to Application Scrutiny.'}
                </p>

                {!isClearance && !request.feePaid && (
                    <p className="mt-3 rounded-xl border border-[#F3CDA0] bg-[#FCEFE3] px-4 py-3 text-xs font-bold text-[#B45309]">
                        The fee has not been marked as paid yet. Close this and use "Mark Fee Paid" first.
                    </p>
                )}

                <div className="mt-5 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="rounded-xl border border-[#DDE6F3] bg-white px-4 py-2.5 text-sm font-bold text-muted hover:bg-[#F7F9FC]"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={!canConfirm}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D68C4] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#2459A7] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <CheckCircle2 size={15} />
                        Confirm Approval
                    </button>
                </div>
            </div>
        </div>
    )
}