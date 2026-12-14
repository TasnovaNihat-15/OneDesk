import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import SuperAdminRequestTable from '../../../components/staff/superAdmin/SuperAdminRequestTable.jsx'
import { useApiData } from '../../../hooks/useApiData.js'
import { adminApi, apiMessage } from '../../../services/api/admin.js'
import { label } from '../../../utils/applicationLabels.js'

const TITLES = {
  Clearance: 'Clearance Applications',
  Transcript: 'Transcript Applications',
  Certificate: 'Certificate Applications',
  'Grade Sheet': 'Grade Sheet Applications',
}
const STAGES = ['SCRUTINY_FRONT', 'DEPT_HEAD', 'CENTRAL_AUDIT', 'DOC_GENERATION', 'DOC_VERIFICATION', 'SIGNING', 'COUNTER_DELIVERY']
const DOC_STATUSES = ['IN_PROGRESS', 'EDIT_REQUESTED', 'READY_FOR_COLLECTION', 'COLLECTED', 'REJECTED']
const CLEARANCE_STATUSES = ['IN_PROGRESS', 'EDIT_REQUESTED', 'CLEARED', 'REJECTED']
const PAGE_SIZE = 20

export default function SuperAdminRequestList({ documentType }) {
  const isClearance = documentType === 'Clearance'
  const type = documentType.toUpperCase().replace(' ', '_')
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [stage, setStage] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => { setSearch(q.trim()); setPage(0) }, 300)
    return () => clearTimeout(t)
  }, [q])

  // Switching between Transcript / Certificate / ... reuses this component: start from a clean filter.
  useEffect(() => { setQ(''); setSearch(''); setStage(''); setStatus(''); setPage(0) }, [type])

  const list = useApiData(
    () => adminApi.listRequests({ type, q: search || undefined, stage: stage || undefined, status: status || undefined, limit: PAGE_SIZE, offset: page * PAGE_SIZE }),
    [type, search, stage, status, page],
  )
  const total = list.data?.total ?? 0
  const lastPage = Math.max(Math.ceil(total / PAGE_SIZE) - 1, 0)

  const selectClass = 'h-11 rounded-xl border border-[#DCE5F0] bg-white px-3 text-sm font-bold text-ink outline-none focus:border-primary'

  return (
    <StaffLayout
      title={TITLES[documentType] || 'Applications'}
    >
      <div className="mt-7 rounded-2xl border border-[#E0E8F3] bg-white p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <label className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by application no., student, registration no. or department"
              className="h-11 w-full rounded-xl border border-[#DCE5F0] pl-10 pr-3 text-sm text-ink outline-none focus:border-primary"
            />
          </label>
          {!isClearance && (
            <select value={stage} onChange={(e) => { setStage(e.target.value); setPage(0) }} className={`${selectClass} md:min-w-[200px]`}>
              <option value="">All stages</option>
              {STAGES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
            </select>
          )}
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }} className={`${selectClass} md:min-w-[190px]`}>
            <option value="">All statuses</option>
            {(isClearance ? CLEARANCE_STATUSES : DOC_STATUSES).map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-5">
        {list.error
          ? <p className="text-sm font-bold text-[#B42318]">{apiMessage(list.error, 'Could not load applications')}</p>
          : <SuperAdminRequestTable requests={list.data?.requests ?? []} loading={list.loading} />}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs font-bold text-muted">
        <span>{total} application{total === 1 ? '' : 's'}</span>
        <div className="flex items-center gap-2">
          <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-[#DDE6F2] bg-white px-3 py-1.5 disabled:opacity-40">Previous</button>
          <span>Page {page + 1} of {lastPage + 1}</span>
          <button type="button" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-[#DDE6F2] bg-white px-3 py-1.5 disabled:opacity-40">Next</button>
        </div>
      </div>
    </StaffLayout>
  )
}
