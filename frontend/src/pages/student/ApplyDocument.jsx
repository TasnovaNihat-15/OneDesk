import { ArrowRight, FileText, GraduationCap } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import StudentPageShell from '../../components/student/StudentPageShell.jsx'

const documents = [
  { id: 'certificate', title: 'Certificate', description: 'Submit a request for an official academic certificate.', icon: GraduationCap },
  { id: 'transcript', title: 'Transcript', description: 'Request an official academic transcript.', icon: FileText },
  { id: 'grade-sheet', title: 'Grade Sheet', description: 'Request a grade sheet for a completed semester.', icon: FileText },
]

export default function ApplyDocument() {
  const navigate = useNavigate()

  return (
    <StudentPageShell

      title="Apply for a Document"

    >
      <section>
        <div className="grid md:grid-cols-3 gap-5">
          {documents.map(({ id, title, description, icon: Icon }) => (
            <button key={id} type="button" onClick={() => navigate(`/student/apply/${id}`)} className="group text-left min-h-[250px] rounded-[24px] border border-[#E2EAF5] bg-white p-6 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_18px_45px_rgba(45,104,196,0.10)] transition-all">
              <span className="w-12 h-12 rounded-2xl bg-primary-soft text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors"><Icon size={23} /></span>
              <h2 className="mt-6 text-xl font-black text-ink">{title}</h2>
              <p className="mt-2.5 text-sm leading-6 text-muted">{description}</p>
              <span className="mt-8 inline-flex items-center gap-2 text-sm font-extrabold text-primary">Start Application <ArrowRight size={15} /></span>
            </button>
          ))}
        </div>
      </section>

    </StudentPageShell>
  )
}
