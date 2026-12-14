import { Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import DocumentVerificationActionPanel from './DocumentVerificationActionPanel.jsx'
import DocumentVerificationStatusBadge from './DocumentVerificationStatusBadge.jsx'

export default function DocumentVerificationRequestTable({
    requests,
    onAction,
    compact = false,
}) {
    if (!requests.length) {
        return (
            <div className="rounded-2xl border border-[#E2EAF5] bg-white p-10 text-center">
                <p className="text-sm font-bold text-ink">
                    No documents found.
                </p>

                <p className="mt-1 text-xs text-muted">
                    Newly generated documents will appear here.
                </p>
            </div>
        )
    }

    return (
        <div className="overflow-hidden rounded-2xl border border-[#E2EAF5] bg-white shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] table-fixed border-collapse">
                    <thead>
                        <tr className="border-b border-[#E2EAF5] bg-[#F8FAFD]">
                            <th className="w-[105px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wider text-muted">
                                Request ID
                            </th>

                            <th className="w-[190px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wider text-muted">
                                Student
                            </th>

                            <th className="w-[125px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wider text-muted">
                                Document
                            </th>

                            <th className="w-[105px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wider text-muted">
                                Generated
                            </th>

                            <th className="w-[105px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wider text-muted">
                                Status
                            </th>

                            <th className="w-[105px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wider text-muted">
                                Details
                            </th>

                            {!compact && (
                                <th className="w-[345px] px-3 py-3 text-left text-[10px] font-black uppercase tracking-wider text-muted">
                                    Actions
                                </th>
                            )}
                        </tr>
                    </thead>

                    <tbody>
                        {requests.map((request) => (
                            <tr
                                key={request.id}
                                className="border-b border-[#EDF1F6] align-middle last:border-b-0 hover:bg-[#FBFCFE]"
                            >
                                <td className="px-3 py-3">
                                    <span className="whitespace-nowrap text-[11px] font-extrabold text-primary">
                                        {request.id}
                                    </span>
                                </td>

                                <td className="px-3 py-3">
                                    <p className="text-[11px] font-bold text-ink">
                                        {request.studentName}
                                    </p>

                                    <p className="mt-0.5 text-[10px] text-muted">
                                        {request.studentId}
                                    </p>
                                </td>

                                <td className="px-3 py-3">
                                    <p className="whitespace-nowrap text-[11px] font-bold text-ink">
                                        {request.document}
                                    </p>

                                    <p className="mt-0.5 text-[10px] text-muted">
                                        {request.deliveryType || '—'}
                                    </p>
                                </td>

                                <td className="px-3 py-3">
                                    <span className="whitespace-nowrap text-[10.5px] text-muted">
                                        {request.generatedAt}
                                    </span>
                                </td>

                                <td className="px-3 py-3">
                                    <DocumentVerificationStatusBadge
                                        status={request.verifyStatus}
                                    />
                                </td>

                                <td className="px-3 py-3">
                                    <Link
                                        to={`/staff/document-verification/${request.id}`}
                                        className="inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#D7E2F1] bg-white px-2 py-1.5 text-[10px] font-extrabold text-[#536A84] hover:border-[#2D68C4] hover:text-[#2D68C4]"
                                    >
                                        <Eye size={13} />
                                        View
                                    </Link>
                                </td>

                                {!compact && (
                                    <td className="px-3 py-3">
                                        <DocumentVerificationActionPanel
                                            request={request}
                                            onAction={(action, note) =>
                                                onAction(
                                                    request.id,
                                                    action,
                                                    note
                                                )
                                            }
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