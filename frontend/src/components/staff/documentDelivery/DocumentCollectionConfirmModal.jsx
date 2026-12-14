import { CheckCircle2 } from 'lucide-react'

export default function DocumentCollectionConfirmModal({
    request,
    onCancel,
    onConfirm,
}) {
    if (!request) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2747]/35 p-5">
            <div className="w-full max-w-[420px] rounded-2xl border border-[#DFE7F2] bg-white p-5 shadow-xl sm:p-6">
                <p className="text-[11px] font-black uppercase tracking-[0.14em] text-primary">
                    Confirm Collection
                </p>

                <h3 className="mt-2 text-xl font-black text-ink">
                    Mark Document as Collected?
                </h3>

                <p className="mt-3 text-sm leading-6 text-muted">
                    This will mark the document as collected and complete the
                    delivery process. Please confirm that the document has
                    been handed over to the student or authorized recipient.
                </p>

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
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D68C4] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#2459A7]"
                    >
                        <CheckCircle2 size={15} />
                        Confirm Collection
                    </button>
                </div>
            </div>
        </div>
    )
}