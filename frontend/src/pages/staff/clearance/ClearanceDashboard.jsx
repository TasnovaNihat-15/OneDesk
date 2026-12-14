import { useMemo } from 'react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import ClearanceRequestTable from '../../../components/staff/clearance/ClearanceRequestTable.jsx'
import { getCurrentStaffUser } from '../../../services/session.js'
import { getClearanceOfficeByRole } from '../../../services/clearanceConfig.js'
import { errorMessage, getClearanceQueue, toRow } from '../../../services/clearanceApi.js'
import { useApiData } from '../../../hooks/useApiData.js'

export default function ClearanceDashboard() {
  const { data, error } = useApiData(getClearanceQueue, [])
  const staffUser = getCurrentStaffUser()
  const office = getClearanceOfficeByRole(staffUser?.role)
  const isOfficeHead = office?.level === 'head'

  const latest = useMemo(
    () =>
      (data || [])
        .filter((item) => (isOfficeHead ? item.status === 'HEAD_PENDING' : item.status === 'PENDING'))
        .slice(0, 5)
        .map(toRow),
    [data, isOfficeHead],
  )

  const isDepartmentRole = office?.key === 'department'
  const hideDepartmentColumn =
    office?.key === 'do' ||
    office?.key === 'department' ||
    staffUser?.role?.toLowerCase().includes('do') ||
    staffUser?.role?.toLowerCase().includes('dept')

  const officeName = isDepartmentRole
    ? isOfficeHead ? 'Department Head' : 'Departmental Clearance Officer'
    : isOfficeHead
      ? `${office?.name || 'Clearance Office'} Head`
      : office?.name || 'Clearance Office'

  return (
    <StaffLayout
      eyebrow=""
      title={`${officeName} Dashboard`}
      description={
        isDepartmentRole
          ? isOfficeHead
            ? 'Review the findings recorded by the Departmental Clearance Officer and make the final departmental decision.'
            : 'Review departmental clearance applications after all central offices have cleared them.'
          : ''
      }
    >
      <section className="mt-6">
        <div className="mb-3 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#2D68C4]">
              Latest Applications
            </p>
            <h2 className="mt-1 text-lg font-black text-ink">Recent pending clearance submissions</h2>
          </div>
          <p className="text-xs font-bold text-muted">Showing latest {latest.length}</p>
        </div>

        {error && (
          <p className="mb-3 text-sm font-bold text-red-600">{errorMessage(error, 'Could not load the applications.')}</p>
        )}

        <ClearanceRequestTable rows={latest} showDepartment={!hideDepartmentColumn} />
      </section>
    </StaffLayout>
  )
}
