import StaffLayout from '../../../layouts/StaffLayout.jsx'
import SuperAdminRequestTable from '../../../components/staff/superAdmin/SuperAdminRequestTable.jsx'
import { useApiData } from '../../../hooks/useApiData.js'
import { adminApi, apiMessage } from '../../../services/api/admin.js'

export default function SuperAdminDashboard() {
  const latest = useApiData(() => adminApi.listRequests({ limit: 10 }), [])

  return (
    <StaffLayout
      title="Super Admin Dashboard"
      description="Monitor applications across all document types and processing stages."
    >
      <section className="mt-7">
        <div className="mb-4">
          <h2 className="text-lg font-black text-ink">Latest Applications</h2>
        </div>
        {latest.error
          ? <p className="text-sm font-bold text-[#B42318]">{apiMessage(latest.error, 'Could not load applications')}</p>
          : <SuperAdminRequestTable requests={latest.data?.requests ?? []} loading={latest.loading} />}
      </section>
    </StaffLayout>
  )
}
