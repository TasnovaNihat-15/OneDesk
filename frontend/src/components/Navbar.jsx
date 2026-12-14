import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCurrentUser, logoutMockUser } from '../services/session.js'
import Logo from './Logo.jsx'

const navItems = [
  ['Home', '#home'],
  ['Features', '#features'],
  ['How it works', '#how-it-works'],
]

export default function Navbar() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const currentUser = getCurrentUser()

  function handleLogout() {
    logoutMockUser()
    setAccountOpen(false)
    navigate('/', { replace: true })

    setTimeout(() => {
      window.scrollTo(0, 0)
    }, 0)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-black/5 bg-white/95 backdrop-blur-xl">
      <div className="max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-10 h-[78px] flex items-center justify-between">
        <Logo />

        <nav className="hidden lg:flex items-center gap-8">
          {navItems.map(([label, href]) => (
            <a
              key={label}
              href={href}
              className="text-sm font-semibold text-[#536176] hover:text-primary transition-colors"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:block relative">
          {currentUser ? (
            <>
              <button
                type="button"
                onClick={() => setAccountOpen((value) => !value)}
                className="h-11 px-3.5 rounded-xl border border-[#DEE6F1] bg-white flex items-center gap-3 hover:bg-[#F8FAFD] transition-colors"
              >
                <span className="w-8 h-8 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                  <UserRound size={16} />
                </span>

                <span className="text-sm font-extrabold text-ink max-w-[190px] truncate">
                  {currentUser.name}
                </span>

                <ChevronDown
                  size={15}
                  className={`text-[#718096] transition-transform ${accountOpen ? 'rotate-180' : ''
                    }`}
                />
              </button>

              {accountOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close account menu"
                    onClick={() => setAccountOpen(false)}
                    className="fixed inset-0 z-40 cursor-default"
                  />

                  <div className="absolute right-0 top-[52px] z-50 w-[260px] rounded-2xl border border-[#DDE6F3] bg-white shadow-[0_18px_45px_rgba(33,72,130,0.16)] overflow-hidden">
                    <div className="px-4 py-4 border-b border-[#EDF1F6]">
                      <p className="text-sm font-black text-ink truncate">
                        {currentUser.name}
                      </p>
                      <p className="mt-1 text-[11px] text-muted">
                        Student ID: {currentUser.id}
                      </p>
                    </div>

                    <div className="p-2">
                      <Link
                        to="/student/dashboard"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold text-[#536176] hover:bg-primary-soft hover:text-primary transition-colors"
                      >
                        <LayoutDashboard size={17} />
                        Go to Dashboard
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold text-[#B14A4A] hover:bg-[#FFF4F4] transition-colors"
                      >
                        <LogOut size={17} />
                        Logout
                      </button>
                    </div>
                  </div>
                </>
              )}
            </>
          ) : (
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-xl text-sm font-bold bg-primary text-white shadow-[0_10px_28px_rgba(45,104,196,0.20)] hover:bg-primary-dark transition-colors"
            >
              Login
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="lg:hidden w-10 h-10 rounded-xl border border-black/10 bg-white flex items-center justify-center text-ink"
          aria-label="Toggle navigation"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-black/5 bg-white">
          <div className="px-5 py-5 flex flex-col gap-1">
            {navItems.map(([label, href]) => (
              <a
                key={label}
                href={href}
                onClick={() => setOpen(false)}
                className="px-3 py-3 rounded-lg text-sm font-semibold text-[#536176] hover:bg-primary-soft hover:text-primary"
              >
                {label}
              </a>
            ))}

            {currentUser ? (
              <div className="mt-3 border-t border-[#EDF1F6] pt-4">
                <div className="px-3 pb-3">
                  <p className="text-sm font-black text-ink">
                    {currentUser.name}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Student ID: {currentUser.id}
                  </p>
                </div>

                <Link
                  to="/student/dashboard"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold text-primary bg-primary-soft"
                >
                  <LayoutDashboard size={17} />
                  Go to Dashboard
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold text-[#B14A4A]"
                >
                  <LogOut size={17} />
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="mt-3 text-center px-4 py-3 rounded-xl bg-primary text-white text-sm font-bold"
              >
                Login to portal
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
