import { Link } from 'react-router-dom'
import { Undo2 } from 'lucide-react'

export default function ActionRequiredQueue({
    requests,
    reviewPathBuilder,
    emptyMessage = 'Nothing has been sent back to this stage.',
}) {
    if (!requests || requests.length === 0) {
        return (
            <div className="rounded-2xl border border-[#E2EAF5] bg-white p-8 text-center">
                <p className="text-sm font-bold text-muted">{emptyMessage}</p>
            </div>
        )
    }

    return (
        <div className="overflow-hidden rounded-2xl border border-[#E2EAF5] bg-white">
            <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F9FC] text-xs font-black uppercase tracking-wide text-muted">
                    <tr>
                        <th className="px-5 py-3">Request ID</th>
                        <th className="px-5 py-3">Student</th>
                        <th className="px-5 py-3">Document</th>
                        <th className="px-5 py-3">Returned From</th>
                        <th className="px-5 py-3">Reason</th>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3" />
                    </tr>
                </thead>
                <tbody>
                    {requests.map((request) => (
                        <tr key={request.id} className="border-t border-[#E2EAF5]">
                            <td className="px-5 py-4 font-bold text-ink">{request.id}</td>
                            <td className="px-5 py-4 text-ink">{request.studentName}</td>
                            <td className="px-5 py-4 text-muted">{request.documentType}</td>
                            <td className="px-5 py-4">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE2E9] bg-[#F2F4F8] px-2.5 py-1 text-xs font-bold text-[#5D6673]">
                                    <Undo2 size={12} />
                                    {request.returnInfo?.fromStage}
                                </span>
                            </td>
                            <td className="px-5 py-4 max-w-[240px] truncate text-muted" title={request.returnInfo?.reason}>
                                {request.returnInfo?.reason}
                            </td>
                            <td className="px-5 py-4 text-muted">
                                {request.returnInfo?.returnedAt
                                    ? new Date(request.returnInfo.returnedAt).toLocaleDateString('en-GB', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric',
                                    })
                                    : ''}
                            </td>
                            <td className="px-5 py-4 text-right">
                                <Link
                                    to={reviewPathBuilder(request.id)}
                                    className="rounded-lg border border-[#BFD1EF] bg-[#F3F7FE] px-3 py-1.5 text-xs font-extrabold text-[#2D68C4] hover:bg-[#EAF2FD]"
                                >
                                    Review
                                </Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}