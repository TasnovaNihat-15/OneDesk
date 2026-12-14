import { useState } from 'react'
import { CalendarDays, Megaphone, Pencil, Plus, Trash2, X } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import { useApiData } from '../../../hooks/useApiData.js'
import { adminApi, apiMessage } from '../../../services/api/admin.js'

const formatDate = (iso) =>
  new Date(String(iso).replace(' ', 'T')).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

const BLANK = { title: '', message: '' }

export default function SuperAdminNotices() {
  const notices = useApiData(() => adminApi.listNotices(), [])
  const [editingId, setEditingId] = useState(null) // null = creating a new notice
  const [form, setForm] = useState(BLANK)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const list = notices.data ?? []

  function startEdit(n) {
    setEditingId(n.id)
    setForm({ title: n.title, message: n.message })
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function reset() {
    setEditingId(null)
    setForm(BLANK)
    setError('')
  }

  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError('')
    try {
      if (editingId) await adminApi.updateNotice(editingId, form)
      else await adminApi.createNotice(form)
      reset()
      notices.reload()
    } catch (err) { setError(apiMessage(err)) } finally { setSaving(false) }
  }

  async function remove(n) {
    if (!window.confirm(`Delete the notice "${n.title}"? Students will no longer see it.`)) return
    setError('')
    try {
      await adminApi.deleteNotice(n.id)
      if (editingId === n.id) reset()
      notices.reload()
    } catch (err) { setError(apiMessage(err)) }
  }

  return (
    <StaffLayout title="Notices" >
      <div className="mt-7 grid gap-5 xl:grid-cols-[1fr_380px]">
        <section className="order-2 overflow-hidden rounded-2xl border border-[#DDE6F2] bg-white xl:order-1">
          <div className="border-b border-[#EDF1F6] px-5 py-5 sm:px-6">
            <p className="text-sm font-extrabold text-ink">All notices</p>
            <p className="mt-1 text-xs text-muted">
              {notices.loading ? 'Loading notices...' : notices.error ? 'Could not load notices' : `${list.length} notice${list.length === 1 ? '' : 's'}`}
            </p>
          </div>

          <div className="space-y-4 p-5 sm:p-6">
            {!notices.loading && !notices.error && list.length === 0 && <p className="text-sm text-muted">No notices yet. Publish the first one.</p>}
            {list.map((n) => (
              <article key={n.id} className={`rounded-2xl border p-5 ${editingId === n.id ? 'border-primary bg-primary-soft/40' : 'border-[#E3EAF4]'}`}>
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FD] text-[#2D68C4]"><Megaphone size={20} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h2 className="text-base font-black text-ink">{n.title}</h2>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#7F8C9C]"><CalendarDays size={14} />{formatDate(n.publishedAt)}</span>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted">{n.message}</p>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-xs text-muted">{n.createdBy ? `By ${n.createdBy}` : ''}</span>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => startEdit(n)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold text-primary hover:bg-primary-soft"><Pencil size={14} /> Edit</button>
                        <button type="button" onClick={() => remove(n)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold text-[#B42318] hover:bg-[#FFF5F5]"><Trash2 size={14} /> Delete</button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="order-1 xl:order-2">
          <form onSubmit={submit} className="rounded-2xl border border-[#DDE6F2] bg-white p-5 xl:sticky xl:top-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-ink">{editingId ? 'Edit notice' : 'New notice'}</p>
              {editingId && <button type="button" onClick={reset} className="rounded-lg p-1.5 text-muted hover:bg-[#F2F4F7]" aria-label="Cancel editing"><X size={16} /></button>}
            </div>
            <label className="mt-4 block">
              <span className="text-xs font-black uppercase tracking-[0.08em] text-muted">Title</span>
              <input className="form-input mt-1.5" value={form.title} maxLength={200} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </label>
            <label className="mt-4 block">
              <span className="text-xs font-black uppercase tracking-[0.08em] text-muted">Message</span>
              <textarea className="form-input mt-1.5 min-h-[150px] resize-y" value={form.message} maxLength={5000} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
            </label>
            {error && <p className="mt-3 text-xs font-bold text-[#B42318]">{error}</p>}
            <button type="submit" disabled={saving} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-extrabold text-white hover:bg-primary-dark disabled:opacity-60">
              {!editingId && <Plus size={16} />}{saving ? 'Saving...' : editingId ? 'Save changes' : 'Publish notice'}
            </button>
          </form>
        </aside>
      </div>
    </StaffLayout>
  )
}
