import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import AdminSearchFilterBar from '../../../components/staff/AdminSearchFilterBar.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'
import { getClearanceOfficeByRole } from '../../../services/clearanceConfig.js'
import {
  clearanceDetailsPath,
  errorMessage,
  formatFindingRemark,
  getClearanceHistory,
  historyCategory,
} from '../../../services/clearanceApi.js'
import { useApiData } from '../../../hooks/useApiData.js'

function getFilterOptions(isHead) {
  if (isHead) {
    return [
      { value: 'all', label: 'All Actions' },
      { value: 'Approved', label: 'Approved' },
      { value: 'Rejected', label: 'Rejected' },
      { value: 'Sent Back', label: 'Sent Back' },
      { value: 'Edit Requested', label: 'Edit Requested' },
    ]
  }

  // Officers only record a finding: Not Due or Due.
  return [
    { value: 'all', label: 'All Actions' },
    { value: 'Approved', label: 'Not Due' },
    { value: 'Due', label: 'Due' },
  ]
}

export default function ClearanceActionHistory() {
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const { data, loading, error } = useApiData(getClearanceHistory, [])

  const staffUser = getCurrentStaffUser()
  const currentOffice = getClearanceOfficeByRole(staffUser?.role)
  const isHead = currentOffice?.level === 'head'
  const filterOptions = getFilterOptions(isHead)

  const history = useMemo(
    () =>
      (data || []).map((entry) => ({
        id: entry.id,
        timestamp: entry.createdAt,
        clearanceId: entry.clearanceId,
        clearanceNo: entry.clearanceNo,
        studentName: entry.student?.name || '—',
        studentId: entry.student?.loginId || '',
        category: historyCategory(entry),
        remarks: entry.type === 'FINDING_RECORDED' ? formatFindingRemark(entry.remark) : entry.remark || '',
      })),
    [data],
  )

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase()
    return history.filter((entry) => {
      const matchesCategory = categoryFilter === 'all' || entry.category === categoryFilter
      if (!matchesCategory) return false
      if (!value) return true
      return `${entry.clearanceNo} ${entry.studentName} ${entry.studentId} ${entry.category}`
        .toLowerCase()
        .includes(value)
    })
  }, [categoryFilter, history, query])

  return (
    <StaffLayout
      title="Action History"
      description="A record of every clearance decision you've made, across all requests."
    >
      <div className="mt-7 flex flex-col gap-3">
        <AdminSearchFilterBar
          query={query}
          onQueryChange={setQuery}
          searchPlaceholder="Search by request ID or student"
          filterValue={categoryFilter}
          onFilterChange={setCategoryFilter}
          filterOptions={filterOptions}
        />
        <p className="self-end text-xs font-bold text-muted">
          {loading ? 'Loading...' : `${filtered.length} action${filtered.length === 1 ? '' : 's'}`}
        </p>
      </div>

      {error && (
        <p className="mt-4 text-sm font-bold text-red-600">{errorMessage(error, 'Could not load your history.')}</p>
      )}

      <section className="mt-5">
        {!filtered.length ? (
          <div className="rounded-2xl border border-dashed border-[#D9E3F0] bg-white px-6 py-12 text-center">
            <p className="text-sm font-extrabold text-ink">No actions found.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#DDE6F2] bg-white shadow-sm">
            <table className="w-full table-fixed border-collapse">
              <colgroup>
                <col className="w-[14%]" />
                <col className="w-[16%]" />
                <col className="w-[16%]" />
                <col className="w-[14%]" />
                <col className="w-[28%]" />
                <col className="w-[12%]" />
              </colgroup>
              <thead className="bg-[#F7F9FC]">
                <tr className="border-b border-[#DDE6F2] text-left">
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Date</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Request ID</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Student</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Action</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">Remarks</th>
                  <th className="px-4 py-3 text-right text-[11px] font-black uppercase tracking-[0.05em] text-[#617086]">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F6]">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="align-middle transition hover:bg-[#F9FBFC]">
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium text-muted">
                      {entry.timestamp ? new Date(entry.timestamp).toLocaleString() : '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-black text-[#1E293B]">
                      {entry.clearanceNo}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="truncate text-xs font-extrabold text-[#1E293B]">{entry.studentName}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-bold text-ink">
                      {!isHead && entry.category === 'Approved' ? 'Not Due' : entry.category}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="truncate text-xs text-muted">{entry.remarks}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <Link
                        to={clearanceDetailsPath(entry.clearanceId)}
                        className="inline-flex items-center rounded-lg border border-[#D0DCEB] bg-white px-3 py-1.5 text-xs font-extrabold text-[#2D68C4] shadow-sm transition hover:bg-[#F0F4FA] hover:text-[#245AA9]"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </StaffLayout>
  )
}
