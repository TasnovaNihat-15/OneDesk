import { Check, RotateCcw, SendToBack, X, XCircle } from 'lucide-react'
import { useState } from 'react'

const config = {
  reject: {
    title: 'Reject Application',
    label: 'Rejection reason',
    placeholder: 'Explain why this application is being rejected...',
    confirm: 'Confirm Reject',
  },
  sendBack: {
    title: 'Send Application Back',
    label: 'Reason / remarks',
    placeholder: 'Explain why this application is being sent to the previous stage...',
    confirm: 'Confirm Send Back',
  },
  editRequest: {
    title: 'Request Student Edit',
    label: 'Correction required',
    placeholder: 'Explain what the student needs to correct...',
    confirm: 'Send Edit Request',
  },
}

export default function SuperAdminActionPanel({ request, onAction, compact = false }) {
  const [dialog, setDialog] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const isClearance = request?.documentType === 'Clearance'
  const terminal = ['Rejected', 'Collected', 'Cleared'].includes(request?.status) || ['Rejected', 'Collected', 'Clearance Completed'].includes(request?.currentStage)

  if (terminal) {
    return (
      <span className="text-xs font-extrabold text-muted">
        {request?.status === 'Cleared' || request?.currentStage === 'Clearance Completed' ? 'Clearance Completed' : request?.status || request?.currentStage}
      </span>
    )
  }

  function execute(action, remarks = '') {
    const result = onAction?.(action, remarks)
    if (result?.success === false) {
      setError(result.message || 'Unable to perform this action.')
      return
    }
    setDialog('')
    setNote('')
    setError('')
  }

  function submitDialog() {
    if (!note.trim()) {
      setError('A reason or remark is required.')
      return
    }
    execute(dialog, note.trim())
  }

  const buttonBase = compact
    ? 'h-7 whitespace-nowrap rounded-md px-1.5 text-[9px] font-extrabold inline-flex items-center gap-1'
    : 'h-10 whitespace-nowrap rounded-xl px-3.5 text-xs font-extrabold inline-flex items-center gap-2'

  return (
    <>
      <div className="flex flex-nowrap items-center gap-0.5 whitespace-nowrap">
        <button type="button" onClick={() => execute('accept')} className={`${buttonBase} bg-[#2D68C4] text-white hover:bg-[#2458A8]`}>
          <Check size={compact ? 11 : 15} /> Accept
        </button>
        <button type="button" onClick={() => setDialog('reject')} className={`${buttonBase} border border-[#F0BDBD] bg-[#FFF4F4] text-[#B13A3A] hover:bg-[#FFEAEA]`}>
          <XCircle size={compact ? 11 : 15} /> Reject
        </button>
        {!isClearance && (
          <>
            <button type="button" onClick={() => setDialog('sendBack')} className={`${buttonBase} border border-[#D9E1EC] bg-white text-[#596575] hover:bg-[#F5F7FA]`}>
              <SendToBack size={compact ? 11 : 15} /> Send Back
            </button>
            <button type="button" onClick={() => setDialog('editRequest')} className={`${buttonBase} border border-[#E8D4A8] bg-[#FFF9ED] text-[#956514] hover:bg-[#FFF3D7]`}>
              <RotateCcw size={compact ? 11 : 15} /> Edit Request
            </button>
          </>
        )}
      </div>

      {dialog && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center px-4">
          <button type="button" aria-label="Close dialog" className="absolute inset-0 bg-[#102A4B]/35" onClick={() => { setDialog(''); setNote(''); setError('') }} />
          <div className="relative w-full max-w-[520px] rounded-2xl border border-[#DDE6F2] bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.12em] text-primary">Super Admin Override</p>
                <h3 className="mt-1 text-xl font-black text-ink">{config[dialog]?.title}</h3>
              </div>
              <button type="button" onClick={() => { setDialog(''); setNote(''); setError('') }} className="rounded-lg border border-[#E1E7F0] p-2 text-muted">
                <X size={17} />
              </button>
            </div>
            <label className="mt-5 block text-xs font-black uppercase tracking-[0.08em] text-muted">{config[dialog]?.label}</label>
            <textarea
              value={note}
              onChange={(event) => { setNote(event.target.value); setError('') }}
              rows={4}
              placeholder={config[dialog]?.placeholder}
              className="mt-2 w-full rounded-xl border border-[#D8E2EF] px-3.5 py-3 text-sm text-ink outline-none focus:border-primary"
            />
            {error && <p className="mt-2 text-xs font-bold text-[#B13A3A]">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => { setDialog(''); setNote(''); setError('') }} className="h-10 rounded-xl border border-[#DDE4EE] bg-white px-4 text-xs font-extrabold text-muted">Cancel</button>
              <button type="button" onClick={submitDialog} className="h-10 rounded-xl bg-primary px-4 text-xs font-extrabold text-white">{config[dialog]?.confirm}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
