import { Bell, CalendarDays, Megaphone } from 'lucide-react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import { useNotices } from '../../../hooks/useNotices.js'

export default function ClearanceNotices() {
  const { notices, loading, error } = useNotices()

  return (
    <StaffLayout
      title="Notices"
      description=""
    >
      <div className="mt-7 grid gap-5 xl:grid-cols-[1fr_280px]">
        <section className="overflow-hidden rounded-2xl border border-[#DDE6F2] bg-white">
          <div className="border-b border-[#EDF1F6] px-5 py-5 sm:px-6">
            <p className="text-sm font-extrabold text-ink">All Notices</p>
            <p className="mt-1 text-xs text-muted">
              {loading ? 'Loading notices...' : error ? 'Could not load notices' : `${notices.length} notice${notices.length === 1 ? '' : 's'} shown`}
            </p>
          </div>

          <div className="space-y-4 p-5 sm:p-6">
            {notices.map((notice) => (
              <article key={notice.id} className="rounded-2xl border border-[#E3EAF4] p-5">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FD] text-[#2D68C4]">
                    <Megaphone size={20} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex rounded-full bg-[#EEF4FF] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#2D68C4]">
                          Notice
                        </span>
                        <h2 className="mt-3 text-base font-black text-ink">{notice.title}</h2>
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#7F8C9C]">
                        <CalendarDays size={14} />
                        {notice.date}
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-7 text-muted">{notice.message}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl bg-[#2D68C4] p-5 text-white">
            <Bell size={22} />
            <h2 className="mt-5 text-lg font-black">Stay updated</h2>
            <p className="mt-2 text-sm leading-6 text-white/75">
              Clearance-related university announcements and administrative updates will appear here.
            </p>
          </section>

          <section className="rounded-2xl border border-[#DDE6F2] bg-white p-5">
            <p className="text-xs font-black uppercase tracking-[0.15em] text-[#2D68C4]">Notice Summary</p>
            <div className="mt-5 flex items-center justify-between">
              <span className="text-sm font-bold text-[#536176]">Total Notices</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF2FD] text-xs font-black text-[#2D68C4]">
                {notices.length}
              </span>
            </div>
          </section>
        </aside>
      </div>
    </StaffLayout>
  )
}
