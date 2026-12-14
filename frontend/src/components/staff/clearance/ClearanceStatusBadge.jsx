function label(status) {
  const value = String(status || '').toLowerCase()
  if (value === 'no-due') return 'No Due'
  if (value === 'due') return 'Due Recorded'
  if (value === 'edit-requested') return 'Edit Requested'
  if (value === 'head-pending') return 'Head Review'
  if (value === 'head-rejected') return 'Sent Back'
  if (value === 'rejected') return 'Rejected'
  if (value === 'approved') return 'Approved'
  if (value === 'locked') return 'Waiting'
  if (value === 'pending') return 'Pending'
  return status || 'Pending'
}

export default function ClearanceStatusBadge({ status }) {
  return <span className="text-sm font-extrabold text-[#111827]">{label(status)}</span>
}
