export default function SuperAdminStatusBadge({ status = 'Pending' }) {
  const value = String(status || 'Pending')
  const normalized = value.toLowerCase()
  let classes = 'border-[#C8D8EE] bg-[#F2F7FE] text-[#2D68C4]'

  if (normalized.includes('reject')) classes = 'border-[#F1C4C4] bg-[#FFF0F0] text-[#B13A3A]'
  else if (normalized.includes('clear') || normalized.includes('collect') || normalized.includes('complete')) {
    classes = 'border-[#BFE5CD] bg-[#ECF8F0] text-[#287947]'
  } else if (normalized.includes('action') || normalized.includes('edit') || normalized.includes('due')) {
    classes = 'border-[#F1D5A7] bg-[#FFF7E9] text-[#A26613]'
  }

  return <span className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-xs font-extrabold ${classes}`}>{value}</span>
}
