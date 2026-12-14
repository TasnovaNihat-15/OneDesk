import { useMemo, useState } from 'react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import ClearanceRequestTable from '../../../components/staff/clearance/ClearanceRequestTable.jsx'
import AdminSearchFilterBar from '../../../components/staff/AdminSearchFilterBar.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'
import { getClearanceOfficeByRole } from '../../../services/clearanceConfig.js'
import { errorMessage, getClearanceQueue, toRow } from '../../../services/clearanceApi.js'
import { useApiData } from '../../../hooks/useApiData.js'

// Applications the Office Head sent back to this officer for another check.
export default function ClearanceActionRequired() {
  const [query, setQuery] = useState('')
  const { data, loading, error } = useApiData(getClearanceQueue, [])

  const staffUser = getCurrentStaffUser()
  const currentOffice = getClearanceOfficeByRole(staffUser?.role)
  const hideDepartmentColumn =
    currentOffice?.key === 'do' ||
    currentOffice?.key === 'department' ||
    staffUser?.role?.toLowerCase().includes('do') ||
    staffUser?.role?.toLowerCase().includes('dept')

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase()
    return (data || [])
      .filter((item) => item.status === 'SENT_BACK')
      .map(toRow)
      .filter((row) => {
        if (!value) return true
        return `${row.clearanceNo} ${row.studentName} ${row.studentId} ${row.departmentCode}`
          .toLowerCase()
          .includes(value)
      })
  }, [data, query])

  return (
    <StaffLayout
      title="Action Required"
      description="Applications returned by the Office Head that need your review."
    >
      <div className="mt-7 flex flex-col gap-3">
        <AdminSearchFilterBar
          query={query}
          onQueryChange={setQuery}
          searchPlaceholder="Search by request ID, student or department"
          hideFilter
        />
        <p className="self-end text-xs font-bold text-muted">
          {loading ? 'Loading...' : `${filtered.length} application${filtered.length === 1 ? '' : 's'}`}
        </p>
      </div>

      {error && (
        <p className="mt-4 text-sm font-bold text-red-600">{errorMessage(error, 'Could not load the applications.')}</p>
      )}

      <section className="mt-5">
        <ClearanceRequestTable rows={filtered} showDepartment={!hideDepartmentColumn} />
      </section>
    </StaffLayout>
  )
}
