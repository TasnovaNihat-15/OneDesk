import { ArrowLeft, FileText, Paperclip } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import { TimelineList } from '../../../components/staff/ApplicationTimeline.jsx'
import StageActionPanel from '../../../components/staff/StageActionPanel.jsx'
import SuperAdminStatusBadge from '../../../components/staff/superAdmin/SuperAdminStatusBadge.jsx'
import { stageText, typeName } from '../../../components/staff/superAdmin/SuperAdminRequestTable.jsx'
import { useApiData } from '../../../hooks/useApiData.js'
import { adminApi, apiMessage } from '../../../services/api/admin.js'
import { officeName } from '../../../services/clearanceApi.js'
import { label, formatDate, formatDateTime, tierLabel, toMoney } from '../../../utils/applicationLabels.js'

const LIST_ROUTE = {
  CLEARANCE: '/staff/super-admin/clearance',
  TRANSCRIPT: '/staff/super-admin/transcripts',
  CERTIFICATE: '/staff/super-admin/certificates',
  GRADE_SHEET: '/staff/super-admin/grade-sheets',
}

const STAGE_PHRASE = {
  SCRUTINY_FRONT: 'the Scrutiny Front Queue',
  DEPT_HEAD: 'the Department Head',
  CENTRAL_AUDIT: 'Central Audit',
  DOC_GENERATION: 'Document Generation',
  DOC_VERIFICATION: 'Document Verification',
  SIGNING: 'Signing',
  COUNTER_DELIVERY: 'Counter Delivery',
}

function documentOverrides(meta) {
  const to = (stage) => STAGE_PHRASE[stage] ?? label(stage)
  return {
    APPROVE: meta.approveTo
      ? { label: 'Approve & Forward', header: 'APPROVE & FORWARD', needsNote: true }
      : { label: 'Mark as Collected', header: 'MARK AS COLLECTED', description: 'Records the document as collected. This completes the application.', needsNote: true },
    SEND_BACK: { description: `Returns the application to ${meta.sendBackTo ? to(meta.sendBackTo) : 'the previous stage'}.`, needsNote: true },
    EDIT_REQUEST: { needsNote: true },
    REJECT: { needsNote: true },
  }
}


const CLEARANCE_OVERRIDES = {
  APPROVE: {
    label: 'Grant Clearance',
    header: 'GRANT CLEARANCE',
    needsNote: true,
  },
  REJECT: {
    needsNote: true,
  },
}


function ActionColumn({ request, allowedActions, onAction, overrides, closedNote }) {
  return (
    <div className="space-y-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
      {allowedActions.length ? (
        <StageActionPanel request={{ ...request, allowedActions }} onAction={onAction} overrides={overrides} />
      ) : (
        <div className="rounded-2xl border border-[#E2EAF5] bg-white p-6">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-muted">No Action Available</p>
          <p className="mt-3 text-sm leading-6 text-muted">{closedNote}</p>
        </div>
      )}
    </div>
  )
}

function Item({ name, value }) {
  return (
    <div>
      <p className="text-[11px] font-black uppercase tracking-[0.08em] text-muted">{name}</p>
      <p className="mt-1 break-words text-sm font-extrabold text-ink">{value || '—'}</p>
    </div>
  )
}

function Section({ title, icon, children, grid = true }) {
  return (
    <section className="rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-6">
      <div className="flex items-center gap-2">{icon}<h2 className="text-lg font-black text-ink">{title}</h2></div>
      <div className={grid ? 'mt-5 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3' : 'mt-5'}>{children}</div>
    </section>
  )
}

function Header({ number, studentName, subtitle, items }) {
  return (
    <section className="mt-5 rounded-2xl border border-[#D7E3F3] bg-[#F7FAFF] p-5 sm:p-6">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.14em] text-primary">{number}</p>
          <h2 className="mt-2 text-xl font-black text-ink">{studentName}</h2>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </div>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4 xl:min-w-[620px]">
          {items.map(([name, value]) => <Item key={name} name={name} value={value} />)}
        </div>
      </div>
    </section>
  )
}

