import { ArrowLeft, Send } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import StudentPageShell from '../../../components/student/StudentPageShell.jsx'
import { createMockRequest } from '../../../services/mockRequestStore.js'
import TranscriptApplicationForm from './TranscriptApplicationForm.jsx'
import GradeSheetApplicationForm from './GradeSheetApplicationForm.jsx'
import CertificateApplicationForm from './CertificateApplicationForm.jsx'

const labels = {
  certificate: 'Certificate',
  transcript: 'Transcript',
  'grade-sheet': 'Grade Sheet',
}

export default function DocumentForm({ type: providedType }) {
  const params = useParams()
  const type = providedType || params.type

  if (type === 'certificate') {
    return <CertificateApplicationForm />
  }

  if (type === 'transcript') {
    return <TranscriptApplicationForm />
  }

  if (type === 'grade-sheet') {
    return <GradeSheetApplicationForm />
  }

  return <StandardDocumentForm type={type} />
}

function StandardDocumentForm({ type }) {
  const navigate = useNavigate()
  const title = labels[type] || 'Document'
  const [purpose, setPurpose] = useState('')
  const [remarks, setRemarks] = useState('')
  const [semester, setSemester] = useState('7th Semester')
  const [copies, setCopies] = useState(1)
  const [submitted, setSubmitted] = useState(null)

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(createMockRequest(title, { purpose, remarks, semester, copies }))
  }

  if (submitted) {
    return (
      <StudentPageShell eyebrow="Document Applications" title="Request Submitted" description="Your mock document request has been added successfully.">
        <section className="max-w-[760px] rounded-[24px] border border-[#DCE8E2] bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-black text-ink">Application submitted successfully</h2>
          <p className="mt-2 text-sm leading-6 text-muted">You can now follow the request from My Requests.</p>
          <div className="mt-6 rounded-2xl bg-[#F7F9FC] border border-[#E4EAF3] p-5">
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#8A96A5]">Request ID</p>
            <p className="mt-1 font-extrabold text-ink">{submitted.id}</p>
          </div>
          <button type="button" onClick={() => navigate('/student/requests')} className="mt-6 px-5 py-3 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-primary-dark transition-colors">View My Requests</button>
        </section>
      </StudentPageShell>
    )
  }

  return (
    <StudentPageShell eyebrow="Document Applications" title={`Apply for ${title}`} description={`Complete the ${title.toLowerCase()} application.`}>
      <section className="max-w-[820px] rounded-[24px] border border-[#E2EAF5] bg-white overflow-hidden">
        <div className="px-5 sm:px-6 py-5 border-b border-[#EDF1F6] flex items-start gap-4">
          <button type="button" onClick={() => navigate('/student/apply')} className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0 hover:bg-[#DCE9FF] transition-colors"><ArrowLeft size={17} /></button>
          <div><p className="text-xs font-black uppercase tracking-[0.15em] text-primary">New Application</p><h2 className="mt-1 text-xl font-black text-ink">{title} Request</h2></div>
        </div>
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          <label className="block"><span className="text-sm font-bold text-ink">Purpose of Request</span><select value={purpose} onChange={(e) => setPurpose(e.target.value)} required className="form-input mt-2"><option value="">Select purpose</option><option>Higher Studies</option><option>Job Application</option><option>Scholarship</option><option>Official Use</option><option>Personal Record</option><option>Other</option></select></label>
          {type === 'grade-sheet' && <label className="block"><span className="text-sm font-bold text-ink">Semester</span><select value={semester} onChange={(e) => setSemester(e.target.value)} className="form-input mt-2">{['1st Semester','2nd Semester','3rd Semester','4th Semester','5th Semester','6th Semester','7th Semester'].map((s) => <option key={s}>{s}</option>)}</select></label>}
          {type === 'transcript' && <label className="block"><span className="text-sm font-bold text-ink">Number of Copies</span><input type="number" min="1" max="5" value={copies} onChange={(e) => setCopies(Number(e.target.value))} className="form-input mt-2" /></label>}
          <label className="block"><span className="text-sm font-bold text-ink">Remarks <span className="font-normal text-muted">(optional)</span></span><textarea rows="4" value={remarks} onChange={(e) => setRemarks(e.target.value)} className="form-input mt-2 resize-none" placeholder="Add any relevant note for the processing office..." /></label>
          <div className="pt-2 flex justify-end gap-3"><button type="button" onClick={() => navigate('/student/apply')} className="px-5 py-3 rounded-xl border border-primary/30 bg-white text-primary text-sm font-extrabold hover:bg-primary-soft transition-colors">Cancel</button><button type="submit" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-primary-dark transition-colors"><Send size={16} /> Submit Request</button></div>
        </form>
      </section>
    </StudentPageShell>
  )
}
