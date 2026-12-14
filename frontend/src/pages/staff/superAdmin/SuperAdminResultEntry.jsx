import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LockOpen, Plus, Search, Trash2 } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import { useApiData } from '../../../hooks/useApiData.js'
import { adminApi, apiMessage } from '../../../services/api/admin.js'

const blankCourse = () => ({ courseCode: '', courseTitle: '', credits: '', grade: '' })

export default function SuperAdminResultEntry() {
  const [params, setParams] = useSearchParams()
  const studentId = params.get('student')
  const level = params.get('level') || ''

  const [q, setQ] = useState('')
  const [matches, setMatches] = useState([])
  const [student, setStudent] = useState(null)
  const [courses, setCourses] = useState([blankCourse()])
  const [finalized, setFinalized] = useState(false)
  const [message, setMessage] = useState(null) // { type: 'ok' | 'error', text }
  const [busy, setBusy] = useState(false)

  const semesters = useApiData(() => adminApi.semesters(), [])
  const grades = useApiData(() => adminApi.grades(), [])
  const results = useApiData(() => (studentId ? adminApi.getResults(studentId) : Promise.resolve(null)), [studentId])

  // Student picked from the URL (e.g. from the student detail page).
  useEffect(() => {
    if (!studentId) { setStudent(null); return }
    adminApi.getStudent(studentId).then(setStudent).catch(() => setStudent(null))
  }, [studentId])

  // Search-as-you-type for the student picker.
  useEffect(() => {
    if (q.trim().length < 2) { setMatches([]); return undefined }
    const t = setTimeout(() => adminApi.listStudents({ q: q.trim(), limit: 8 }).then((d) => setMatches(d.students)).catch(() => setMatches([])), 250)
    return () => clearTimeout(t)
  }, [q])

  // Fill the table with what is already saved for this student and semester.
  const saved = results.data?.semesters.find((s) => String(s.level) === level)
  useEffect(() => {
    if (!saved) { setCourses([blankCourse()]); setFinalized(false); return }
    setCourses(saved.courses.length ? saved.courses.map((c) => ({ courseCode: c.courseCode, courseTitle: c.courseTitle, credits: String(c.credits), grade: c.grade })) : [blankCourse()])
    setFinalized(saved.isFinalized)
  }, [saved])

  const points = useMemo(() => Object.fromEntries((grades.data ?? []).map((g) => [g.grade, g.point])), [grades.data])
  const gpa = useMemo(() => {
    let cr = 0, pts = 0
    for (const c of courses) {
      const credits = Number(c.credits)
      if (credits > 0 && points[c.grade] !== undefined) { cr += credits; pts += credits * points[c.grade] }
    }
    return cr ? Math.round((pts / cr) * 100) / 100 : null
  }, [courses, points])

  const setQuery = (next) => setParams(next, { replace: true })
  const pick = (s) => { setQ(''); setMatches([]); setMessage(null); setQuery({ student: String(s.id), ...(level ? { level } : {}) }) }
  const edit = (i, key, value) => { setCourses((cs) => cs.map((c, idx) => (idx === i ? { ...c, [key]: value } : c))); setMessage(null) }

  async function save(finalize) {
    if (finalize && !window.confirm('Finalize this semester? Finalized results are used for transcripts and certificates and cannot be edited until reopened.')) return
    setBusy(true); setMessage(null)
    const filled = courses.filter((c) => c.courseCode || c.courseTitle || c.credits || c.grade)
    try {
      const out = await adminApi.saveResults(studentId, level, { courses: filled, finalize })
      results.reload()
      setMessage({ type: 'ok', text: finalize ? `Saved and finalized. Semester GPA ${out.gpa}.` : `Saved. Semester GPA ${out.gpa ?? '-'}.` })
    } catch (e) { setMessage({ type: 'error', text: apiMessage(e) }) } finally { setBusy(false) }
  }

  async function reopen() {
    if (!window.confirm('Reopen this semester for editing? It will no longer count towards CGPA until finalized again.')) return
    setBusy(true); setMessage(null)
    try { await adminApi.setFinalized(studentId, level, false); results.reload() } catch (e) { setMessage({ type: 'error', text: apiMessage(e) }) } finally { setBusy(false) }
  }

  const ready = student && level
  const locked = finalized

  return (
    <StaffLayout title="Enter results" description="Enter or correct one student's results for one semester. Finalize when the results are confirmed.">
      <div className="mt-7 space-y-5">
        <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5 sm:p-6">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="relative">
              <span className="text-xs font-black uppercase tracking-[0.08em] text-muted">Student</span>
              {student ? (
                <div className="mt-1.5 flex items-center justify-between rounded-xl border border-[#DDE6F2] bg-[#F8FAFD] px-4 py-3">
                  <div>
                    <p className="text-sm font-extrabold text-ink">{student.name}</p>
                    <p className="text-xs text-muted">{student.registrationNo} · {student.departmentCode} · {student.sessionYear}</p>
                  </div>
                  <button type="button" onClick={() => setQuery({})} className="text-xs font-extrabold text-primary">Change</button>
                </div>
              ) : (
                <>
                  <div className="relative mt-1.5">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                    <input className="form-input pl-10" placeholder="Search by name or registration no." value={q} onChange={(e) => setQ(e.target.value)} />
                  </div>
                  {matches.length > 0 && (
                    <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-[#DDE6F2] bg-white shadow-lg">
                      {matches.map((s) => (
                        <li key={s.id}>
                          <button type="button" onClick={() => pick(s)} className="w-full px-4 py-2.5 text-left hover:bg-primary-soft">
                            <span className="block text-sm font-extrabold text-ink">{s.name}</span>
                            <span className="block text-xs text-muted">{s.registrationNo} · {s.departmentCode} · {s.sessionYear}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>

            <label className="block">
              <span className="text-xs font-black uppercase tracking-[0.08em] text-muted">Semester</span>
              <select className="form-input mt-1.5" value={level} onChange={(e) => { setMessage(null); setQuery({ ...(studentId ? { student: studentId } : {}), ...(e.target.value ? { level: e.target.value } : {}) }) }}>
                <option value="">Select semester</option>
                {(semesters.data ?? []).map((s) => {
                  const st = results.data?.semesters.find((x) => x.level === s.level)
                  return <option key={s.id} value={s.level}>{s.name}{st?.isFinalized ? ' (finalized)' : st?.courses.length ? ' (draft)' : ''}</option>
                })}
              </select>
            </label>
          </div>
        </section>

        {ready && (
          <section className="rounded-2xl border border-[#DDE6F2] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF1F6] p-5">
              <div>
                <h2 className="text-base font-black text-ink">{semesters.data?.find((s) => String(s.level) === level)?.name} results</h2>
                <p className="mt-1 text-xs text-muted">Semester GPA (calculated): <span className="font-black text-ink">{gpa ?? '-'}</span></p>
              </div>
              <span className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${locked ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#F2F4F7] text-[#475467]'}`}>{locked ? 'Finalized' : 'Draft'}</span>
            </div>

            {locked && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF1F6] bg-[#FFFAEB] px-5 py-3">
                <p className="text-xs font-bold text-[#B54708]">This semester is finalized and read-only.</p>
                <button type="button" disabled={busy} onClick={reopen} className="inline-flex items-center gap-2 rounded-lg border border-[#FEDF89] bg-white px-3 py-1.5 text-xs font-extrabold text-[#B54708]"><LockOpen size={14} /> Reopen for editing</button>
              </div>
            )}

            <div className="overflow-x-auto p-5">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="text-xs font-black uppercase tracking-[0.08em] text-muted">
                  <tr><th className="pb-2 pr-3">Course code</th><th className="pb-2 pr-3">Course title</th><th className="pb-2 pr-3">Credits</th><th className="pb-2 pr-3">Grade</th><th className="pb-2 pr-3">Point</th><th className="pb-2" /></tr>
                </thead>
                <tbody>
                  {courses.map((c, i) => (
                    <tr key={i}>
                      <td className="py-1.5 pr-3"><input className="form-input !min-h-[42px] w-32" value={c.courseCode} disabled={locked} onChange={(e) => edit(i, 'courseCode', e.target.value)} /></td>
                      <td className="py-1.5 pr-3"><input className="form-input !min-h-[42px]" value={c.courseTitle} disabled={locked} onChange={(e) => edit(i, 'courseTitle', e.target.value)} /></td>
                      <td className="py-1.5 pr-3"><input className="form-input !min-h-[42px] w-24" inputMode="decimal" value={c.credits} disabled={locked} onChange={(e) => edit(i, 'credits', e.target.value)} /></td>
                      <td className="py-1.5 pr-3">
                        <select className="form-input !min-h-[42px] w-24" value={c.grade} disabled={locked} onChange={(e) => edit(i, 'grade', e.target.value)}>
                          <option value="" />
                          {(grades.data ?? []).map((g) => <option key={g.grade} value={g.grade}>{g.grade}</option>)}
                        </select>
                      </td>
                      <td className="py-1.5 pr-3 font-bold text-muted">{points[c.grade] ?? '-'}</td>
                      <td className="py-1.5">
                        {!locked && courses.length > 1 && <button type="button" onClick={() => setCourses((cs) => cs.filter((_, idx) => idx !== i))} className="rounded-lg p-2 text-[#B42318] hover:bg-[#FFF5F5]" aria-label="Remove course"><Trash2 size={16} /></button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!locked && (
                <button type="button" onClick={() => setCourses((cs) => [...cs, blankCourse()])} className="mt-3 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-extrabold text-primary hover:bg-primary-soft"><Plus size={14} /> Add course</button>
              )}
            </div>

            {message && <p className={`mx-5 mb-4 rounded-xl border px-4 py-3 text-sm font-bold ${message.type === 'ok' ? 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]' : 'border-[#F5D5D5] bg-[#FFF5F5] text-[#B42318]'}`}>{message.text}</p>}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF1F6] p-5">
              <Link to={`/staff/super-admin/students/${studentId}`} className="text-sm font-extrabold text-primary">View student</Link>
              {!locked && (
                <div className="flex gap-3">
                  <button type="button" disabled={busy} onClick={() => save(false)} className="h-11 rounded-xl border border-[#DDE6F2] px-5 text-sm font-extrabold text-ink disabled:opacity-50">Save draft</button>
                  <button type="button" disabled={busy} onClick={() => save(true)} className="h-11 rounded-xl bg-primary px-5 text-sm font-extrabold text-white hover:bg-primary-dark disabled:opacity-50">Save and finalize</button>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </StaffLayout>
  )
}
