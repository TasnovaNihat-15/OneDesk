import { useEffect, useState } from 'react'
import { AlertTriangle, Send, ArrowLeft, Upload, X, CreditCard, Smartphone, FileText, FolderOpen } from 'lucide-react'
import client from '../../services/api/client.js'

export const FIELD_KIND = {
    photo: 'PHOTO',
    signature: 'SIGNATURE',
    certificateScan: 'CERTIFICATE_SCAN',
    gradesheetScan: 'GRADESHEET_SCAN',
    nomineePhoto: 'NOMINEE_PHOTO',
    nomineeId: 'NOMINEE_ID',
}

// Opens a stored file in a new tab. The tab opens first, inside the click, so popup blockers allow it.
export async function openStoredFile(attachmentId) {
    const tab = window.open('', '_blank')
    try {
        const { data } = await client.get(`/applications/my-attachments/${attachmentId}/file`, { responseType: 'blob' })
        const url = URL.createObjectURL(data)
        if (tab) tab.location.href = url
        setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch {
        tab?.close()
    }
}

export function PreviousFilesModal({ open, kind, label, currentId, onClose, onPick }) {
    const [state, setState] = useState({ loading: true, items: [], error: '' })

    useEffect(() => {
        if (!open || !kind) return
        let cancelled = false
        setState({ loading: true, items: [], error: '' })
        client.get('/applications/my-attachments', { params: { kind } })
            .then(({ data }) => !cancelled && setState({ loading: false, items: data, error: '' }))
            .catch(() => !cancelled && setState({ loading: false, items: [], error: 'Could not load your earlier uploads.' }))
        return () => { cancelled = true }
    }, [open, kind])

    if (!open) return null
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
            <div className="max-h-[85vh] w-full max-w-[520px] overflow-y-auto rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-[#E4EAF3] px-5 py-4">
                    <h3 className="text-base font-black text-ink">Previous submissions: {label}</h3>
                    <button type="button" onClick={onClose} aria-label="Close" className="text-muted hover:text-ink"><X size={18} /></button>
                </div>
                <div className="space-y-2 p-5">
                    {state.loading && <p className="text-sm text-muted">Loading…</p>}
                    {state.error && <p className="text-sm font-semibold text-[#D92D4B]">{state.error}</p>}
                    {!state.loading && !state.error && state.items.length === 0 && (
                        <p className="text-sm text-muted">You have no earlier uploads for this field.</p>
                    )}
                    {state.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 rounded-xl border border-[#DDE6F3] p-3">
                            <FileText size={17} className="shrink-0 text-primary" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-extrabold text-ink">{item.fileName}</p>
                                <p className="text-xs text-muted">
                                    {item.uploadedAt ? new Date(item.uploadedAt).toLocaleDateString('en-GB') : ''}
                                    {item.id === currentId ? ' · Selected' : ''}
                                </p>
                            </div>
                            <button type="button" onClick={() => openStoredFile(item.id)}
                                className="shrink-0 text-xs font-extrabold text-primary hover:underline">View</button>
                            <button type="button" onClick={() => { onPick({ id: item.id, fileName: item.fileName }); onClose() }}
                                className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-extrabold text-white hover:bg-primary-dark">Select</button>
                        </div>
                    ))}
                </div>
                <div className="flex justify-end border-t border-[#E4EAF3] px-5 py-3">
                    <button type="button" onClick={onClose}
                        className="rounded-xl border border-primary/30 bg-white px-5 py-2 text-sm font-extrabold text-primary hover:bg-primary-soft">Cancel</button>
                </div>
            </div>
        </div>
    )
}

export function SectionTitle({ children }) {
    return <h2 className="text-xl font-black text-ink">{children}</h2>
}

export function SectionDivider() {
    return <div className="my-7 border-t border-[#DDE4EC]" />
}

export function Field({ label, required, children }) {
    return (
        <label className="block">
            <span className="text-sm sm:text-base font-semibold text-ink">
                {label} {required && <span className="text-[#E32643]">*</span>}
            </span>
            <div className="mt-2">{children}</div>
        </label>
    )
}

const MAX_BYTES = 10 * 1024 * 1024
const FORMAT_NAMES = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'application/pdf': 'PDF' }

