import { useState } from 'react'
import { Check, Copy, KeyRound } from 'lucide-react'

// Shows a generated password once. The server never stores or returns it again.
export default function PasswordRevealModal({ title, loginId, password, onClose }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(password)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard blocked: the password is still visible to copy by hand
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#13233A]/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF2FD] text-[#2D68C4]">
          <KeyRound size={20} />
        </span>
        <h2 className="mt-4 text-lg font-black text-ink">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Give these credentials to the student. This password is shown only once and cannot be
          viewed again; you can reset it later if it is lost.
        </p>

        <dl className="mt-5 space-y-3 rounded-xl border border-[#DDE6F2] bg-[#F8FAFD] p-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="font-bold text-muted">Login ID</dt>
            <dd className="font-extrabold text-ink">{loginId}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="font-bold text-muted">Password</dt>
            <dd className="flex items-center gap-2 font-mono font-extrabold text-ink">
              {password}
              <button type="button" onClick={copy} className="rounded-lg p-1.5 text-primary hover:bg-primary-soft" aria-label="Copy password">
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </dd>
          </div>
        </dl>

        <button type="button" onClick={onClose} className="mt-6 h-11 w-full rounded-xl bg-primary text-sm font-extrabold text-white hover:bg-primary-dark">
          Done
        </button>
      </div>
    </div>
  )
}
