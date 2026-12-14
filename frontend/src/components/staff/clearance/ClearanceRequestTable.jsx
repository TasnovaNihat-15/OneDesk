import { Link } from 'react-router-dom'
import { clearanceDetailsPath } from '../../../services/clearanceApi.js'
import ClearanceStatusBadge from './ClearanceStatusBadge.jsx'

// `rows` come from toRow() in services/clearanceApi.js.
export default function ClearanceRequestTable({ rows, showDepartment = true }) {
  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D9E3F0] bg-white px-6 py-12 text-center">
        <p className="text-sm font-extrabold text-ink">No clearance applications found.</p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#DDE6F2] bg-white shadow-sm">
      <table className="w-full table-fixed border-collapse">
        <colgroup>
          <col className="w-[16%]" />
          <col className="w-[18%]" />
          <col className="w-[15%]" />
          <col className="w-[12%]" />
          {showDepartment && <col className="w-[12%]" />}
          <col className="w-[14%]" />
          <col className="w-[11%]" />
          <col className="w-[12%]" />
        </colgroup>
        <thead className="bg-[#F7F9FC]">
          <tr className="border-b border-[#DDE6F2] text-left">
            <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Request ID</th>
            <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Student</th>
            <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Reg ID</th>
            <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Session</th>
            {showDepartment && (
              <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Dept</th>
            )}
            <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Submitted At</th>
            <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Status</th>
            <th className="px-4 py-3 text-right text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EDF1F6]">
          {rows.map((row) => (
            <tr key={row.key} className="align-middle transition hover:bg-[#F9FBFC]">
              <td className="whitespace-nowrap px-4 py-3.5 text-xs font-black text-[#1E293B]">
                {row.clearanceNo}
              </td>
              <td className="px-4 py-3.5">
                <p className="truncate text-xs font-extrabold text-[#1E293B]">{row.studentName}</p>
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium text-muted">
                {row.studentId}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-xs font-bold text-ink">
                {row.session}
              </td>
              {showDepartment && (
                <td className="whitespace-nowrap px-4 py-3.5 text-xs font-bold text-ink">
                  {row.departmentCode}
                </td>
              )}
              <td className="whitespace-nowrap px-4 py-3.5 text-xs text-muted">
                {row.submittedAt}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">
                <ClearanceStatusBadge status={row.status} />
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-right">
                <Link
                  to={clearanceDetailsPath(row.clearanceId)}
                  className="inline-flex items-center rounded-lg border border-[#D0DCEB] bg-white px-3 py-1.5 text-xs font-extrabold text-[#2D68C4] shadow-sm transition hover:bg-[#F0F4FA] hover:text-[#245AA9]"
                >
                  Review
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}