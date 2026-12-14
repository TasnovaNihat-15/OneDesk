import { CheckCircle2, Pencil, ReceiptText, Undo2, XCircle } from 'lucide-react'
import { useState } from 'react'
import { getCurrentStaffUser } from '../../../services/session.js'
import { getClearanceOfficeByRole } from '../../../services/clearanceConfig.js'
import { errorMessage } from '../../../services/clearanceApi.js'

const DEPT_DUE_CATEGORIES = [
  'Department Society Dues',
  'Seminar Library Book(s)',
  'Lab Equipment / Component Return',
  'Resource Fee',
]

export default function ClearanceActionPanel({ viewer, onAction }) {
  const [mode, setMode] = useState('')
  const [note, setNote] = useState('')
  const [amount, setAmount] = useState('')
  const [selectedCategories, setSelectedCategories] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const staffUser = getCurrentStaffUser()
  const isDeptOffice = getClearanceOfficeByRole(staffUser?.role)?.key === 'department'

  const actions = viewer?.actions || []
  const isHead = viewer?.level === 'HEAD'
  const canApprove = actions.includes('APPROVE')

  if (actions.length === 0) {
    if (!viewer?.reason) return null
    return <p className="text-sm leading-6 text-muted">{viewer.reason}</p>
  }

  function openAction(next) {
    setMode(next)
    setNote('')
    setAmount('')
    setSelectedCategories([])
    setError('')
  }

  function closeAction() {
    setMode('')
    setNote('')
    setAmount('')
    setSelectedCategories([])
    setError('')
  }

  function toggleCategory(category) {
    const updated = selectedCategories.includes(category)
      ? selectedCategories.filter((item) => item !== category)
      : [...selectedCategories, category]
    setSelectedCategories(updated)

    const cleanNote = note.replace(/^Outstanding: [^.\n]+\.\s*/, '')
    if (updated.length > 0) {
      const prefix = `Outstanding: ${updated.join(', ')}.`
      setNote(cleanNote ? `${prefix} ${cleanNote}` : prefix)
    } else {
      setNote(cleanNote)
    }
  }

  function buildPayload() {
    switch (mode) {
      case 'noDue':
        return { type: 'APPROVE', finding: 'NO_DUE' }
      case 'due':
        return { type: 'APPROVE', finding: 'DUE', dueAmount: Number(amount), dueReason: note.trim() }
      case 'approve':
        return { type: 'APPROVE' }
      case 'reject':
        return { type: 'REJECT', remark: note.trim() }
      case 'sendBack':
        return { type: 'SEND_BACK', remark: note.trim() }
      default:
        return { type: 'EDIT_REQUEST', remark: note.trim() }
    }
  }

  async function submit() {
    setBusy(true)
    setError('')
    try {
      await onAction(buildPayload())
      closeAction()
    } catch (err) {
      setError(errorMessage(err, 'Unable to update clearance.'))
    } finally {
      setBusy(false)
    }
  }

  const amountValid = Number(amount) > 0
  const needsReason = ['due', 'reject', 'sendBack', 'editRequest'].includes(mode)
  const isSubmitDisabled =
    busy || (needsReason && !note.trim()) || (mode === 'due' && !amountValid)

  const primary = 'inline-flex items-center gap-1 rounded-md bg-[#2D68C4] px-3 py-2 text-sm font-extrabold text-white hover:bg-[#245AA9]'
  const danger = 'inline-flex items-center gap-1 rounded-md border border-[#E5A9A9] px-3 py-2 text-sm font-extrabold text-[#B33D3D]'
  const amber = 'inline-flex items-center gap-1 rounded-md border border-[#E5C98A] px-3 py-2 text-sm font-extrabold text-[#A26613]'

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {isHead ? (
          <>
            <button
              type="button"
              onClick={() => openAction('approve')}
              disabled={!canApprove}
              title={canApprove ? '' : viewer.reason}
              className={`${primary} ${canApprove ? '' : 'cursor-not-allowed opacity-40 hover:bg-[#2D68C4]'}`}
            >
              <CheckCircle2 size={14} /> Approve
            </button>
            <button type="button" onClick={() => openAction('reject')} className={danger}>
              <XCircle size={14} /> Reject
            </button>
            <button type="button" onClick={() => openAction('editRequest')} className={amber}>
              <Pencil size={14} /> Edit Request
            </button>
            <button type="button" onClick={() => openAction('sendBack')} className={danger}>
              <Undo2 size={14} /> Send Back
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => openAction('noDue')} className={primary}>
              <CheckCircle2 size={14} /> Not Due
            </button>
            <button type="button" onClick={() => openAction('due')} className={danger}>
              <ReceiptText size={14} /> Due
            </button>
          </>
        )}
      </div>

      {isHead && !canApprove && viewer.reason && (
        <p className="mt-2 text-xs font-medium text-[#A26613]">
          A due has been recorded. Approval is unavailable.
        </p>
      )}

      {mode && (
        <div className="mt-4 rounded-xl border border-[#DDE6F2] bg-[#FAFCFF] p-4">
          {mode === 'noDue' || mode === 'approve' ? (
            <>
              <p className="text-sm font-extrabold text-ink">Are you sure?</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={submit}
                  disabled={busy}
                  className="rounded-lg bg-[#2D68C4] px-4 py-2 text-sm font-bold text-white hover:bg-[#245AA9] disabled:opacity-60"
                >
                  {busy ? 'Saving...' : 'Yes'}
                </button>
                <button type="button" onClick={closeAction} className="rounded-lg border px-4 py-2 text-sm font-bold">
                  No
                </button>
              </div>
            </>
          ) : (
            <>
              {mode === 'due' && (
                <div className="mb-4">
                  
<label className="text-sm font-extrabold text-ink">
  {mode === 'reject'
    ? 'Reason for rejection'
    : mode === 'sendBack'
      ? 'Reason for return'
      : mode === 'editRequest'
        ? 'Correction details'
        : 'Reason'}
  <span className="text-red-500"> *</span>
</label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="e.g. 150"
                    className="mt-2 w-full rounded-xl border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#2D68C4]/20 sm:max-w-[240px]"
                  />
                </div>
              )}

              <label className="text-sm font-extrabold text-ink">
                {mode === 'due' ? 'Record Due Reason:' : 'Reason'} <span className="text-red-500">*</span>
              </label>

              {mode === 'due' && isDeptOffice && (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {DEPT_DUE_CATEGORIES.map((category) => (
                    <label
                      key={category}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E2E9F2] bg-white p-2.5 text-xs font-bold text-ink hover:bg-[#F4F7FC]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(category)}
                        onChange={() => toggleCategory(category)}
                        className="rounded border-gray-300 text-[#2D68C4] focus:ring-[#2D68C4]"
                      />
                      {category}
                    </label>
                  ))}
                </div>
              )}

              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                
placeholder={
  mode === 'reject'
    ? 'Briefly explain the reason for rejection...'
    : mode === 'sendBack'
      ? 'Explain what the officer needs to review...'
      : mode === 'editRequest'
        ? 'Explain what the student needs to correct...'
        : mode === 'due'
          ? 'Provide details of the outstanding due...'
          : 'Enter reason for this action...'
}

                className="mt-3 w-full rounded-xl border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#2D68C4]/20"
                rows="3"
              />

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={submit}
                  disabled={isSubmitDisabled}
                  className={`rounded-lg px-4 py-2 text-sm font-bold text-white transition ${
                    isSubmitDisabled ? 'cursor-not-allowed bg-gray-300' : 'bg-[#2D68C4] hover:bg-[#245AA9]'
                  }`}
                >
                  
{busy
  ? 'Saving...'
  : mode === 'due'
    ? 'Confirm Due'
    : mode === 'reject'
      ? 'Confirm Rejection'
      : mode === 'sendBack'
        ? 'Return to Officer'
        : 'Send Correction Request'}

                </button>
                <button type="button" onClick={closeAction} className="rounded-lg border px-4 py-2 text-sm font-bold">
                  Cancel
                </button>
              </div>
            </>
          )}
          {error && <p className="mt-2 text-xs font-bold text-red-600">{error}</p>}
        </div>
      )}
    </div>
  )
}
