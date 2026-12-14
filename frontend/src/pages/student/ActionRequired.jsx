import { FileWarning } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import StudentPageShell from '../../components/student/StudentPageShell.jsx'
import { clearanceToRequestRow, getMyClearances } from '../../services/clearanceApi.js'
import { applicationToRequestRow, getMyApplications } from '../../services/documentApplications.js'
import { useApiData } from '../../hooks/useApiData.js'

export default function ActionRequired() {
  const navigate = useNavigate()

  const { data: clearances, loading: clearancesLoading } = useApiData(getMyClearances, [])
  const { data: applications, loading: applicationsLoading } = useApiData(getMyApplications, [])
  const loading = clearancesLoading || applicationsLoading

  // Both kinds are returned to the student when their status is EDIT_REQUESTED.
  const clearanceRows = (clearances || [])
    .filter((application) => application.status === 'EDIT_REQUESTED')
    .map(clearanceToRequestRow)
  const documentRows = (applications || [])
    .filter((application) => application.status === 'EDIT_REQUESTED')
    .map(applicationToRequestRow)

  const requests = [...clearanceRows, ...documentRows]

  return (
    <StudentPageShell title="Action Required">
      <section className="rounded-[24px] border border-[#E2EAF5] bg-white overflow-hidden">
        <div className="p-6 border-b border-[#EDF1F6]">
          <h2 className="text-xl font-black text-ink">Returned Applications</h2>
          <p className="mt-1 text-sm text-muted">
            Review the officer's feedback and make the requested changes before resubmitting.
          </p>
        </div>

        {requests.length === 0 ? (
          <div className="py-16 text-center">
            <FileWarning className="mx-auto text-primary" />
            <p className="mt-4 font-extrabold text-ink">{loading ? 'Loading…' : 'No action required'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#F7F9FC] text-[#50627A] text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Request ID</th>
                  <th className="px-6 py-4">Application Type</th>
                  <th className="px-6 py-4">Apply Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Current Stage</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.key || request.id} className="border-t border-[#EDF1F6]">
                    <td className="px-6 py-5 font-bold text-primary">{request.id}</td>
                    <td className="px-6 py-5 font-black text-ink">{request.documentType}</td>
                    <td className="px-6 py-5 text-muted">{request.applyDate || '—'}</td>
                    <td className="px-6 py-5">
                      <span className="px-3 py-1.5 rounded-full bg-[#EEF2F7] text-[#52647B] text-sm font-bold">
                        Edit Requested
                      </span>
                    </td>
                    <td className="px-6 py-5 font-semibold text-ink">{request.currentStage || '—'}</td>
                    <td className="px-6 py-5">
                      <button
                        onClick={() => navigate(request.detailsPath || `/student/requests/${request.id}`)}
                        className="px-5 py-2 rounded-xl bg-primary text-white text-sm font-bold"
                      >
                        {request.documentType === 'Clearance' ? 'View & Resubmit' : 'Edit Application'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </StudentPageShell>
  )
}
