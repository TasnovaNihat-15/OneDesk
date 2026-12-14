import { Mail } from 'lucide-react'
import Logo from './Logo.jsx'

export default function Footer() {
  return (
    <footer className="bg-[#1F477F] text-white">
      <div className="max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-10 py-12 grid md:grid-cols-[1.15fr_0.85fr] gap-10 items-start">
        <div>
          <Logo light />

          <p className="mt-5 text-sm leading-7 text-white/70 max-w-[500px]">
            A centralized academic document requisition and workflow tracking
            portal for students and university offices.
          </p>
        </div>

        <div className="md:justify-self-end md:text-right">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/45">
            Created by
          </p>

          <p className="mt-2 text-base font-extrabold text-white">
            Nishat Anjum Tonami
          </p>

          <a
            href="mailto:nishat.tonami121@gmail.com"
            className="mt-3 inline-flex md:justify-end items-center gap-2 text-sm text-white/70 hover:text-white transition-colors"
          >
            <Mail size={15} />
            nishat.tonami121@gmail.com
          </a>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-10 py-4 text-center text-[11px] text-white/45">
          © 2026 SUST OneDesk.
        </div>
      </div>
    </footer>
  )
}
