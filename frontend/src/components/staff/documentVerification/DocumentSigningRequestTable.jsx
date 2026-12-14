import { Eye, FileCheck2 } from 'lucide-react'
import DocumentSigningActionPanel from './DocumentSigningActionPanel.jsx'

function formatDate(value) {
    if (!value) return '—'

    return new Date(value).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

export default function DocumentSigningRequestTable({
    requests,
    onAction,
    onView,
}) {
    return (
        <div className="overflow-hidden rounded-2xl border border-[#DCE5F0] bg-white shadow-[0_3px_14px_rgba(31,71,127,0.04)]">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] border-collapse">
                    <thead>
                        <tr className="border-b border-[#E5ECF4] bg-[#FBFCFE]">
                            <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-[0.08em] text-[#71849A]">
                                Request
                            </th>

                            <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-[0.08em] text-[#71849A]">
                                Student
                            </th>

                            <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-[0.08em] text-[#71849A]">
                                Document
                            </th>

                            <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-[0.08em] text-[#71849A]">
                                Verified
                            </th>

                            <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-[0.08em] text-[#71849A]">
                                Status
                            </th>

                            <th className="px-4 py-3 text-right text-[10px] font-black uppercase tracking-[0.08em] text-[#71849A]">
                                Action
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {requests.map((request) => (
                            <tr
                                key={request.id}
                                className="border-b border-[#EDF1F6] last:border-b-0 hover:bg-[#FBFCFE]"
                            >
                                <td className="px-4 py-3.5">
                                    <p className="text-[12px] font-black text-[#17283D]">
                                        {request.id}
                                    </p>

                                    <p className="mt-1 text-[10px] text-[#8A99AA]">
                                        Generated{' '}
                                        {formatDate(
                                            request.generatedAt,
                                        )}
                                    </p>
                                </td>

                                <td className="px-4 py-3.5">
                                    <p className="text-[12px] font-extrabold text-[#17283D]">
                                        {request.studentName}
                                    </p>

                                    <p className="mt-1 text-[10px] text-[#71849A]">
                                        {request.studentId}
                                    </p>
                                </td>

                                <td className="px-4 py-3.5">
                                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EEF5FF] px-2.5 py-1.5 text-[10px] font-extrabold text-[#2D68C4]">
                                        <FileCheck2 size={12} />
                                        {request.document}
                                    </span>
                                </td>

                                <td className="px-4 py-3.5 text-[11px] font-semibold text-[#536A84]">
                                    {formatDate(request.generatedAt)}
                                </td>

                                <td className="px-4 py-3.5">
                                    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-[#C8D9F5] bg-[#EEF4FF] px-2.5 py-1.5 text-[10px] font-extrabold text-[#2D68C4]">
                                        Awaiting Authorization
                                    </span>
                                </td>

                                <td className="px-4 py-3.5">
                                    <div className="flex items-center justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onView(request.id)
                                            }
                                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#DCE5F0] bg-white px-2.5 py-2 text-[10px] font-extrabold text-[#526070] hover:bg-[#F7F9FC]"
                                        >
                                            <Eye size={12} />
                                            View
                                        </button>

                                        <DocumentSigningActionPanel
                                            request={request}
                                            onAction={(action, note) =>
                                                onAction(
                                                    request.id,
                                                    action,
                                                    note,
                                                )
                                            }
                                            compact
                                        />
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {requests.length === 0 && (
                <div className="px-6 py-14 text-center">
                    <FileCheck2
                        size={30}
                        className="mx-auto text-[#B6C2D0]"
                    />

                    <p className="mt-3 text-[13px] font-black text-[#536A84]">
                        No documents awaiting authorization
                    </p>

                    <p className="mt-1 text-[11px] text-[#8A99AA]">
                        Verified documents will appear here when they are ready for signing.
                    </p>
                </div>
            )}
        </div>
    )
}