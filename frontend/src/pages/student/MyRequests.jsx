import { FileText } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import StudentPageShell from '../../components/student/StudentPageShell.jsx'
import StatusBadge from '../../components/student/StatusBadge.jsx'
import { clearanceToRequestRow, getMyClearances } from '../../services/clearanceApi.js'
import { applicationToRequestRow, getMyApplications } from '../../services/documentApplications.js'
import { useApiData } from '../../hooks/useApiData.js'

function displayExpectedDelivery(request) {
  if (request.documentType === 'Clearance') return '—'
  if (request.status === 'Collected') return 'Completed'
  return request.expectedDeliveryDate || '—'
}

export default function MyRequests() {
  const navigate = useNavigate()
  const [applicationType, setApplicationType] = useState('All')

  const { data: clearances, loading: clearancesLoading, error: clearanceError } = useApiData(getMyClearances, [])
  const { data: applications, loading: applicationsLoading, error: applicationError } = useApiData(getMyApplications, [])
  const loading = clearancesLoading || applicationsLoading

  const allRequests = useMemo(
    () => [
      ...(clearances || []).map(clearanceToRequestRow),
      ...(applications || []).map(applicationToRequestRow),
    ],
    [clearances, applications],
  )

  const filteredRequests = useMemo(
    () => allRequests.filter((request) => applicationType === 'All' || request.documentType === applicationType),
    [applicationType, allRequests],
  )

  return (
    <StudentPageShell title="My Requests">
      <section className="rounded-[24px] border border-[#E2EAF5] bg-white overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#EDF1F6]">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="mt-1 text-xl font-black text-ink">Submitted Requests</h2>
              <p className="mt-1 text-xs text-muted">
                {filteredRequests.length} request{filteredRequests.length === 1 ? '' : 's'} shown
              </p>
              {clearanceError && (
                <p className="mt-1 text-xs font-bold text-red-600">Could not load your clearance applications.</p>
              )}
              {applicationError && (
                <p className="mt-1 text-xs font-bold text-red-600">Could not load your document applications.</p>
              )}
            </div>

            <div className="w-full sm:w-auto">
              <select
                value={applicationType}
                onChange={(event) => setApplicationType(event.target.value)}
                className="h-11 min-w-[210px] rounded-xl border border-[#DDE6F3] bg-white px-3.5 text-sm font-bold text-[#4B5A6E] outline-none focus:border-primary focus:ring-4 focus:ring-primary/8 transition"
                aria-label="Filter by application type"
              >
                <option value="All">All Applications</option>
                <option value="Clearance">Clearance</option>
                <option value="Transcript">Transcript</option>
                <option value="Grade Sheet">Grade Sheet</option>
                <option value="Certificate">Certificate</option>
              </select>
            </div>
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-primary-soft text-primary flex items-center justify-center">
              <FileText size={22} />
            </div>
            <p className="mt-4 font-extrabold text-ink">{loading ? 'Loading…' : 'No requests found'}</p>
            {!loading && <p className="mt-1 text-sm text-muted">Try another application type.</p>}
          </div>
        ) : (
          <div className="w-full">
            <div className="grid grid-cols-[0.95fr_1.15fr_1fr_1.15fr_1.7fr_1.25fr_0.8fr] gap-3 px-5 sm:px-6 py-3.5 bg-[#F7F9FC] border-b border-[#E5EBF3] text-[10px] font-black uppercase tracking-[0.08em] text-[#65748A]">
              <div>Request ID</div>
              <div>Application Type</div>
              <div>Apply Date</div>
              <div>Status</div>
              <div>Current Stage</div>
              <div>Expected Delivery</div>
              <div className="text-center">Details</div>
            </div>

            <div className="divide-y divide-[#EDF1F6]">
              {filteredRequests.map((request) => {
                const isClearance = request.documentType === 'Clearance'

                return (
                  <div
                    key={request.key || request.id}
                    className="grid grid-cols-[0.95fr_1.15fr_1fr_1.15fr_1.7fr_1.25fr_0.8fr] gap-3 px-5 sm:px-6 py-4 items-center hover:bg-[#FAFCFF] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-primary truncate">{request.id}</p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-ink truncate">{request.documentType}</p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#5F6E82] whitespace-nowrap">{request.submittedAt}</p>
                    </div>

                    <div className="min-w-0">
                      <StatusBadge status={request.status} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate" title={request.currentStage}>
                        {request.currentStage || 'Submitted'}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p
                        className={`text-xs font-bold ${request.expectedDeliveryDate && !isClearance ? 'text-ink' : 'text-[#8793A3]'
                          }`}
                      >
                        {displayExpectedDelivery(request)}
                      </p>
                    </div>

                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => navigate(request.detailsPath || `/student/requests/${request.id}`)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CFE0F7] bg-white text-xs font-extrabold text-primary hover:bg-primary-soft transition-colors whitespace-nowrap"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </section>
    </StudentPageShell>
  )
}