// Centre-crops and resizes an image to exactly w x h, so the officer always gets the right size.
function cropToSize(file, { w, h }) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file)
        const img = new Image()
        img.onload = () => {
            const scale = Math.max(w / img.width, h / img.height)
            const sw = w / scale
            const sh = h / scale
            const canvas = document.createElement('canvas')
            canvas.width = w
            canvas.height = h
            canvas.getContext('2d').drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h)
            URL.revokeObjectURL(url)
            canvas.toBlob((blob) => {
                if (!blob) return reject(new Error('Could not process the image.'))
                resolve(new File([blob], file.name, { type: file.type }))
            }, file.type, 0.92)
        }
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this image.')) }
        img.src = url
    })
}

// Drag and drop or click. "Choose from Previous Submissions" reuses the student's last upload for this field.
// cropTo={{ w, h }} (images only) resizes the picked image to that size.
export function AttachmentField({ label, required, accept, previous, file, onChange, note, cropTo, kind }) {
    const inputId = `upload-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    const [error, setError] = useState('')
    const [dragging, setDragging] = useState(false)
    const [pickerOpen, setPickerOpen] = useState(false)
    const reusing = !file && previous
    const allowed = (accept ?? '').split(',').filter(Boolean)
    const formatsText = allowed.map((t) => FORMAT_NAMES[t] ?? t).join(', ')

    async function handleFile(picked) {
        setError('')
        if (!picked) return
        if (allowed.length && !allowed.includes(picked.type)) {
            setError(`Only ${formatsText} files are accepted.`)
            return
        }
        if (picked.size > MAX_BYTES) {
            setError('File is larger than 10 MB.')
            return
        }
        try {
            onChange(cropTo ? await cropToSize(picked, cropTo) : picked)
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <div>
            <p className="text-sm sm:text-base font-semibold text-ink">
                {label} {required && <span className="text-[#E32643]">*</span>}
            </p>

            <label
                htmlFor={inputId}
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files?.[0]) }}
                className={`mt-2 flex min-h-[66px] cursor-pointer items-center justify-center gap-3 rounded-lg border border-dashed px-4 py-4 text-center text-sm text-[#607089] transition-colors ${dragging ? 'border-primary bg-primary-soft' : 'border-[#CAD6E5] bg-white hover:bg-[#FAFCFF]'}`}
            >
                {file ? (
                    <>
                        <FileText size={17} className="shrink-0 text-primary" />
                        <span className="min-w-0 truncate font-bold text-ink">{file.name}</span>
                        <span className="shrink-0 text-xs font-extrabold text-primary">Click to change</span>
                    </>
                ) : reusing ? (
                    <>
                        <FolderOpen size={17} className="shrink-0 text-primary" />
                        <span className="min-w-0 truncate">Using previous: <strong className="text-ink">{previous.fileName}</strong></span>
                    </>
                ) : (
                    <>
                        <Upload size={17} className="shrink-0" />
                        <span>Drag and drop files here, or click to select files</span>
                    </>
                )}
            </label>
            <input
                id={inputId}
                type="file"
                accept={accept}
                required={required && !file && !previous}
                onChange={(event) => {
                    handleFile(event.target.files?.[0] ?? null)
                    event.target.value = ''
                }}
                className="sr-only"
            />

            <div className="mt-2 flex flex-wrap items-center gap-3">
                {kind && (
                    <button
                        type="button"
                        onClick={() => { setError(''); setPickerOpen(true) }}
                        className="inline-flex items-center gap-2 rounded-lg bg-primary-soft px-3 py-2 text-xs font-extrabold text-primary hover:bg-[#DCE9FA]"
                    >
                        <FolderOpen size={14} /> Choose from Previous Submissions
                    </button>
                )}
                {file && (
                    <button type="button" onClick={() => { setError(''); onChange(null) }}
                        className="text-xs font-extrabold text-muted hover:underline">
                        {previous ? 'Use previous' : 'Remove'}
                    </button>
                )}
            </div>

            {note && <p className="mt-2 text-xs sm:text-sm italic leading-5 text-[#65758B]">Note: {note}</p>}
            <p className="mt-1 text-xs text-[#8A96A5]">Accepted formats: {formatsText}. Max 10 MB.</p>
            {cropTo && (
                <p className="text-xs text-[#65758B]">
                    Required dimensions: <strong>{cropTo.w} × {cropTo.h}px</strong>. Images will be cropped automatically if needed.
                </p>
            )}
            {error && <p className="mt-1 text-sm font-semibold text-[#D92D4B]">{error}</p>}

            {kind && (
                <PreviousFilesModal
                    open={pickerOpen}
                    kind={kind}
                    label={label}
                    currentId={reusing ? previous.id : undefined}
                    onClose={() => setPickerOpen(false)}
                    onPick={(item) => onChange(null, item)}
                />
            )}
        </div>
    )
}

