import {
  Bell,
  FileText,
  UserRound,
  LifeBuoy,
  House,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Logo from '../../components/Logo.jsx'
import StudentSidebar from '../../components/student/StudentSidebar.jsx'
import { getCurrentUser, logoutMockUser } from '../../services/session.js'

function getGreeting() {
  const hour = new Date().getHours()

  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function AcademicInformation({ user }) {
  const items = [
    ['Name', user?.name],
    ['Registration No', user?.id],
    ['Department', user?.department],
    ['School', 'Institute of Information and Communication Technology'],
    ['Degree', 'Bachelor of Science (Engineering)'],
    ['Session', user?.session],
    ['Semester', user?.semester],
  ]

  return (
    <section className="rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-6 lg:p-7">
      <h2 className="text-lg font-black text-ink">Academic Information</h2>

      <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
        {items.map(([label, value]) => (
          <div key={label}>
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 text-sm sm:text-[15px] font-medium text-ink leading-5">
              {value || '—'}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}

function PersonalInformation({ user }) {
  return (
    <section className="rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-6 lg:p-7">
      <h2 className="text-lg font-black text-ink">Personal Information</h2>

      <div className="mt-6 grid sm:grid-cols-2 gap-6">
        <div>
          <p className="text-sm text-muted">Mobile</p>
          <p className="mt-1 text-sm sm:text-[15px] font-medium text-ink">
            {user?.phone || '—'}
          </p>
        </div>

        <div>
          <p className="text-sm text-muted">Email</p>
          <p className="mt-1 text-sm sm:text-[15px] font-medium text-ink break-all">
            {user?.email || '—'}
          </p>
        </div>
      </div>
    </section>
  )
}

function QuickNavigation({ navigate, onSupport }) {
  const items = [
    {
      label: 'Dashboard',
      icon: House,
      action: () => navigate('/student/dashboard'),
    },
    {
      label: 'Notices',
      icon: Bell,
      action: () => navigate('/student/notices'),
    },
    {
      label: 'Document Applications',
      icon: FileText,
      action: () => navigate('/student/apply'),
    },
    {
      label: 'My Profile',
      icon: UserRound,
      action: () => navigate('/student/profile'),
    },
    {
      label: 'Support',
      icon: LifeBuoy,
      action: onSupport,
    },
  ]

  return (
    <section className="rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-6 lg:p-7">
      <h2 className="text-lg font-black text-ink">Quick Navigation</h2>

      <div className="mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {items.map(({ label, icon: Icon, action }) => (
          <button
            key={label}
            type="button"
            onClick={action}
            className="min-h-[125px] rounded-2xl border border-[#EDF1F6] bg-white px-4 py-5 flex flex-col items-center justify-center text-center hover:border-primary/30 hover:bg-primary-soft/40 transition-colors"
          >
            <span className="w-11 h-11 rounded-full bg-primary-soft text-primary flex items-center justify-center">
              <Icon size={20} />
            </span>
            <span className="mt-4 text-sm font-extrabold text-ink leading-5">
              {label}
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

export default function StudentDashboard() {
  const navigate = useNavigate()
  const user = getCurrentUser()
  const [showSupportModal, setShowSupportModal] = useState(false)

  function handleLogout() {
    logoutMockUser()
    navigate('/', { replace: true })

    setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }, 0)
  }

  return (
    <div className="min-h-screen bg-[#F5F8FD] lg:flex">
      <StudentSidebar onLogout={handleLogout} />

      <div className="flex-1 min-w-0">
        <header className="lg:hidden h-[72px] bg-white border-b border-[#E4EAF3] px-5 flex items-center justify-between">
          <Logo />

          <button
            type="button"
            onClick={handleLogout}
            className="text-xs font-extrabold text-primary"
          >
            Logout
          </button>
        </header>

        <main className="max-w-[1220px] mx-auto px-5 sm:px-7 lg:px-8 py-7 sm:py-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
            <div>
              <p className="text-sm text-muted">{getGreeting()},</p>

              <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-[-0.035em] text-ink">
                {user?.name}
              </h1>

              <p className="mt-2 text-sm text-muted">
                Here is what is happening with your document requests today.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/student/profile')}
                className="h-11 px-3.5 rounded-xl border border-[#DEE6F1] bg-white flex items-center gap-3"
              >
                <span className="w-7 h-7 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                  <UserRound size={15} />
                </span>

                <div className="hidden sm:block text-left">
                  <p className="text-[11px] font-extrabold text-ink">
                    {user?.id}
                  </p>
                  <p className="text-[10px] text-muted">Student</p>
                </div>
              </button>
            </div>
          </div>

          {/* MySUST-style student information section. */}
          <div className="mt-7 space-y-5">
            <AcademicInformation user={user} />
            <PersonalInformation user={user} />
            <QuickNavigation navigate={navigate} onSupport={() => setShowSupportModal(true)} />
          </div>

        </main>
        {showSupportModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1B33]/45 px-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setShowSupportModal(false)
            }}
          >
            <div className="w-full max-w-md rounded-2xl border border-[#DDE6F3] bg-white shadow-2xl">
              <div className="flex items-start justify-between gap-4 border-b border-[#EDF1F6] px-6 py-5">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.15em] text-primary">Support</p>
                  <h2 className="mt-1 text-xl font-black text-ink">Need help with OneDesk?</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSupportModal(false)}
                  className="h-9 w-9 rounded-xl border border-[#DDE6F3] text-lg font-bold text-[#66758A] hover:bg-[#F5F8FD]"
                  aria-label="Close support modal"
                >
                  ×
                </button>
              </div>

              <div className="px-6 py-6">
                <p className="text-sm leading-6 text-[#536176]">
                  Kindly send an email to{' '}
                  <a
                    href="mailto:onedesk@sust.edu"
                    className="font-extrabold text-primary hover:underline"
                  >
                    onedesk@sust.edu
                  </a>{' '}
                  describing your issue.
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#EDF1F6] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setShowSupportModal(false)}
                  className="h-10 rounded-xl border border-[#DDE6F3] px-4 text-sm font-bold text-[#56657A] hover:bg-[#F5F8FD]"
                >
                  Close
                </button>
                <a
                  href="mailto:onedesk@sust.edu?subject=OneDesk Support"
                  className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-extrabold text-white hover:opacity-90"
                >
                  Email Support
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
