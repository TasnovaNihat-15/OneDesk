import {
  CheckCircle2,
  Mail,
  Pencil,
  Phone,
  Save,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import StudentPageShell from '../../components/student/StudentPageShell.jsx'
import client from '../../services/api/client'
import { getCurrentUser, setSessionUser } from '../../services/session.js'
import ChangePasswordCard from '../../components/ChangePasswordCard.jsx'

export default function Profile() {
  const user = getCurrentUser()
  const [editing, setEditing] = useState(false)
  const [email, setEmail] = useState(user?.email || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  // The photo and signature the administrator saved for this student (GET /api/profile/photo, /signature).
  const [images, setImages] = useState({ loaded: false, hasPhoto: false, hasSignature: false })

  useEffect(() => {
    client.get('/profile')
      .then(({ data }) => setImages({ loaded: true, hasPhoto: Boolean(data.hasPhoto), hasSignature: Boolean(data.hasSignature) }))
      .catch(() => setImages((current) => ({ ...current, loaded: true })))
  }, [])

  function toggleEditing() {
    if (editing) {
      // Cancel: put back the saved values and clear any error.
      setEmail(user?.email || '')
      setPhone(user?.phone || '')
      setError('')
    }
    setEditing((value) => !value)
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')

    // Send only what changed; the server accepts just email and phone.
    const changes = {}
    if (email !== (user?.email || '')) changes.email = email
    if (phone !== (user?.phone || '')) changes.phone = phone
    if (Object.keys(changes).length === 0) {
      setEditing(false)
      return
    }

    setSaving(true)
    try {
      const res = await client.patch('/profile', changes)
      setSessionUser(res.data) // keeps the rest of the app in sync until the next reload
      setEmail(res.data.email || '')
      setPhone(res.data.phone || '')
      setEditing(false)
      setSaved(true)
      window.setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save your changes. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const readOnlyInput = 'mt-2 w-full h-12 rounded-xl border border-[#E1E7F0] bg-[#F7F9FC] px-4 text-sm font-bold text-[#526071]'

  return (
    <StudentPageShell

      title="Profile"

    >
      {saved && (
        <div className="mb-5 rounded-xl border border-[#CDE8D9] bg-[#F0FAF4] px-4 py-3 flex items-center gap-3 text-sm font-bold text-[#27774E]">
          <CheckCircle2 size={18} />
          Profile changes saved.
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl border border-[#F1CFCF] bg-[#FFF5F5] px-4 py-3 text-sm font-bold text-[#B42318]">
          {error}
        </div>
      )}

      <section className="w-full rounded-[24px] border border-[#E2EAF5] bg-white overflow-hidden">
        <div className="px-5 sm:px-7 py-5 border-b border-[#EDF1F6] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.15em] text-primary">
              Student Information
            </p>
            <h2 className="mt-1 text-xl font-black text-ink">
              Personal, Academic & Contact Details
            </h2>
          </div>

          <button
            type="button"
            onClick={toggleEditing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-soft text-primary text-xs font-extrabold"
          >
            <Pencil size={15} />
            {editing ? 'Cancel Edit' : 'Edit Profile'}
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 sm:p-7">
          <div className="grid xl:grid-cols-[minmax(0,2fr)_minmax(260px,0.8fr)] gap-x-6 gap-y-5 items-start">
            <div className="grid sm:grid-cols-2 gap-x-5 gap-y-4">
              <label className="block">
                <span className="text-xs font-bold text-[#7E8A99]">Full Name</span>
                <input
                  type="text"
                  value={user?.name || ''}
                  readOnly
                  className={readOnlyInput}
                />
              </label>

              <label className="block">
                <span className="text-xs font-bold text-[#7E8A99]">Student ID</span>
                <input
                  type="text"
                  value={user?.id || ''}
                  readOnly
                  className={readOnlyInput}
                />
              </label>

              <label className="block">
                <span className="text-xs font-bold text-[#7E8A99]">Department</span>
                <input
                  type="text"
                  value={user?.department || ''}
                  readOnly
                  className={readOnlyInput}
                />
              </label>

              <label className="block">
                <span className="text-xs font-bold text-[#7E8A99]">Session</span>
                <input
                  type="text"
                  value={user?.session || ''}
                  readOnly
                  className={readOnlyInput}
                />
              </label>
            </div>

            <div className="block">
              <span className="text-xs font-bold text-[#7E8A99]">Student Photo</span>
              <div className="mt-2 h-[145px] rounded-xl border border-[#E1E7F0] bg-[#F7F9FC] p-2 flex items-center justify-center overflow-hidden">
                {images.hasPhoto ? (
                  <img
                    src="/api/profile/photo"
                    alt={`${user?.name || 'Student'} profile`}
                    className="max-w-full max-h-full rounded-lg object-contain"
                  />
                ) : (
                  <span className="text-xs font-bold text-[#7E8A99]">{images.loaded ? 'No photo on file. Please contact the administrator.' : 'Loading...'}</span>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-x-5 gap-y-4">
              <label className="block">
                <span className="text-xs font-bold text-[#7E8A99]">Email Address</span>
                <div className="mt-2 relative">
                  <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8895A5]" />
                  <input
                    type="email"
                    value={email}
                    readOnly={!editing}
                    onChange={(event) => setEmail(event.target.value)}
                    className={`w-full h-12 rounded-xl border pl-11 pr-4 text-sm outline-none transition ${editing
                        ? 'border-[#DDE6F3] bg-white focus:border-primary focus:ring-4 focus:ring-primary/8'
                        : 'border-[#E1E7F0] bg-[#F7F9FC] text-[#526071]'
                      }`}
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-xs font-bold text-[#7E8A99]">Phone Number</span>
                <div className="mt-2 relative">
                  <Phone size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8895A5]" />
                  <input
                    type="text"
                    value={phone}
                    readOnly={!editing}
                    onChange={(event) => setPhone(event.target.value)}
                    className={`w-full h-12 rounded-xl border pl-11 pr-4 text-sm outline-none transition ${editing
                        ? 'border-[#DDE6F3] bg-white focus:border-primary focus:ring-4 focus:ring-primary/8'
                        : 'border-[#E1E7F0] bg-[#F7F9FC] text-[#526071]'
                      }`}
                  />
                </div>
              </label>
            </div>

            <div className="block">
              <span className="text-xs font-bold text-[#7E8A99]">Saved Signature</span>
              <div className="mt-2 h-[82px] rounded-xl border border-[#E1E7F0] bg-[#F7F9FC] px-4 py-2 flex items-center justify-center overflow-hidden">
                {images.hasSignature ? (
                  <img
                    src="/api/profile/signature"
                    alt="Student signature"
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <span className="text-xs font-bold text-[#7E8A99]">{images.loaded ? 'No signature on file. Please contact the administrator.' : 'Loading...'}</span>
                )}
              </div>
            </div>
          </div>

          {editing && (
            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-white text-sm font-extrabold shadow-[0_10px_24px_rgba(45,104,196,0.20)] disabled:opacity-60"
              >
                <Save size={16} />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </form>
      </section>

      <ChangePasswordCard className="mt-6" />
    </StudentPageShell>
  )
}
