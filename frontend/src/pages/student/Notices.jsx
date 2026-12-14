import {
  Bell,
  CalendarDays,
  Megaphone,
} from 'lucide-react'
import StudentPageShell from '../../components/student/StudentPageShell.jsx'
import { useNotices } from '../../hooks/useNotices.js'

export default function Notices() {
  const { notices, loading, error } = useNotices()

  return (
    <StudentPageShell

      title="Notices"

    >
      <div className="grid xl:grid-cols-[1fr_300px] gap-5">
        <section className="rounded-[24px] border border-[#E2EAF5] bg-white overflow-hidden">
          <div className="px-5 sm:px-6 py-5 border-b border-[#EDF1F6]">
            <p className="text-sm font-extrabold text-ink">
              All Notices
            </p>
            <p className="mt-1 text-xs text-muted">
              {loading ? 'Loading notices...' : error ? 'Could not load notices' : `${notices.length} notice${notices.length === 1 ? '' : 's'} shown`}
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {notices.map((notice) => (
              <article
                key={notice.id}
                className="rounded-[20px] border border-[#E3EAF4] p-5"
              >
                <div className="flex items-start gap-4">
                  <span className="w-11 h-11 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                    <Megaphone size={20} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-[0.08em] bg-[#EEF4FF] text-primary">
                          Notice
                        </span>

                        <h2 className="mt-3 text-base font-black text-ink">
                          {notice.title}
                        </h2>
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#7F8C9C]">
                        <CalendarDays size={14} />
                        {notice.date}
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-7 text-muted">
                      {notice.message}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-[24px] bg-primary text-white p-5">
            <Bell size={22} />

            <h2 className="mt-5 text-lg font-black">
              Stay updated
            </h2>

            <p className="mt-2 text-sm leading-6 text-white/70">
              Important academic document, request and collection notices will appear here.
            </p>
          </section>

          <section className="rounded-[24px] border border-[#E2EAF5] bg-white p-5">
            <p className="text-xs font-black uppercase tracking-[0.15em] text-primary">
              Notice Summary
            </p>

            <div className="mt-5 flex items-center justify-between">
              <span className="text-sm font-bold text-[#536176]">
                Total Notices
              </span>
              <span className="w-9 h-9 rounded-lg bg-primary-soft text-primary flex items-center justify-center text-xs font-black">
                {notices.length}
              </span>
            </div>
          </section>
        </aside>
      </div>
    </StudentPageShell>
  )
}