export function ToggleButton({ selected, onClick, children }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`min-w-[76px] px-4 py-2 rounded-lg text-xs font-extrabold transition-colors ${selected ? 'bg-primary text-white shadow-sm' : 'bg-transparent text-[#607089] hover:text-primary'}`}
        >
            {children}
        </button>
    )
}

export function SummaryItem({ label, value }) {
    return (
        <div>
            <p className="text-xs font-bold uppercase tracking-[0.07em] text-[#8A96A5]">{label}</p>
            <p className="mt-1 text-sm font-bold text-ink break-words">{value || '—'}</p>
        </div>
    )
}

// ---------- Delivery date notice (FR-1.8) ----------
export const DELIVERY_NOTICE = {
    title: 'Important Instructions Regarding Delivery Date',
    intro: 'Please read the following information carefully before applying.',
    points: [
        'The delivery date shown on the application form is only an estimated date; it is not final or guaranteed.',
        'The delivery date may change depending on how long it takes to receive approval from your department.',
        'Delivery time also depends on when you pay the prescribed fee. If payment is delayed, delivery may also be pushed back.',
        'Delivery time may increase if any errors or discrepancies are found in the application information, or if corrections are needed.',
        'The authorities may change the delivery date due to government or university holidays and unavoidable administrative reasons.',
    ],
    closing: 'Therefore, do not treat the displayed date as 100% certain; consider it only as a probable timeframe.',
    checkbox: 'I have read, understood, and accepted all of the above information.',
}