function DocumentView({ id }) {
  const app = useApiData(() => adminApi.getApplication(id), [id])
  const actions = useApiData(() => adminApi.requestActions('application', id), [id])
  const d = app.data

  async function onAction(type, remark) {
    await adminApi.overrideRequest('application', id, type, remark)
    app.reload(); actions.reload()
  }

  if (app.loading && !d) return <p className="mt-6 text-sm text-muted">Loading...</p>
  if (app.error) return <p className="mt-6 text-sm font-bold text-[#B42318]">{apiMessage(app.error, 'Application not found')}</p>

  const meta = actions.data ?? { actions: [] }
  const request = { applicationNo: d.applicationNo, currentStage: d.currentStage, status: d.status }
  const closedNote = d.status === 'EDIT_REQUESTED'
    ? 'This application is waiting for the student to correct it. You can only reject it.'
    : `This application is ${label(d.status).toLowerCase()}. No further action is possible.`
  const cert = d.formData?.certificate
  const contact = d.formData?.contact ?? {}
  const nominee = d.formData?.nominee

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link to={LIST_ROUTE[d.documentType]} className="inline-flex items-center gap-2 text-sm font-extrabold text-primary">
          <ArrowLeft size={17} /> Back to {typeName(d.documentType)} Applications
        </Link>
        <SuperAdminStatusBadge status={label(d.status)} />
      </div>

      <Header
        number={d.applicationNo}
        studentName={d.student.name}
        subtitle={`${d.student.registrationNo} · ${d.student.departmentCode}`}
        items={[['Document', typeName(d.documentType)], ['Current stage', stageText({ kind: 'application', status: d.status, currentStage: d.currentStage })], ['Submitted', formatDate(d.submittedAt)], ['Delivery', tierLabel(d.serviceTier)]]}
      />

      <div className="mt-5 grid grid-cols-1 items-start gap-8 lg:grid-cols-[3fr_2fr]">
      <div className="order-1 space-y-5">
        <Section title="Student Information">
          <Item name="Name" value={d.student.name} />
          <Item name="Registration number" value={d.student.registrationNo} />
          <Item name="Department" value={d.student.departmentCode} />
          <Item name="Session" value={d.student.sessionYear} />
          <Item name="Degree" value={d.student.degree} />
          <Item name="Current semester" value={d.student.currentSemester} />
          {contact.email && <Item name="Email" value={contact.email} />}
          {contact.phone && <Item name="Phone" value={contact.phone} />}
        </Section>

        <Section title={`${typeName(d.documentType)} Information`}>
          {d.certificateType && <Item name="Certificate type" value={label(d.certificateType)} />}
          {d.documentType !== 'GRADE_SHEET' && <Item name="Copies" value={d.copies} />}
          <Item name="Service" value={tierLabel(d.serviceTier)} />
          <Item name="Expected fee" value={toMoney(d.expectedFee)} />
          <Item name="Expected delivery" value={d.expectedDeliveryDate ? formatDate(d.expectedDeliveryDate) : null} />
          {d.semesters.length > 0 && <Item name="Selected semesters" value={d.semesters.map((s) => s.name).join(', ')} />}
          {cert && <Item name="Examination" value={`${cert.examinationName ?? ''} ${cert.examinationYear ?? ''}`.trim()} />}
          {cert && <Item name="Completed credits" value={cert.completedCredits} />}
          {cert && <Item name="CGPA" value={cert.cgpa != null ? Number(cert.cgpa).toFixed(2) : null} />}
          {nominee && <Item name="Nominee" value={[nominee.name, nominee.phone].filter(Boolean).join(' · ')} />}
          {d.formData?.additionalDetails && <Item name="Additional details" value={d.formData.additionalDetails} />}
        </Section>

        <Section title="Payments" grid={false}>
          {d.payments.length === 0 ? <p className="text-sm text-muted">No payment recorded.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="text-xs font-black uppercase tracking-[0.08em] text-muted"><tr><th className="pb-2">Method</th><th className="pb-2">Amount</th><th className="pb-2">Txn ID</th><th className="pb-2">Verification</th><th className="pb-2">Verified</th></tr></thead>
                <tbody className="divide-y divide-[#EDF1F6]">
                  {d.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 font-bold">{label(p.method)}</td><td className="py-2.5">{toMoney(p.amount)}</td>
                      <td className="py-2.5">{p.txnId || p.challanScrollNo || '—'}</td><td className="py-2.5 font-bold">{label(p.verificationStatus)}</td>
                      <td className="py-2.5">{p.verifiedAt ? formatDateTime(p.verifiedAt) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        {d.attachments.length > 0 && (
          <Section title="Submitted Attachments" icon={<Paperclip size={18} className="text-primary" />}>
            {d.attachments.map((f) => (
              <a key={f.id} href={`/api/applications/${d.id}/attachments/${f.id}/file`} target="_blank" rel="noreferrer"
                className="flex items-start gap-3 rounded-xl border border-[#E2EAF5] bg-[#FAFCFF] px-4 py-3 hover:border-primary">
                <FileText size={17} className="mt-0.5 shrink-0 text-primary" />
                <span className="min-w-0"><span className="block text-xs font-extrabold text-ink">{f.label}</span><span className="mt-1 block break-all text-xs text-muted">{f.fileName}</span></span>
              </a>
            ))}
          </Section>
        )}

        <Section title="Activity" grid={false}><TimelineList timeline={d.timeline} /></Section>
      </div>
      <div className="order-2">
        <ActionColumn request={request} allowedActions={meta.actions} onAction={onAction} overrides={documentOverrides(meta)} closedNote={closedNote} />
      </div>
      </div>
    </>
  )
}

function ClearanceView({ id }) {
  const clr = useApiData(() => adminApi.getClearance(id), [id])
  const actions = useApiData(() => adminApi.requestActions('clearance', id), [id])
  const d = clr.data

  async function onAction(type, remark) {
    await adminApi.overrideRequest('clearance', id, type, remark)
    clr.reload(); actions.reload()
  }

  if (clr.loading && !d) return <p className="mt-6 text-sm text-muted">Loading...</p>
  if (clr.error) return <p className="mt-6 text-sm font-bold text-[#B42318]">{apiMessage(clr.error, 'Clearance not found')}</p>

  const cleared = d.tasks.filter((t) => t.office !== 'DEPARTMENT' && t.status === 'CLEARED').length
  const request = { applicationNo: d.clearanceNo, status: d.status }
  const allowed = actions.data?.actions ?? []
  const stage = stageText({ kind: 'clearance', status: d.status, clearanceProgress: { cleared, departmentReview: d.departmentUnlocked } })

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link to={LIST_ROUTE.CLEARANCE} className="inline-flex items-center gap-2 text-sm font-extrabold text-primary"><ArrowLeft size={17} /> Back to Clearance Applications</Link>
        <SuperAdminStatusBadge status={label(d.status)} />
      </div>

      <Header
        number={d.clearanceNo}
        studentName={d.student.name}
        subtitle={`${d.student.loginId} · ${d.student.departmentCode}`}
        items={[['Document', 'Clearance'], ['Current stage', stage], ['Submitted', formatDate(d.submittedAt)], ['Session', d.student.session]]}
      />

      <div className="mt-5 grid grid-cols-1 items-start gap-8 lg:grid-cols-[3fr_2fr]">
      <div className="order-1 space-y-5">
        <Section title="Clearance Progress" grid={false}>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {d.tasks.map((t) => (
              <div key={t.id} className="rounded-xl border border-[#E3EAF3] bg-[#FAFCFF] px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-extrabold text-ink">{officeName(t.office)}</p>
                  <span className="whitespace-nowrap text-xs font-black text-primary">{label(t.status)}</span>
                </div>
                {t.finding && <p className="mt-1 text-xs font-bold text-muted">{label(t.finding)}{t.finding === 'DUE' ? ` · ${toMoney(t.dueAmount)}${t.dueReason ? ` · ${t.dueReason}` : ''}` : ''}</p>}
                {t.officerName && <p className="mt-1 text-xs text-muted">Officer: {t.officerName}{t.officerRemark ? ` — ${t.officerRemark}` : ''}</p>}
                {t.headName && <p className="mt-1 text-xs text-muted">Head: {t.headName}{t.headRemark ? ` — ${t.headRemark}` : ''}</p>}
              </div>
            ))}
          </div>
        </Section>

        <Section title="Activity" grid={false}>
          {d.timeline.length === 0 ? <p className="text-sm text-muted">No activity has been recorded yet.</p> : (
            <div className="space-y-3">
              {d.timeline.map((e) => (
                <div key={e.id} className="rounded-2xl border border-[#DFE7F2] bg-[#FBFCFE] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-primary">{label(e.type)}{e.office ? ` · ${officeName(e.office)}` : ''}</span>
                    <span className="text-xs font-bold text-muted">{formatDateTime(e.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-xs text-muted">{e.actorName}{e.actorDesignation ? ` · ${e.actorDesignation}` : ''}</p>
                  {e.remark && <p className="mt-2 text-sm text-ink">{e.remark}</p>}
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>
      <div className="order-2">
        <ActionColumn request={request} allowedActions={allowed} onAction={onAction} overrides={CLEARANCE_OVERRIDES}
          closedNote={`This clearance is ${label(d.status).toLowerCase()}. No further action is possible.`} />
      </div>
      </div>
    </>
  )
}

export default function SuperAdminRequestDetails() {
  const { kind, id } = useParams()
  return (
    <StaffLayout
      title={kind === 'clearance' ? 'Clearance Application' : 'Document Application'}
    >
      {kind === 'clearance' ? <ClearanceView id={id} key={id} /> : kind === 'application' ? <DocumentView id={id} key={id} /> : <p className="mt-6 text-sm font-bold text-[#B42318]">Unknown application type.</p>}
    </StaffLayout>
  )
}
