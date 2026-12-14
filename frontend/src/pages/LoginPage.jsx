import {
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import Logo from '../components/Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getHomePath } from '../services/session.js'

export default function LoginPage() {
  const navigate = useNavigate()
  const { user, loading, login } = useAuth()

  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showReset, setShowReset] = useState(false)

  useEffect(() => {
    if (!loading && user) navigate(getHomePath(user), { replace: true })
  }, [loading, user, navigate])

  async function handleSubmit(event) {

    event.preventDefault()
    setError('')

    if (!loginId.trim()) { setError('Login ID is required.'); return }
    if (!password) { setError('Password is required.'); return }

    setSubmitting(true)
    try {
      const loggedIn = await login(loginId.trim(), password)
      navigate(getHomePath(loggedIn), { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach the server.')
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <div className="min-h-screen bg-[#F5F8FD] text-ink">

      {/* =========================================================
          TOP BAR
      ========================================================= */}
      <header className="h-[80px] bg-white border-b border-[#DDE6F3]">
        <div className="h-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-16 flex items-center justify-between">

          {/* OneDesk logo */}
          <Logo />

          {/* Back */}
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#5F7189] hover:text-[#2D68C4] transition-colors"
          >
            <ArrowLeft size={17} />
            <span>Back</span>
          </Link>
        </div>
      </header>



      <main className="min-h-[calc(100vh-80px)] grid lg:grid-cols-2">
        <section className="hidden lg:flex bg-[#1F477F] text-white">
          <div className="w-full max-w-[680px] mx-auto px-12 xl:px-20 flex items-center">

            <div className="w-full max-w-[560px]">

              {/* SUST LOGO */}
              <div className="w-[190px] h-[190px] rounded-xl bg-white flex items-center justify-center overflow-hidden">
                <img
                  src="/sust-logo.png"
                  alt="Shahjalal University of Science and Technology"
                  className="w-[165px] h-[165px] object-contain"
                />
              </div>

              {/* UNIVERSITY NAME */}
              <p className="mt-8 text-[20px] leading-7 font-semibold text-white">
                Shahjalal University of Science and
                <br />
                Technology, Sylhet, Bangladesh.
              </p>

              {/* SYSTEM NAME */}
              <h1 className="mt-9 text-[46px] xl:text-[52px] leading-[1.05] font-bold tracking-[-0.035em] text-white">
                SUST OneDesk
              </h1>

              {/* DESCRIPTION */}
              <p className="mt-6 max-w-[540px] text-[18px] leading-8 text-white/80">
                A centralized portal for university document requests,
                clearance applications, and request tracking.
              </p>

            </div>
          </div>
        </section>


        {/* =======================================================
            RIGHT SIDE
        ======================================================= */}
        <section className="flex items-center bg-[#F5F8FD]">

          <div className="w-full max-w-[560px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-16 py-12">

            {/* PAGE HEADING */}
            <div>

              <h2 className="mt-3 text-[34px] sm:text-[38px] leading-tight font-bold tracking-[-0.035em] text-[#142B49]">
                Sign in
              </h2>

              <p className="mt-3 text-[15px] leading-6 text-[#657890]">
                Sign in to submit document requests and track your applications.
              </p>
            </div>


            {/* =================================================
                LOGIN FORM
            ================================================= */}
            <form
              onSubmit={handleSubmit}
              className="mt-9 space-y-6"
              noValidate
            >

              {/* LOGIN ID */}
              <div>
                <label
                  htmlFor="loginId"
                  className="block text-sm font-bold text-[#142B49]"
                >
                  Login ID <span className="text-red-500">*</span>
                </label>

                <div className="relative mt-2">
                  <UserRound
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAF]"
                  />

                  <input
                    id="loginId"
                    type="text"
                    value={loginId}
                    onChange={(event) => {
                      setLoginId(event.target.value)
                      if (error) setError('')
                    }}
                    placeholder="Enter your Login ID"
                    autoComplete="username"
                    className={`w-full h-[60px] rounded-xl border bg-white pl-12 pr-4 text-[15px] text-[#142B49] outline-none transition ${error && !loginId.trim()
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-[#CDD9E8] focus:border-[#2D68C4] focus:ring-4 focus:ring-[#2D68C4]/10'
                      }`}
                  />
                </div>
              </div>


              {/* PASSWORD */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-bold text-[#142B49]"
                >
                  Password <span className="text-red-500">*</span>
                </label>

                <div className="relative mt-2">
                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A9AAF]"
                  />

                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      if (error) setError('')
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className={`w-full h-[60px] rounded-xl border bg-white pl-12 pr-14 text-[15px] text-[#142B49] outline-none transition ${error && !password
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-[#CDD9E8] focus:border-[#2D68C4] focus:ring-4 focus:ring-[#2D68C4]/10'
                      }`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8191A6] hover:text-[#2D68C4] transition-colors"
                    aria-label={
                      showPassword
                        ? 'Hide password'
                        : 'Show password'
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>


              {/* ERROR */}
              {error && (
                <p className="text-sm font-medium text-red-500 -mt-2">
                  {error}
                </p>
              )}


               {/* FORGOT PASSWORD */}
                    <div className="flex justify-end">
                    <button
                       type="button"
                  onClick={() => setShowReset((value) => !value)}
                  className="text-sm font-medium text-[#2D68C4] hover:underline"
                    >
                       Forgot password?
                    </button>
                  </div>


              {showReset && (
                <p className="rounded-xl border border-[#CDD9E8] bg-white px-4 py-3 text-sm text-[#142B49]">
                  To reset your password, contact the Exam Office.
                </p>
              )}

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-[60px] rounded-xl bg-[#2D68C4] text-white text-[16px] font-bold hover:bg-[#255CAF] active:bg-[#214F99] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? 'Signing in...' : 'Login'}
              </button>

            </form>

          </div>
        </section>

      </main>
    </div>
  )
}