import {
    ArrowRight,
    ClipboardList,
    Search,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

const MOCK_REQUESTS = [
    {
        id: 'GS-2026-001',
        studentName: 'Nishat Anjum Tonami',
        studentId: '2022831052',
        department: 'Software Engineering',
        semester: 'Spring 2026',
        submittedAt: '10 Aug 2026',
        status: 'Pending Processing',
        gradeSheetType: 'Final Grade Sheet',
    },
    {
        id: 'GS-2026-002',
        studentName: 'Nabila Tabassum',
        studentId: '2022831036',
        department: 'Software Engineering',
        semester: 'Spring 2026',
        submittedAt: '09 Aug 2026',
        status: 'Pending Processing',
        gradeSheetType: 'Semester Grade Sheet',
    },
    {
        id: 'GS-2026-003',
        studentName: 'Farhan Ahmed',
        studentId: '2022831044',
        department: 'Computer Science',
        semester: 'Spring 2026',
        submittedAt: '08 Aug 2026',
        status: 'Processed',
        gradeSheetType: 'Semester Grade Sheet',
    },
]

function StatusBadge({ status }) {
    const styles = {
        'Pending Processing': 'bg-[#FFF7E8] text-[#A66B00]',
        Processed: 'bg-[#ECF8F1] text-[#237A4B]',
        Returned: 'bg-[#FFF0F0] text-[#B54A4A]',
    }

    return (
        <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${styles[status] || 'bg-[#F1F4F8] text-muted'
                }`}
        >
            {status}
        </span>
    )
}

export default function GradeSheetRequests() {
    const [search, setSearch] = useState('')

    const filteredRequests = useMemo(() => {
        const value = search.trim().toLowerCase()

        if (!value) return MOCK_REQUESTS

        return MOCK_REQUESTS.filter((request) =>
            [
                request.id,
                request.studentName,
                request.studentId,
                request.department,
                request.semester,
            ]
                .join(' ')
                .toLowerCase()
                .includes(value)
        )
    }, [search])

    return (
        <div className="min-h-screen bg-[#F5F8FD] p-5 sm:p-7 lg:p-8">
            <div className="mx-auto max-w-[1400px]">

                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-black uppercase tracking-[0.17em] text-primary">
                            Grade Sheet Module
                        </p>

                        <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-[-0.03em] text-ink">
                            Grade Sheet Requests
                        </h1>

                        <p className="mt-2 text-sm text-muted">
                            Review and process student grade sheet requests.
                        </p>
                    </div>

                    <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#DDE6F3] bg-white px-4 py-3 text-sm font-bold text-ink">
                        <ClipboardList
                            size={18}
                            className="text-primary"
                        />

                        {
                            MOCK_REQUESTS.filter(
                                (request) =>
                                    request.status === 'Pending Processing'
                            ).length
                        }{' '}
                        pending
                    </div>
                </div>

                <div className="mt-7 rounded-2xl border border-[#E1E8F2] bg-white shadow-[0_8px_30px_rgba(31,64,104,0.06)]">

                    <div className="flex flex-col gap-4 border-b border-[#E8EEF5] p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="font-extrabold text-ink">
                                Processing Queue
                            </h2>

                            <p className="mt-1 text-xs text-muted">
                                Manage submitted grade sheet requests.
                            </p>
                        </div>

                        <div className="relative w-full sm:w-[280px]">
                            <Search
                                size={17}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8997AA]"
                            />

                            <input
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search requests..."
                                className="h-11 w-full rounded-xl border border-[#DDE6F3] bg-white pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left">
                            <thead>
                                <tr className="border-b border-[#E8EEF5] bg-[#FAFCFE]">
                                    <th className="px-5 py-4 text-xs font-black uppercase tracking-wide text-muted">
                                        Request
                                    </th>

                                    <th className="px-5 py-4 text-xs font-black uppercase tracking-wide text-muted">
                                        Student
                                    </th>

                                    <th className="px-5 py-4 text-xs font-black uppercase tracking-wide text-muted">
                                        Type
                                    </th>

                                    <th className="px-5 py-4 text-xs font-black uppercase tracking-wide text-muted">
                                        Semester
                                    </th>

                                    <th className="px-5 py-4 text-xs font-black uppercase tracking-wide text-muted">
                                        Status
                                    </th>

                                    <th className="px-5 py-4 text-xs font-black uppercase tracking-wide text-muted">
                                        Action
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredRequests.map((request) => (
                                    <tr
                                        key={request.id}
                                        className="border-b border-[#EEF2F7] last:border-0 hover:bg-[#FBFDFF]"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="text-sm font-extrabold text-primary">
                                                {request.id}
                                            </p>

                                            <p className="mt-1 text-xs text-muted">
                                                {request.submittedAt}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="text-sm font-bold text-ink">
                                                {request.studentName}
                                            </p>

                                            <p className="mt-1 text-xs text-muted">
                                                {request.studentId}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 text-sm text-ink">
                                            {request.gradeSheetType}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-muted">
                                            {request.semester}
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge
                                                status={request.status}
                                            />
                                        </td>

                                        <td className="px-5 py-4">
                                            <Link
                                                to={`/staff/grade-sheets/${request.id}`}
                                                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-extrabold text-primary hover:bg-[#EEF5FF]"
                                            >
                                                Review
                                                <ArrowRight size={14} />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}

                                {filteredRequests.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="6"
                                            className="px-5 py-12 text-center text-sm text-muted"
                                        >
                                            No grade sheet requests found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    )
}