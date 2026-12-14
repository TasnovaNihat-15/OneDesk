import { AlertCircle, ArrowLeft, Clock3 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import StudentPageShell from '../../../components/student/StudentPageShell.jsx'
import { useClearanceStatus } from '../../../hooks/useClearanceStatus.js'
import ClearanceApplication from './ClearanceApplication.jsx'

export default function ClearanceRequired() {
  const navigate = useNavigate()
  const clearance = useClearanceStatus()

  if (clearance.loading) {
    return (
      <StudentPageShell
        eyebrow="Document Applications"
        title="Certificate"
        description="Checking your clearance..."
      >
        <p className="text-sm font-bold text-muted">Loading...</p>
      </StudentPageShell>
    )
  }

  if (clearance.eligible) {
    return <NavigateToCertificateForm />
  }

  const pending = clearance.state === 'pending'

  if (!pending) {
    return <ClearanceApplication />
  }

  return (
    <StudentPageShell
      eyebrow="Document Applications"
      title="Certificate"
      description="Certificate applications become available after the required clearance is completed."
    >
      <section className="rounded-[16px] border border-[#E2EAF5] bg-white p-5 sm:p-6">
        <div className={`rounded-xl border px-5 py-4 ${pending ? 'border-[#F2C56B] bg-[#FFF9E8] text-[#8A5A00]' : 'border-[#FF7184] bg-[#FFF0F2] text-[#E32643]'}`}>
          <div className="flex items-start gap-3">
            {pending ? <Clock3 size={22} className="mt-0.5 shrink-0" /> : <AlertCircle size={22} className="mt-0.5 shrink-0" />}
            <div>
              <h2 className="font-extrabold">{pending ? 'Clearance In Progress' : 'Clearance Required'}</h2>
              <p className="mt-1 text-sm leading-6">
                {pending
                  ? `Your clearance request is currently being processed (${clearance.label}). The Certificate application will unlock automatically after the clearance is approved.`
                  : 'You must complete the university clearance process before you can open and submit a Certificate application.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {pending && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(clearance.active?.status === 'EDIT_REQUESTED' ? '/student/action-required' : '/student/requests')
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-extrabold hover:bg-primary-dark transition-colors"
                  >
                    {clearance.active?.status === 'EDIT_REQUESTED' ? 'Go to Action Required' : 'View My Requests'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/student/apply')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-primary/25 bg-white text-primary text-sm font-extrabold hover:bg-primary-soft transition-colors"
                >
                  <ArrowLeft size={15} />
                  Go Back
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </StudentPageShell>
  )
}

function NavigateToCertificateForm() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/student/apply/certificate/form')
  }, [navigate])
  return null
}
