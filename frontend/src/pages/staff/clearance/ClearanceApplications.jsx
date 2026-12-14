import { useMemo, useState } from 'react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import ClearanceRequestTable from '../../../components/staff/clearance/ClearanceRequestTable.jsx'
import AdminSearchFilterBar from '../../../components/staff/AdminSearchFilterBar.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'
import { getClearanceOfficeByRole } from '../../../services/clearanceConfig.js'
import { errorMessage, getClearanceQueue, toRow } from '../../../services/clearanceApi.js'
import { useApiData } from '../../../hooks/useApiData.js'

// The inbox only shows work that is waiting for this person right now:
// officers see applications waiting for their Due / Not Due finding,
// heads see applications whose finding is waiting for their decision.
// Applications sent back to an officer live in Action Required instead.
export default function ClearanceApplications() {
  const [query, setQuery] = useState('')
  const { data, loading, error } = useApiData(getClearanceQueue, [])

  const staffUser = getCurrentStaffUser()
  const currentOffice = getClearanceOfficeByRole(staffUser?.role)
  const isOfficeHead = currentOffice?.level === 'head'
  const isDepartmentRole = currentOffice?.key === 'department'

  const hideDepartmentColumn =
    currentOffice?.key === 'do' ||
    currentOffice?.key === 'department' ||
    staffUser?.role?.toLowerCase().includes('do') ||
    staffUser?.role?.toLowerCase().includes('dept')

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase()
    return (data || [])
      .filter((item) => (isOfficeHead ? item.status === 'HEAD_PENDING' : item.status === 'PENDING'))
      .map(toRow)
      .filter((row) => {
        if (!value) return true
        return `${row.clearanceNo} ${row.studentName} ${row.studentId} ${row.departmentCode}`
          .toLowerCase()
          .includes(value)
      })
  }, [data, isOfficeHead, query])

  return (
    <StaffLayout
      title="Clearance Applications"
      description={
        isDepartmentRole
          ? isOfficeHead
            ? 'Review the findings recorded by the Departmental Clearance Officer and make the final departmental decision.'
            : 'Applications appear here after all the central offices have cleared them. Record Due or Not Due for each student.'
          : isOfficeHead
            ? 'Review the findings recorded by your Clearance Officer: approve, reject, send back or request an edit.'
            : ''
      }
    >
      <div className="mt-7 flex flex-col gap-3">
        <AdminSearchFilterBar
          query={query}
          onQueryChange={setQuery}
          searchPlaceholder="Search by request ID, student or department"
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
