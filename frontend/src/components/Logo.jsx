import { GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Logo({ light = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-3 group">
      <span
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:-translate-y-0.5 ${
          light ? 'bg-white/15 text-white' : 'bg-primary text-white'
        }`}
      >
        <GraduationCap size={22} strokeWidth={2.1} />
      </span>

      <span
        className={`text-lg font-extrabold tracking-[-0.02em] ${
          light ? 'text-white' : 'text-ink'
        }`}
      >
        SUST OneDesk
      </span>
    </Link>
  )
}
