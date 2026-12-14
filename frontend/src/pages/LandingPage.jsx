import {
  ArrowRight,
  Bell,
  ClipboardCheck,
  FileText,
  History,
  LayoutDashboard,
  Route,
  ShieldCheck,
  University,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { getCurrentUser } from '../services/session.js'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import FeatureCard from '../components/FeatureCard.jsx'
import WorkflowStep from '../components/WorkflowStep.jsx'

const features = [
  {
    icon: LayoutDashboard,
    title: 'One student dashboard',
    description:
      'See notices, active requests, recent activity, and quick actions from one place.',
  },
  {
    icon: Route,
    title: 'Visible workflow',
    description:
      'Follow each request through the administrative stages required for that document.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-based processing',
    description:
      'University offices handle only the requests and actions assigned to their responsibilities.',
  },
  {
    icon: History,
    title: 'Request history',
    description:
      'Keep an understandable timeline of major processing actions and status changes.',
  },
]

const steps = [
  {
    title: 'Submit a request',
    description:
      'Choose the academic document and provide the required information.',
  },
  {
    title: 'Office processing begins',
    description:
      'The request follows the administrative stages required for that document.',
  },
  {
    title: 'Track the progress',
    description:
      'See the current stage and respond if any correction is requested.',
  },
  {
    title: 'Ready for collection',
    description:
      'The student is informed when the document can be collected from the office.',
  },
]

const recentRequests = [
  ['Certificate', 'Ready for collection'],
  ['Transcript', 'Department review'],
  ['Grade Sheet', 'Submitted'],
]

function getGreeting() {
  const hour = new Date().getHours()

  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function LandingPage() {
  const greeting = getGreeting()
  const currentUser = getCurrentUser()
  const portalPath = currentUser ? '/student/dashboard' : '/login'

  return (
    <div className="min-h-screen bg-white text-ink">
      <Navbar />

      <main>
        <section id="home" className="relative overflow-hidden bg-[#F4F7FC]">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute right-[-110px] top-[-40px] w-[560px] h-[560px] rounded-full bg-[#DDE8F9]" />
            <div className="absolute right-[40px] top-[95px] w-[360px] h-[360px] rounded-full bg-[#C8DAF5]" />
            <div className="absolute left-[28%] top-[8%] w-[280px] h-[280px] rounded-full bg-white/70 blur-3xl" />
          </div>

          <div className="relative max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-10 pt-16 sm:pt-20 lg:pt-24 pb-20 lg:pb-28 grid lg:grid-cols-[0.88fr_1.12fr] gap-12 lg:gap-10 items-center">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.19em] text-primary">
                <University size={15} />
                OneDesk for SUST
              </span>

              <h1 className="mt-6 text-[54px] sm:text-6xl lg:text-[78px] leading-[0.96] font-black tracking-[-0.06em] text-ink">
                Request.<br />
                Track.<br />
                <span className="text-primary">Collect.</span>
              </h1>

              <p className="mt-7 max-w-[560px] text-base sm:text-lg leading-8 text-muted">
                A single academic services portal that shows students exactly
                where their document request is in the university process.
              </p>

              <div className="mt-9 flex flex-col sm:flex-row gap-3">
                <Link to={portalPath} className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-white text-sm font-extrabold shadow-[0_16px_35px_rgba(45,104,196,0.24)] hover:bg-primary-dark transition-colors">
                  {currentUser ? 'Open Dashboard' : 'Enter portal'} <ArrowRight size={17} />
                </Link>
                <a href="#features" className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-white border border-[#DCE6F4] text-sm font-extrabold text-ink hover:text-primary hover:border-primary/25 transition-colors">
                  Explore features
                </a>
              </div>
            </div>

            <div className="relative min-h-[520px]">
              <div className="absolute right-0 top-1 w-[94%] sm:w-[88%] rounded-[30px] bg-primary text-white p-6 sm:p-8 shadow-[0_32px_90px_rgba(45,104,196,0.30)]">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-white/65 text-xs font-bold uppercase tracking-[0.16em]">Student overview</p>
                    <h2 className="mt-2 text-2xl sm:text-3xl font-black">{greeting}, Student</h2>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/12 flex items-center justify-center">
                    <Bell size={20} />
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-[0.72fr_1.48fr] gap-3">
                  <div className="rounded-2xl bg-white/15 p-5">
                    <p className="text-xs text-white/70">Active Requests</p>
                    <p className="mt-1 text-3xl font-black">2</p>
                  </div>

                  <div className="rounded-2xl bg-white text-ink p-5">
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-11 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                        <Route size={20} />
                      </span>
                      <div>
                        <p className="text-xs text-muted">Current stage</p>
                        <p className="text-sm sm:text-base font-extrabold">Department Review</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl bg-white p-5 text-ink">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-muted">Transcript request</p>
                      <p className="mt-1 text-base font-black">OD-2026-0148</p>
                    </div>
                    <span className="px-3 py-1.5 rounded-full bg-primary-soft text-primary text-xs font-extrabold">In progress</span>
                  </div>

                  <div className="mt-6 h-2 rounded-full bg-[#E8EEF7] overflow-hidden">
                    <div className="h-full w-[68%] rounded-full bg-primary" />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
                    <span>Submitted</span>
                    <span>Processing</span>
                    <span>Collection</span>
                  </div>
                </div>
              </div>

              <div className="absolute left-0 sm:left-2 bottom-0 w-[74%] sm:w-[66%] rounded-[24px] border border-[#E2EAF5] bg-white p-4 sm:p-5 shadow-[0_22px_60px_rgba(33,72,130,0.16)]">
                <p className="text-xs font-black text-ink mb-4">Recent requests</p>
                <div className="space-y-3.5">
                  {recentRequests.map(([document, status]) => (
                    <div key={document} className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                        <FileText size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-extrabold text-ink">{document}</p>
                        <p className="text-[10px] sm:text-[11px] text-muted">{status}</p>
                      </div>
                      <ClipboardCheck size={16} className="ml-auto text-primary" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="py-20 sm:py-24 bg-white">
          <div className="max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid lg:grid-cols-[0.78fr_1.22fr] gap-12 items-start">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-primary">Built around clarity</p>
                <h2 className="mt-3 text-3xl sm:text-4xl font-black tracking-[-0.04em]">
                  No more wondering where a request is.
                </h2>
                <p className="mt-5 text-base leading-7 text-muted max-w-[430px]">
                  OneDesk keeps the student-facing experience simple even when several university offices are involved behind the scenes.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {features.map((feature) => <FeatureCard key={feature.title} {...feature} />)}
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-20 sm:py-24 bg-[#F4F7FC] border-y border-[#E3EAF4]">
          <div className="max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-10 grid lg:grid-cols-[0.9fr_1.1fr] gap-14 lg:gap-20">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-primary">Simple process</p>
              <h2 className="mt-3 text-3xl sm:text-4xl lg:text-[44px] leading-tight font-black tracking-[-0.04em] max-w-[520px]">
                One clear journey from request to collection.
              </h2>
              <p className="mt-6 text-base leading-8 text-muted max-w-[500px]">
                The student sees a simple progression even when several university offices are involved behind the scenes.
              </p>
            </div>

            <div>
              {steps.map((step, index) => (
                <WorkflowStep
                  key={step.title}
                  number={index + 1}
                  title={step.title}
                  description={step.description}
                  last={index === steps.length - 1}
                />
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
