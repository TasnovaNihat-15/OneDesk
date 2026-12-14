export default function StatusBadge({ status }) {
  const styles = {
    // Student statuses
    'In Progress': 'bg-[#EEF4FF] text-[#2D68C4]',
    'Action Required': 'bg-[#FFF4E5] text-[#A46516]',
    'Due Exists': 'bg-[#FFF0F0] text-[#B24747]',
    'Ready for Collection': 'bg-[#EAF8F0] text-[#258357]',
    Cleared: 'bg-[#EAF8F0] text-[#258357]',
    Collected: 'bg-[#F0F2F5] text-[#637083]',
    Returned: 'bg-[#FFF4E5] text-[#A46516]',
    Rejected: 'bg-[#FFF0F0] text-[#B24747]',
    // Staff statuses
    Pending: 'bg-[#F3E8FF] text-[#A855F7]',
    Verified: 'bg-[#ECFDF5] text-[#10B981]',
    'Ready for Processing': 'bg-[#EFF6FF] text-[#0284C7]',
    Completed: 'bg-[#ECFDF5] text-[#10B981]',
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
        styles[status] || 'bg-[#F0F2F5] text-[#637083]'
      }`}
    >
      {status}
    </span>
  )
}
