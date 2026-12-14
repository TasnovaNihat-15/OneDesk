import { Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import SuperAdminStatusBadge from './SuperAdminStatusBadge.jsx'
import { label, formatDate } from '../../../utils/applicationLabels.js'

export const typeName = (type) => (type === 'CLEARANCE' ? 'Clearance' : label(type))

// Where the application is: a document stage, or the clearance phase.
export function stageText(r) {
  if (r.kind === 'clearance') {
    if (r.status === 'CLEARED') return 'Clearance completed'
    if (r.status === 'REJECTED') return 'Rejected'
    return r.clearanceProgress?.departmentReview ? 'Department review' : `Offices ${r.clearanceProgress?.cleared ?? 0}/6`
  }
  if (['REJECTED', 'COLLECTED'].includes(r.status)) return '—'
  return label(r.currentStage)
}

// Actions (approve, reject, ...) live on the details page, not in the list.
export default function SuperAdminRequestTable({ requests, loading }) {
  if (loading && !requests.length) {
    return <div className="rounded-2xl border border-[#E0E8F3] bg-white px-6 py-12 text-center text-sm text-muted">Loading applications...</div>
  }
  if (!requests.length) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D9E3F0] bg-white px-6 py-12 text-center">
        <p className="text-sm font-extrabold text-ink">No applications found.</p>
        <p className="mt-1 text-xs text-muted">Applications matching this view will appear here.</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#E0E8F3] bg-white">
      <table className="w-full min-w-[900px] border-collapse text-left">
        <thead className="bg-[#F7F9FC]">
          <tr className="border-b border-[#E3EAF3] text-[10px] font-black uppercase tracking-[0.06em] text-muted">
            <th className="px-3 py-3">Application</th>
            <th className="px-3 py-3">Student</th>
            <th className="px-3 py-3">Dept.</th>
            <th className="px-3 py-3">Current stage</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-3 py-3">Submitted</th>
            <th className="px-3 py-3" />
          </tr>
        </thead>
        <tbody>
          {requests.map((r) => (
            <tr key={`${r.kind}-${r.id}`} className="border-b border-[#EDF1F6] align-middle last:border-b-0">
              <td className="px-3 py-3">
                <p className="whitespace-nowrap text-[11px] font-black text-primary">{r.number}</p>
                <p className="mt-0.5 whitespace-nowrap text-[10px] font-bold text-muted">{typeName(r.documentType)}{r.certificateType ? ` · ${label(r.certificateType)}` : ''}</p>
              </td>
              <td className="px-3 py-3">
                <p className="whitespace-nowrap text-[11px] font-extrabold text-ink">{r.studentName}</p>
                <p className="mt-0.5 whitespace-nowrap text-[10px] text-muted">{r.registrationNo}</p>
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-[11px] font-bold text-ink">{r.departmentCode}</td>
              <td className="whitespace-nowrap px-3 py-3 text-[11px] font-extrabold text-ink">{stageText(r)}</td>
              <td className="px-3 py-3"><SuperAdminStatusBadge status={label(r.status)} /></td>
              <td className="whitespace-nowrap px-3 py-3 text-[10px] font-bold text-muted">{formatDate(r.submittedAt)}</td>
              <td className="px-3 py-3 text-right">
                <Link
                  to={`/staff/super-admin/requests/${r.kind}/${r.id}`}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#BFD1EF] bg-white px-3 text-xs font-extrabold text-primary hover:bg-[#F3F7FE]"
                >
                  <Eye size={14} /> View Details
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
