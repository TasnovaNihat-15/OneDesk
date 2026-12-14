import { Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import BulkImportPanel from '../../../components/staff/superAdmin/BulkImportPanel.jsx'
import { adminApi, saveBlob } from '../../../services/api/admin.js'

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

function downloadCredentials(created) {
  const lines = [['registrationNo', 'name', 'password'], ...created.map((c) => [c.registrationNo, c.name, c.temporaryPassword ?? '(password set in your sheet)'])]
  saveBlob(new Blob([lines.map((l) => l.map(csvCell).join(',')).join('\n')], { type: 'text/csv' }), 'new-student-credentials.csv')
}

export default function SuperAdminStudentBulk() {
  return (
    <StaffLayout title="Bulk student import" description="Create many student accounts from an Excel sheet. You see a preview before anything is saved.">
      <Link to="/staff/super-admin/students" className="mt-6 inline-block text-sm font-extrabold text-primary">Back to students</Link>
      <BulkImportPanel
        templateKind="students"
        allowImages
        imageHint="Name files <registrationNo>_photo.jpg and <registrationNo>_signature.png. Missing images can be added later from Edit."
        run={adminApi.importStudents}
        importLabel={(p) => `Import ${p.validCount} student${p.validCount === 1 ? '' : 's'}`}
        summarize={(r) => `${r.createdCount} account${r.createdCount === 1 ? '' : 's'} created${r.failed.length ? `, ${r.failed.length} not imported` : ''}.`}
        renderResult={(r) => r.created.length > 0 && (
          <div className="mt-5 rounded-xl border border-[#FEDF89] bg-[#FFFAEB] p-4">
            <p className="text-sm font-bold text-[#B54708]">Download the credentials now. Generated passwords are shown only once and cannot be viewed again.</p>
            <button type="button" onClick={() => downloadCredentials(r.created)} className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-white hover:bg-primary-dark">
              <Download size={15} /> Download credentials (CSV)
            </button>
            {r.created.some((c) => !c.hasPhoto || !c.hasSignature) && (
              <p className="mt-3 text-xs font-bold text-[#B54708]">Some students have no photo or signature yet. They cannot submit applications until you add them (Students, Edit).</p>
            )}
          </div>
        )}
      />
    </StaffLayout>
  )
}
