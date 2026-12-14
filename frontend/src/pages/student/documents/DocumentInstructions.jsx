import { ArrowLeft, BookOpen, FileText, CheckCircle2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import StudentPageShell from '../../../components/student/StudentPageShell.jsx'

const instructionSets = {
  certificate: {
    title: 'Certificate',
    icon: FileText,
    heading: 'Certificate Application Instructions',
    intro: 'Before submitting your certificate application, please follow the instructions below carefully:',
    items: [
      'Provide all required information accurately and clearly identify the examination for which the certificate is requested. Incorrect, incomplete, or concealed information may prevent the certificate from being issued.',
      'A Normal certificate is estimated to be delivered after 15 working days from receipt of the application. Express delivery is estimated at 7 working days.',
      'Normal fees are ৳25 for a Provisional Certificate, ৳700 for an Original Certificate, and ৳800 for a Duplicate Certificate. Express service adds ৳200 to the applicable certificate fee for each copy.',
      'An application cannot be accepted before the relevant examination result has been officially published.',
      'An application cannot be accepted within the first 7 working days after publication of the examination result.',
      'When applying for an Original Certificate, attach a scan of the Provisional Certificate with the application.',
      'For a Provisional Certificate, keep the original University ID available for verification and collection.',
      'Upload clear copies of all required files. Providing nominee information is optional; if a nominee is added, the nominee photo and Student ID or NID must also be provided.',
    ],
  },
  'grade-sheet': {
    title: 'Grade Sheet',
    icon: FileText,
    heading: 'Grade Sheet Application Instructions',
    intro: 'Before submitting your grade sheet application, please follow the instructions below carefully:',
    items: [
      'Fill in all personal and academic information accurately according to the university record.',
      'Select your preferred delivery type. The total payment will be determined based on the selected option.',
      'Upload the required documents: a recent passport-size photograph (300px × 300px, JPG/PNG) and a scanned copy of your signature in the prescribed format.',
      'All uploaded documents must be clear, readable, and in the required format.',
      'The expected delivery date shown by the system is approximate and may change after verification and approval.',
      'Providing nominee information is optional. If provided, the nominee photograph and identification information may also be uploaded.',
      'Check all information carefully before submitting. Incorrect or incomplete information may delay the application process.',
      'Only one grade sheet application can be submitted for a semester. Multiple applications for the same semester will not be accepted.',
      'This is an updated eService Portal process. If you have already collected the grade sheet for the same semester through the previous system or manually, do not apply again for that semester. A duplicate request may be treated as invalid.',
    ],
  },
  transcript: {
    title: 'Transcript',
    icon: FileText,
    heading: 'Transcript Application Instructions',
    intro: 'Before submitting your transcript application, please follow the instructions below carefully:',
    items: [
      'Fill in all personal and academic information accurately according to the university record.',
      'Select your preferred delivery type. The total payment will be determined based on the selected option.',
      'Upload the required documents: a recent passport-size photograph (300px × 300px, JPG/PNG), a scanned copy of your signature, and the required certificate/document scans in the prescribed format.',
      'Where required, scan the front and back sides of the relevant certificate/document and merge them into a single PDF file before uploading.',
      'All uploaded documents must be clear, readable, and in the required format.',
      'The expected delivery date shown by the system is approximate and may change after verification and approval.',
      'Providing nominee information is optional. If provided, the nominee photograph and identification information may also be uploaded.',
      'Check all information carefully before submitting. Incorrect or incomplete information may delay the application process.',
    ],
  },
}

export default function DocumentInstructions({ type }) {
  const navigate = useNavigate()
  const config = instructionSets[type]
  const Icon = config.icon

  function goBack() {
    navigate('/student/apply')
  }

  return (
    <StudentPageShell
      eyebrow="Document Applications"
      title={config.title}
      description="Before you proceed, please read the instructions carefully."
    >
      <section className="rounded-[24px] border border-[#E2EAF5] bg-white overflow-hidden">
        <div className="px-6 sm:px-8 py-6 border-b border-[#E4EAF3] flex items-center gap-4">
          <span className="w-11 h-11 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0">
            <Icon size={22} />
          </span>
          <div>
            <h2 className="text-xl font-black text-ink">{config.title}</h2>
            <p className="mt-1 text-sm text-muted">Before you proceed, please read the instructions carefully.</p>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="rounded-[12px] border border-[#DCE5EF] bg-[#F8FAFC] p-6 sm:p-7">
            <div className="flex items-center gap-3 text-primary">
              <BookOpen size={22} />
              <h3 className="text-lg font-extrabold text-ink">Instructions</h3>
            </div>

            <h4 className="mt-6 text-2xl sm:text-3xl font-black text-ink tracking-[-0.03em]">
              {config.heading}
            </h4>
            <p className="mt-3 text-sm leading-7 text-muted">{config.intro}</p>

            <ol className="mt-5 list-decimal pl-6 space-y-3 text-sm sm:text-[15px] leading-7 text-ink">
              {config.items.map((item, index) => (
                <li key={index} className="pl-1">{item}</li>
              ))}
            </ol>
          </div>

          <div className="mt-8 flex justify-center gap-3">
            <button
              type="button"
              onClick={goBack}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#DDE6F3] bg-white text-[#536176] text-sm font-extrabold hover:border-primary/30 hover:text-primary transition-colors"
            >
              <ArrowLeft size={16} />
              Go Back
            </button>

            <button
              type="button"
              onClick={() => navigate(`/student/apply/${type}/form`)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-white text-sm font-extrabold hover:bg-primary-dark transition-colors"
            >
              <CheckCircle2 size={16} />
              Agree &amp; Proceed
            </button>
          </div>
        </div>
      </section>
    </StudentPageShell>
  )
}