function NoticeBody() {
    return (
        <>
            <p className="text-sm text-muted">{DELIVERY_NOTICE.intro}</p>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-ink">
                {DELIVERY_NOTICE.points.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <p className="mt-3 text-sm font-bold text-ink">{DELIVERY_NOTICE.closing}</p>
        </>
    )
}

export function DeliveryNoticeModal({ open, onCancel, onAccept }) {
    const [checked, setChecked] = useState(false)
    useEffect(() => { if (open) setChecked(false) }, [open])
    if (!open) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
            <div className="max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between gap-4">
                    <h3 className="text-lg font-black text-ink">{DELIVERY_NOTICE.title}</h3>
                    <button type="button" onClick={onCancel} aria-label="Close" className="text-muted hover:text-ink">
                        <X size={18} />
                    </button>
                </div>
                <div className="mt-3"><NoticeBody /></div>
                <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-[#DDE6F3] bg-[#F7F9FC] p-3">
                    <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => setChecked(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#2D68C4]"
                    />
                    <span className="text-sm font-semibold text-ink">{DELIVERY_NOTICE.checkbox}</span>
                </label>
                <div className="mt-5 flex justify-end gap-3">
                    <button type="button" onClick={onCancel}
                        className="rounded-xl border border-primary/30 bg-white px-5 py-2.5 text-sm font-extrabold text-primary hover:bg-primary-soft">
                        Cancel
                    </button>
                    <button type="button" disabled={!checked} onClick={onAccept}
                        className="rounded-xl bg-primary px-5 py-2.5 text-sm font-extrabold text-white hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed">
                        Agree and Proceed
                    </button>
                </div>
            </div>
        </div>
    )
}

// Collapsible version of the same text, shown under the delivery date.
export function DeliveryNoticeBox() {
    return (
        <details className="group mt-5 rounded-xl border border-[#F3A4B4] bg-[#FFF1F4] px-4 py-3 text-[#D92D4B]">
            <summary className="flex cursor-pointer list-none items-center gap-3 text-sm font-extrabold">
                <AlertTriangle size={18} className="shrink-0" />
                Important information about delivery date
            </summary>
            <div className="mt-3 text-ink"><NoticeBody /></div>
        </details>
    )
}

// ---------- Preview page pieces ----------
// Stage names only. Students never see staff names (FR-1.14).
const ROUTE_STAGES = [
    'Scrutiny', 'Department Head', 'Central Audit',
    'Document Generation', 'Verification', 'Signing', 'Collection',
]

export function InfoCard({ title, children }) {
    return (
        <section className="rounded-2xl border border-[#DDE6F3] bg-white p-5 shadow-sm">
            <h3 className="text-base font-black text-ink">{title}</h3>
            <div className="mt-4">{children}</div>
        </section>
    )
}

export function InfoGrid({ items }) {
    return (
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {items.map(([label, value]) => <SummaryItem key={label} label={label} value={value} />)}
        </div>
    )
}

export function RouteCard() {
    return (
        <InfoCard title="Application Route">
            <ol className="flex flex-wrap gap-2">
                {ROUTE_STAGES.map((s, i) => (
                    <li key={s} className="flex items-center gap-2 rounded-lg bg-primary-soft px-3 py-1.5 text-xs font-bold text-primary">
                        <span className="opacity-60">{i + 1}</span>{s}
                    </li>
                ))}
            </ol>
        </InfoCard>
    )
}

// Each item: { label, field, kind, id, name, file, reused }.
// View works for a newly picked file (in the browser) and for a stored one (through the server).
export function AttachmentsCard({ items, onPick, disabled }) {
    const [pickerFor, setPickerFor] = useState(null)

    function view(item) {
        if (item.file) {
            const url = URL.createObjectURL(item.file)
            window.open(url, '_blank', 'noopener')
            setTimeout(() => URL.revokeObjectURL(url), 60000)
        } else if (item.id) {
            openStoredFile(item.id)
        }
    }

    return (
        <InfoCard title="Attachments">
            <div className="grid gap-3 sm:grid-cols-2">
                {items.map((item) => (
                    <div key={item.label} className="flex items-center gap-3 rounded-xl border border-[#DDE6F3] bg-white p-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                            <FileText size={17} />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-sm font-extrabold text-ink">{item.label}</span>
                            <span className="block truncate text-xs text-muted">
                                {item.name}{item.reused ? ' (previously submitted)' : ''}
                            </span>
                        </span>
                        <button type="button" disabled={!item.file && !item.id} onClick={() => view(item)}
                            className="shrink-0 text-xs font-extrabold text-primary hover:underline disabled:opacity-40">View</button>
                        {onPick && item.kind && (
                            <button type="button" disabled={disabled} onClick={() => setPickerFor(item)}
                                className="shrink-0 text-xs font-extrabold text-muted hover:underline disabled:opacity-40">Change</button>
                        )}
                    </div>
                ))}
            </div>
            <PreviousFilesModal
                open={!!pickerFor}
                kind={pickerFor?.kind}
                label={pickerFor?.label}
                currentId={pickerFor?.id}
                onClose={() => setPickerFor(null)}
                onPick={(picked) => onPick(pickerFor.field, picked)}
            />
        </InfoCard>
    )
}

// ---------- Payment method popup ----------
// Lets the student choose an available payment method before continuing to the mock payment flow.
export function PaymentMethodModal({ open, amount, onClose, onPickBkash }) {
    if (!open) return null
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-[460px] rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-[#E4EAF3] px-5 py-4">
                    <h3 className="text-base font-black text-ink">Choose Payment Method</h3>
                    <button type="button" onClick={onClose} aria-label="Close" className="text-muted hover:text-ink">
                        <X size={18} />
                    </button>
                </div>
                <div className="space-y-3 p-5">
                    <p className="text-sm text-muted">Amount to pay: <strong className="text-ink">৳{amount}</strong></p>

                    <button type="button" onClick={onPickBkash}
                        className="flex w-full items-center gap-4 rounded-xl border border-[#DDE6F3] bg-white p-4 text-left hover:border-primary hover:bg-[#F7F9FC]">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FDE8EE] text-[#E2136E]">
                            <Smartphone size={20} />
                        </span>
                        <span>
                            <span className="block text-sm font-extrabold text-ink">Pay with bKash</span>
                            <span className="block text-xs text-muted">Mobile wallet (demo gateway)</span>
                        </span>
                    </button>

                    <div className="flex w-full cursor-not-allowed items-center gap-4 rounded-xl border border-[#E4EAF3] bg-[#F7F9FC] p-4 opacity-60">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-muted">
                            <CreditCard size={20} />
                        </span>
                        <span>
                            <span className="block text-sm font-extrabold text-ink">Card &amp; Other Methods</span>
                            <span className="block text-xs text-muted">Not available yet</span>
                        </span>
                    </div>
                </div>
                <div className="flex justify-end border-t border-[#E4EAF3] px-5 py-3">
                    <button type="button" onClick={onClose}
                        className="rounded-xl border border-primary/30 bg-white px-5 py-2 text-sm font-extrabold text-primary hover:bg-primary-soft">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    )
}

// Page frame: banner, left column of cards (children), sticky fee card on the right.
export function PreviewLayout({
    children, feeRows, payable, expectedDelivery,
    error, submitting, onEdit, onSubmit,
}) {
    return (
        <div>
            <div className="rounded-2xl border border-[#BFE3EE] bg-[#E8F6FA] p-4 text-sm text-[#0E6F8A]">
                <p className="font-extrabold">Application Preview</p>
                <p className="mt-1">
                    Check your details carefully. Once you pay and submit, the information cannot be changed.
                </p>
            </div>

            <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_340px]">
                <div className="space-y-5">{children}</div>

                <aside className="space-y-4 lg:sticky lg:top-6">
                    <section className="rounded-2xl border border-[#DDE6F3] bg-white p-5 shadow-sm">
                        <h3 className="text-base font-black text-ink">Fee Summary</h3>
                        <dl className="mt-4 space-y-2 text-sm">
                            {feeRows.map(([label, value]) => (
                                <div key={label} className="flex justify-between gap-3">
                                    <dt className="text-muted">{label}</dt>
                                    <dd className="font-bold text-ink">{value}</dd>
                                </div>
                            ))}
                            <div className="flex justify-between gap-3 border-t border-[#E4EAF3] pt-3 text-base">
                                <dt className="font-extrabold text-ink">Payable</dt>
                                <dd className="font-black text-primary">৳{payable}</dd>
                            </div>
                        </dl>
                        <div className="mt-4 rounded-xl bg-[#F7F9FC] p-3 text-xs text-muted">
                            Expected delivery
                            <p className="mt-1 text-sm font-extrabold text-ink">{expectedDelivery || '—'}</p>
                            <p className="mt-1">Estimate only. Confirmed after your department head approves.</p>
                        </div>

                        {error && (
                            <p className="mt-4 rounded-lg border border-[#F3C6C6] bg-[#FFF0F0] px-3 py-2 text-sm font-bold text-[#B13A3A]">
                                {error}
                            </p>
                        )}

                        <button type="button" disabled={submitting} onClick={onSubmit}
                            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-extrabold text-white hover:bg-primary-dark disabled:opacity-50">
                            <Send size={16} /> {submitting ? 'Submitting…' : 'Submit & Pay'}
                        </button>
                        <button type="button" disabled={submitting} onClick={onEdit}
                            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-white px-5 py-3 text-sm font-extrabold text-primary hover:bg-primary-soft disabled:opacity-50">
                            <ArrowLeft size={16} /> Edit Application
                        </button>
                    </section>
                </aside>
            </div>
        </div>
    )
}

// ---------- Photo and signature from the student's profile (read-only) ----------
function useProfileImage(kind) {
    const [state, setState] = useState({ src: '', failed: false })

    useEffect(() => {
        let cancelled = false
        let url = ''
        client.get(`/profile/${kind}`, { responseType: 'blob' })
            .then(({ data }) => {
                if (cancelled) return
                url = URL.createObjectURL(data)
                setState({ src: url, failed: false })
            })
            .catch(() => !cancelled && setState({ src: '', failed: true }))
        return () => {
            cancelled = true
            if (url) URL.revokeObjectURL(url)
        }
    }, [kind])

    return state
}

function ProfileImage({ kind, label, className }) {
    const { src, failed } = useProfileImage(kind)
    return (
        <div>
            <p className="text-xs font-bold uppercase tracking-[0.07em] text-[#8A96A5]">{label}</p>
            <div className="mt-2 inline-flex items-center justify-center overflow-hidden rounded-lg border border-[#DDE6F3] bg-[#F7F9FC]">
                {src ? (
                    <img src={src} alt={label} className={className} />
                ) : (
                    <span className={`flex items-center justify-center text-xs text-muted ${className}`}>
                        {failed ? 'Not available' : 'Loading…'}
                    </span>
                )}
            </div>
        </div>
    )
}

export function ProfileImagesCard({ title = 'Photo and signature' }) {
    return (
        <InfoCard title={title}>
            <div className="flex flex-wrap gap-x-16 gap-y-6">
                <ProfileImage kind="photo" label="Photo" className="h-[110px] w-[110px] object-cover" />
                <ProfileImage kind="signature" label="Signature" className="h-[60px] w-[225px] object-contain bg-white" />
            </div>
        </InfoCard>
    )
}

// ---------- Keep half-filled forms across reloads and page changes ----------
// sessionStorage: survives reload and navigation, cleared when the tab closes.
export function loadDraft(key) {
    try { return JSON.parse(sessionStorage.getItem(key)) } catch { return null }
}
export function saveDraft(key, value) {
    try { sessionStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full or blocked: ignore */ }
}
export function clearDraft(key) {
    try { sessionStorage.removeItem(key) } catch { /* ignore */ }
}