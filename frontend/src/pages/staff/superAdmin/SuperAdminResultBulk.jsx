import StaffLayout from '../../../layouts/StaffLayout.jsx'
import BulkImportPanel from '../../../components/staff/superAdmin/BulkImportPanel.jsx'
import { adminApi } from '../../../services/api/admin.js'

export default function SuperAdminResultBulk() {
  return (
    <StaffLayout title="Bulk result import" description="Enter results for many students from an Excel sheet. Each semester is saved all-or-nothing, and you see a preview first.">
      <BulkImportPanel
        templateKind="results"
        run={adminApi.importResults}
        importLabel={(p) => `Import ${p.semesters} semester${p.semesters === 1 ? '' : 's'}`}
        summarize={(r) => `${r.semestersUpdated} semester${r.semestersUpdated === 1 ? '' : 's'} updated, ${r.coursesSaved} course${r.coursesSaved === 1 ? '' : 's'} saved${r.failed.length ? `, ${r.failed.length} row${r.failed.length === 1 ? '' : 's'} not imported` : ''}.`}
      />
    </StaffLayout>
  )
}
