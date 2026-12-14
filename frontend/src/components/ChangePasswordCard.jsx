import { useState } from 'react'
import { CheckCircle2, KeyRound } from 'lucide-react'
import client from '../services/api/client.js'

const EMPTY = { currentPassword: '', newPassword: '', confirm: '' }

const inputClass =
    'mt-2 w-full h-12 rounded-xl border border-[#DDE6F3] bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

export default function ChangePasswordCard({ className = 'mt-6 max-w-[820px]' }) {
    const [form, setForm] = useState(EMPTY)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [done, setDone] = useState(false)

    const set = (key) => (event) => {
        setForm((f) => ({ ...f, [key]: event.target.value }))
        setDone(false)
    }

    async function handleSubmit(event) {
        event.preventDefault()
        setError('')

        if (form.newPassword.length < 8) return setError('New password must be at least 8 characters.')
        if (form.newPassword !== form.confirm) return setError('The new passwords do not match.')

        setSaving(true)
        try {
            await client.post('/auth/change-password', {
                currentPassword: form.currentPassword,
                newPassword: form.newPassword,
            })
            setForm(EMPTY)
            setDone(true)
        } catch (err) {
            setError(err.response?.data?.message ?? 'Could not change the password.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <section className={`w-full rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-7 ${className}`}>
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.15em] text-primary">
                <KeyRound size={15} />
                Change Password
            </p>

            <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="block">
                    <span className="text-xs font-bold text-[#7E8A99]">Current password</span>
                    <input
                        type="password"
                        autoComplete="current-password"
                        value={form.currentPassword}
                        onChange={set('currentPassword')}
                        className={inputClass}
                    />
                </label>

                <label className="block">
                    <span className="text-xs font-bold text-[#7E8A99]">New password</span>
                    <input
                        type="password"
                        autoComplete="new-password"
                        value={form.newPassword}
                        onChange={set('newPassword')}
                        className={inputClass}
                    />
                </label>

                <label className="block">
                    <span className="text-xs font-bold text-[#7E8A99]">Confirm new password</span>
                    <input
                        type="password"
                        autoComplete="new-password"
                        value={form.confirm}
                        onChange={set('confirm')}
                        className={inputClass}
                    />
                </label>

                <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm font-bold">
                        {error && <span className="text-[#B42318]">{error}</span>}
                        {done && (
                            <span className="inline-flex items-center gap-2 text-[#27774E]">
                                <CheckCircle2 size={16} />
                                Password changed.
                            </span>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={saving || !form.currentPassword || !form.newPassword}
                        className="rounded-xl bg-primary px-5 py-3 text-sm font-extrabold text-white disabled:opacity-60"
                    >
                        {saving ? 'Saving...' : 'Change Password'}
                    </button>
                </div>
            </form>
        </section>
    )
}