import { UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Logo from '../Logo.jsx'
import StudentSidebar from './StudentSidebar.jsx'
import { getCurrentUser, logoutMockUser } from '../../services/session.js'

export default function StudentPageShell({
  title,
  eyebrow,
  description,
  children,
}) {
  const navigate = useNavigate()
  const user = getCurrentUser()

  function handleLogout() {
    logoutMockUser()
    navigate('/', { replace: true })

    setTimeout(() => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'auto',
      })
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
              {eyebrow && (
                <p className="text-xs font-black uppercase tracking-[0.16em] text-primary">
                  {eyebrow}
                </p>
              )}

              <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-[-0.035em] text-ink">
                {title}
              </h1>

              {description && (
                <p className="mt-2 text-sm leading-6 text-muted max-w-[720px]">
                  {description}
                </p>
              )}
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
                  <p className="text-[10px] text-muted">
                    Student
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="mt-7">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
