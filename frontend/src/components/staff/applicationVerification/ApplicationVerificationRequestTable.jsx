import { Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import ApplicationVerificationActionPanel from './ApplicationVerificationActionPanel.jsx'
import ApplicationVerificationStatusBadge from './ApplicationVerificationStatusBadge.jsx'

export default function ApplicationVerificationRequestTable({ requests, onAction, onToggleFee, compact = false }) {
    if (!requests.length) {
        return (
            <div className="rounded-2xl border border-[#E2EAF5] bg-white p-10 text-center">
                <p className="text-sm font-bold text-ink">No applications found.</p>
                <p className="mt-1 text-xs text-muted">Newly submitted applications will appear here.</p>
            </div>
        )
    }

    return (
        <div className="rounded-2xl border border-[#E2EAF5] bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px]">
                    <thead>
                        <tr className="border-b border-[#E2EAF5] bg-[#F8FAFD]">
                            <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Request ID</th>
                            <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Student</th>
                            <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Document</th>
                            <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Submitted</th>
                            <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Status</th>
                            <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Details</th>
                            {!compact && (
                                <th className="px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-muted">Action</th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {requests.map((request) => (
                            <tr key={request.id} className="border-b border-[#EDF1F6] last:border-b-0 align-middle hover:bg-[#FBFCFE]">
                                <td className="px-4 py-3 text-sm font-extrabold text-primary whitespace-nowrap">{request.id}</td>
                                <td className="px-4 py-3">
                                    <p className="text-sm font-bold text-ink">{request.studentName}</p>
                                    <p className="mt-0.5 text-xs text-muted">{request.studentId}</p>
                                </td>
                                <td className="px-4 py-3 text-sm font-bold text-ink whitespace-nowrap">{request.documentType}</td>
                                <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{request.submittedAt}</td>
                                <td className="px-4 py-3"><ApplicationVerificationStatusBadge status={request.verificationStatus} /></td>
                                <td className="px-4 py-3">
                                    <Link to={`/staff/application-verification/${request.id}`} className="inline-flex items-center gap-1.5 text-xs font-extrabold text-primary hover:text-primary-dark whitespace-nowrap">
                                        <Eye size={14} />
                                        View Details
                                    </Link>
                                </td>
                                {!compact && (
                                    <td className="px-4 py-3">
                                        <ApplicationVerificationActionPanel
                                            request={request}
                                            onAction={(action, note, options) => onAction(request.id, action, note, options)}
                                            onToggleFee={(paid) => onToggleFee(request.id, paid)}
                                            compact
                                        />
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}