import { useEffect, useState } from 'react'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import ControllerRequestTable from '../../../components/staff/controller/ControllerRequestTable.jsx'
import {
  getControllerRequests,
  updateControllerRequest,
} from '../../../services/controllerRequestStore.js'

export default function ControllerDashboard() {
  const [requests, setRequests] = useState([])

  function refresh() {
    setRequests(getControllerRequests())
  }

  useEffect(() => {
    refresh()
  }, [])

  function handleAction(requestId, action, note) {
    updateControllerRequest(requestId, action, note)
    refresh()
  }

  const latestApplications = requests.slice(0, 5)

  return (
    <StaffLayout
      eyebrow="Controller of Examinations Office"
      title="Controller Office Dashboard"
      description="Review newly submitted transcript, certificate and grade sheet applications before forwarding them for document preparation."
    >
      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.15em] text-primary">Latest Applications</p>
            <h2 className="mt-1 text-xl font-black text-ink">Recent submissions from all document types</h2>
          </div>
          <p className="text-xs font-bold text-muted">Showing latest {latestApplications.length}</p>
        </div>

        <ControllerRequestTable requests={latestApplications} onAction={handleAction} />
      </section>
    </StaffLayout>
  )
}
