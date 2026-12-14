import { useState } from 'react'
import { CheckCircle2, Download, FileSpreadsheet, Images, TriangleAlert, XCircle } from 'lucide-react'
import { adminApi, apiMessage } from '../../../services/api/admin.js'

// Generic two-step Excel import: choose file -> "Check file" (preview, nothing saved) -> "Import".
// run(file, images, dryRun) must return the server response. renderResult(result) adds page-specific output.
export default function BulkImportPanel({ templateKind, allowImages = false, imageHint, run, importLabel, summarize, renderResult }) {
  const [file, setFile] = useState(null)
  const [images, setImages] = useState([])
  const [preview, setPreview] = useState(null)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const resetOutput = () => { setPreview(null); setResult(null); setError('') }

  async function check() {
    setBusy(true); resetOutput()
    try { setPreview(await run(file, images, true)) } catch (e) { setError(apiMessage(e)) } finally { setBusy(false) }
  }

  async function commit() {
    setBusy(true); setError('')
    try { setResult(await run(file, images, false)); setPreview(null) } catch (e) { setError(apiMessage(e)) } finally { setBusy(false) }
  }

  function startOver() { setFile(null); setImages([]); resetOutput() }

  const rowStatus = (r) => (r.errors.length ? 'error' : r.warnings.length ? 'warning' : 'ok')

  return (
    <div className="mt-6 space-y-5">
      {!result && (
        <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-black text-ink">1. Choose your file</h2>
            <button type="button" onClick={() => adminApi.downloadTemplate(templateKind).catch((e) => setError(apiMessage(e)))}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#DDE6F2] px-4 text-xs font-extrabold text-primary hover:bg-primary-soft">
              <Download size={15} /> Download template
            </button>
          </div>

          <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#B8C9E3] bg-[#F8FAFD] p-4">
            <FileSpreadsheet size={22} className="text-primary" />
            <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink">{file ? file.name : 'Select an Excel (.xlsx) file'}</span>
            <input type="file" accept=".xlsx" className="hidden" onChange={(e) => { setFile(e.target.files?.[0] ?? null); resetOutput() }} />
          </label>

          {allowImages && (
            <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#B8C9E3] bg-[#F8FAFD] p-4">
              <Images size={22} className="text-primary" />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block font-bold text-ink">{images.length ? `${images.length} image file${images.length === 1 ? '' : 's'} selected` : 'Photos and signatures (optional)'}</span>
                <span className="block text-xs text-muted">{imageHint}</span>
              </span>
              <input type="file" accept="image/png,image/jpeg" multiple className="hidden" onChange={(e) => { setImages(Array.from(e.target.files ?? [])); resetOutput() }} />
            </label>
          )}

          <button type="button" disabled={!file || busy} onClick={check}
            className="mt-5 h-12 rounded-xl bg-primary px-6 text-sm font-extrabold text-white hover:bg-primary-dark disabled:opacity-50">
            {busy && !preview ? 'Checking...' : 'Check file'}
          </button>
        </section>
      )}

      {error && <p className="rounded-xl border border-[#F5D5D5] bg-[#FFF5F5] px-4 py-3 text-sm font-bold text-[#B42318]">{error}</p>}

      {preview && (
        <section className="rounded-2xl border border-[#DDE6F2] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF1F6] p-5">
            <div>
              <h2 className="text-base font-black text-ink">2. Preview</h2>
              <p className="mt-1 text-xs text-muted">Nothing has been saved yet. {preview.validCount} ready, {preview.errorCount} need attention.</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={startOver} className="h-11 rounded-xl border border-[#DDE6F2] px-4 text-sm font-extrabold text-ink">Start over</button>
              <button type="button" disabled={busy || preview.validCount === 0} onClick={commit}
                className="h-11 rounded-xl bg-primary px-5 text-sm font-extrabold text-white hover:bg-primary-dark disabled:opacity-50">
                {busy ? 'Importing...' : importLabel(preview)}
              </button>
            </div>
          </div>
          {preview.notes?.length > 0 && (
            <ul className="space-y-1 border-b border-[#EDF1F6] bg-[#FFFAEB] px-5 py-3 text-xs font-bold text-[#B54708]">
              {preview.notes.map((n) => <li key={n}>{n}</li>)}
            </ul>
          )}
          <div className="max-h-[480px] overflow-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="sticky top-0 bg-[#F8FAFD] text-xs font-black uppercase tracking-[0.08em] text-muted">
                <tr><th className="px-5 py-3">Row</th><th className="px-5 py-3">Record</th><th className="px-5 py-3">Result</th></tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F6]">
                {preview.rows.map((r) => {
                  const st = rowStatus(r)
                  return (
                    <tr key={r.row}>
                      <td className="px-5 py-3 font-bold text-muted">{r.row}</td>
                      <td className="px-5 py-3 font-bold text-ink">{r.label}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-start gap-2">
                          {st === 'ok' && <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#067647]" />}
                          {st === 'warning' && <TriangleAlert size={16} className="mt-0.5 shrink-0 text-[#B54708]" />}
                          {st === 'error' && <XCircle size={16} className="mt-0.5 shrink-0 text-[#B42318]" />}
                          <div className="text-xs leading-5">
                            {st === 'ok' && <span className="font-bold text-[#067647]">Ready</span>}
                            {r.errors.map((m) => <p key={m} className="font-bold text-[#B42318]">{m}</p>)}
                            {r.warnings.map((m) => <p key={m} className="font-bold text-[#B54708]">{m}</p>)}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {result && (
        <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={22} className="mt-0.5 text-[#067647]" />
            <div>
              <h2 className="text-base font-black text-ink">Import finished</h2>
              <p className="mt-1 text-sm text-muted">{summarize(result)}</p>
            </div>
          </div>
          {renderResult?.(result)}
          {result.failed?.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-black uppercase tracking-[0.08em] text-[#B42318]">Not imported ({result.failed.length})</p>
              <ul className="mt-2 space-y-1 text-xs">
                {result.failed.map((f) => <li key={f.row}><span className="font-bold text-ink">Row {f.row} · {f.label}:</span> <span className="text-[#B42318]">{f.errors.join('; ')}</span></li>)}
              </ul>
            </div>
          )}
          <button type="button" onClick={startOver} className="mt-6 h-11 rounded-xl bg-primary px-5 text-sm font-extrabold text-white hover:bg-primary-dark">Import another file</button>
        </section>
      )}
    </div>
  )
}
