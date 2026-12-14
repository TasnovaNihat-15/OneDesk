import { Bell } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { notices } from '../../data/mockData.js'

const READ_KEY = 'onedesk_demo_notifications_read'

export default function NotificationBell() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(() =>
    localStorage.getItem(READ_KEY) === 'true' ? 0 : notices.length,
  )

  function toggleNotifications() {
    const nextOpen = !open
    setOpen(nextOpen)

    if (nextOpen && unreadCount > 0) {
      localStorage.setItem(READ_KEY, 'true')
      setUnreadCount(0)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggleNotifications}
        className="relative w-11 h-11 rounded-xl border border-[#DEE6F1] bg-white text-primary flex items-center justify-center hover:bg-[#F8FAFD] transition-colors"
        aria-label="Open notifications"
      >
        <Bell size={18} />

        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-4 h-4 px-1 rounded-full bg-primary text-white text-[9px] font-black flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />

          <div className="absolute right-0 top-[52px] z-50 w-[330px] sm:w-[380px] rounded-2xl border border-[#DDE6F3] bg-white shadow-[0_20px_55px_rgba(33,72,130,0.18)] overflow-hidden">
            <div className="px-4 py-4 border-b border-[#EDF1F6] flex items-center justify-between">
              <div>
                <p className="text-sm font-black text-ink">
                  Notifications
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {notices.length} recent updates
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  navigate('/student/notices')
                }}
                className="text-xs font-extrabold text-primary"
              >
                View all
              </button>
            </div>

            <div className="max-h-[360px] overflow-y-auto">
              {notices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    navigate('/student/notices')
                  }}
                  className="w-full text-left px-4 py-4 border-b border-[#F0F3F7] last:border-0 hover:bg-[#F8FAFD] transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 w-2 h-2 rounded-full bg-primary/70 shrink-0" />

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-ink">
                        {notice.title}
                      </p>

                      <p className="mt-1.5 text-[11px] leading-5 text-muted line-clamp-2">
                        {notice.message}
                      </p>

                      <p className="mt-2 text-[10px] font-bold text-[#8A96A5]">
                        {notice.date}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
