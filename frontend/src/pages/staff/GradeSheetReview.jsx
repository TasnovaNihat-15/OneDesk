import {
    ArrowLeft,
    CheckCircle2,
    FileText,
    GraduationCap,
    UserRound,
    XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

const REQUEST = {
    id: 'GS-2026-001',
    studentName: 'Nishat Anjum Tonami',
    studentId: '2022831052',
    department: 'Software Engineering',
    session: '2022-23',
    semester: 'Spring 2026',
    program: 'B.Sc. in Software Engineering',
    type: 'Final Grade Sheet',
    submittedAt: '10 Aug 2026',
}

const COURSES = [
    {
        code: 'SWE 2201',
        name: 'Software Engineering',
        credit: '3.0',
        grade: 'A',
    },
    {
        code: 'SWE 2203',
        name: 'Algorithm Design',
        credit: '3.0',
        grade: 'A-',
    },
    {
        code: 'SWE 2205',
        name: 'Operating Systems',
        credit: '3.0',
        grade: 'B+',
    },
    {
        code: 'SWE 2207',
        name: 'Theory of Computation',
        credit: '3.0',
        grade: 'A',
    },
]

export default function GradeSheetReview() {
    const { requestId } = useParams()
    const navigate = useNavigate()

    const [comments, setComments] = useState('')
    const [error, setError] = useState('')
    const [submitted, setSubmitted] = useState(false)
    const [decision, setDecision] = useState('')

    function handleDecision(type) {
        if (type === 'Returned' && !comments.trim()) {
            setError(
                'Please add a comment before returning the request.'
            )
            return
        }

        setError('')
        setDecision(type)
        setSubmitted(true)
    }

    if (submitted) {
        return (
            <div className="min-h-screen bg-[#F5F8FD] p-5 sm:p-7 lg:p-8">
                <div className="mx-auto max-w-[900px]">
                    <div className="rounded-2xl border border-[#E1E8F2] bg-white p-8 text-center shadow-[0_8px_30px_rgba(31,64,104,0.06)]">

                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECF8F1] text-[#237A4B]">
                            <CheckCircle2 size={28} />
                        </div>

                        <h1 className="mt-5 text-2xl font-black text-ink">
                            Grade Sheet {decision}
                        </h1>

                        <p className="mx-auto mt-2 max-w-[520px] text-sm leading-6 text-muted">
                            The processing decision has been recorded for this
                            mock prototype.
                        </p>

                        <div className="mt-6 rounded-xl bg-[#F7F9FC] p-4 text-left">
                            <p className="text-xs font-bold text-muted">
                                Request
                            </p>

                            <p className="mt-1 font-extrabold text-ink">
                                {requestId}
                            </p>

                            {comments && (
                                <>
                                    <p className="mt-4 text-xs font-bold text-muted">
                                        Comments
                                    </p>

                                    <p className="mt-1 text-sm text-ink">
                                        {comments}
                                    </p>
                                </>
                            )}
                        </div>

                        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                            <button
                                type="button"
                                onClick={() =>
                                    navigate('/staff/grade-sheets')
                                }
                                className="h-11 rounded-xl border border-[#DDE6F3] bg-white px-5 text-sm font-extrabold text-ink hover:bg-[#F7F9FC]"
                            >
                                Back to Requests
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate('/staff/dashboard')
                                }
                                className="h-11 rounded-xl bg-primary px-5 text-sm font-extrabold text-white hover:bg-primary-dark"
                            >
                                Staff Dashboard
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#F5F8FD] p-5 sm:p-7 lg:p-8">
            <div className="mx-auto max-w-[1200px]">

                <Link
                    to="/staff/grade-sheets"
                    className="inline-flex items-center gap-2 text-sm font-bold text-muted hover:text-primary"
                >
                    <ArrowLeft size={16} />
                    Back to Grade Sheets
                </Link>

                <div className="mt-6">
                    <p className="text-xs font-black uppercase tracking-[0.17em] text-primary">
                        Grade Sheet Module
                    </p>

                    <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-[-0.03em] text-ink">
                        Process Grade Sheet
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        Review the student's academic record and process the
                        grade sheet request.
                    </p>
                </div>

                <div className="mt-7 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">

                    {/* Student information */}
                    <div className="space-y-6">

                        <section className="rounded-2xl border border-[#E1E8F2] bg-white p-5 shadow-[0_8px_30px_rgba(31,64,104,0.06)]">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF5FF] text-primary">
                                    <UserRound size={19} />
                                </div>

                                <div>
                                    <h2 className="font-extrabold text-ink">
                                        Student Information
                                    </h2>

                                    <p className="text-xs text-muted">
                                        Request details
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 space-y-4">
                                <InfoRow
                                    label="Request ID"
                                    value={REQUEST.id}
                                />

                                <InfoRow
                                    label="Student"
                                    value={REQUEST.studentName}
                                />

                                <InfoRow
                                    label="Student ID"
                                    value={REQUEST.studentId}
                                />

                                <InfoRow
                                    label="Department"
                                    value={REQUEST.department}
                                />

                                <InfoRow
                                    label="Program"
                                    value={REQUEST.program}
                                />

                                <InfoRow
                                    label="Session"
                                    value={REQUEST.session}
                                />

                                <InfoRow
                                    label="Semester"
                                    value={REQUEST.semester}
                                />

                                <InfoRow
                                    label="Type"
                                    value={REQUEST.type}
                                />
                            </div>
                        </section>

                        <section className="rounded-2xl border border-[#E1E8F2] bg-white p-5 shadow-[0_8px_30px_rgba(31,64,104,0.06)]">
                            <div className="flex items-center gap-3">
                                <GraduationCap
                                    size={20}
                                    className="text-primary"
                                />

                                <div>
                                    <h2 className="font-extrabold text-ink">
                                        Processing Checklist
                                    </h2>

                                    <p className="text-xs text-muted">
                                        Confirm before processing.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-4 space-y-3 text-sm text-ink">
                                <ChecklistItem text="Student identity verified" />
                                <ChecklistItem text="Academic records are available" />
                                <ChecklistItem text="Grades are complete" />
                                <ChecklistItem text="No record discrepancy found" />
                            </div>
                        </section>
                    </div>

                    {/* Academic record */}
                    <section className="rounded-2xl border border-[#E1E8F2] bg-white p-5 shadow-[0_8px_30px_rgba(31,64,104,0.06)]">

                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF5FF] text-primary">
                                <FileText size={19} />
                            </div>

                            <div>
                                <h2 className="font-extrabold text-ink">
                                    Grade Sheet
                                </h2>

                                <p className="text-xs text-muted">
                                    Academic results
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E5EBF3]">
                            <table className="w-full min-w-[600px] text-left">
                                <thead>
                                    <tr className="border-b border-[#E5EBF3] bg-[#FAFCFE]">
                                        <th className="px-4 py-3 text-xs font-black uppercase tracking-wide text-muted">
                                            Course Code
                                        </th>

                                        <th className="px-4 py-3 text-xs font-black uppercase tracking-wide text-muted">
                                            Course
                                        </th>

                                        <th className="px-4 py-3 text-xs font-black uppercase tracking-wide text-muted">
                                            Credit
                                        </th>

                                        <th className="px-4 py-3 text-xs font-black uppercase tracking-wide text-muted">
                                            Grade
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {COURSES.map((course) => (
                                        <tr
                                            key={course.code}
                                            className="border-b border-[#EEF2F7] last:border-0"
                                        >
                                            <td className="px-4 py-3 text-sm font-bold text-primary">
                                                {course.code}
                                            </td>

                                            <td className="px-4 py-3 text-sm font-bold text-ink">
                                                {course.name}
                                            </td>

                                            <td className="px-4 py-3 text-sm text-muted">
                                                {course.credit}
                                            </td>

                                            <td className="px-4 py-3 text-sm font-extrabold text-ink">
                                                {course.grade}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-3">
                            <div className="rounded-xl bg-[#F7F9FC] p-4">
                                <p className="text-xs font-semibold text-muted">
                                    Total Credits
                                </p>

                                <p className="mt-1 text-xl font-black text-ink">
                                    12.0
                                </p>
                            </div>

                            <div className="rounded-xl bg-[#F7F9FC] p-4">
                                <p className="text-xs font-semibold text-muted">
                                    Semester GPA
                                </p>

                                <p className="mt-1 text-xl font-black text-ink">
                                    3.75
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 border-t border-[#E8EEF5] pt-6">

                            <label className="block">
                                <span className="text-sm font-bold text-ink">
                                    Comments
                                </span>

                                <textarea
                                    value={comments}
                                    onChange={(event) => {
                                        setComments(event.target.value)
                                        setError('')
                                    }}
                                    rows={4}
                                    placeholder="Add comments if returning the request..."
                                    className="mt-2 w-full resize-none rounded-xl border border-[#DDE6F3] bg-white p-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                                />
                            </label>

                            {error && (
                                <p className="mt-2 text-xs font-semibold text-[#B54A4A]">
                                    {error}
                                </p>
                            )}

                            <div className="mt-5 grid gap-3 sm:grid-cols-2">

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleDecision('Processed')
                                    }
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#237A4B] px-4 text-sm font-extrabold text-white hover:bg-[#1D6840]"
                                >
                                    <CheckCircle2 size={17} />
                                    Process Grade Sheet
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleDecision('Returned')
                                    }
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E2B96B] bg-[#FFF9EF] px-4 text-sm font-extrabold text-[#946300] hover:bg-[#FFF4DC]"
                                >
                                    <XCircle size={17} />
                                    Return
                                </button>

                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}

function InfoRow({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-5 border-b border-[#EEF2F7] pb-3 last:border-0 last:pb-0">
            <span className="text-xs font-semibold text-muted">
                {label}
            </span>

            <span className="text-right text-sm font-bold text-ink">
                {value}
            </span>
        </div>
    )
}

function ChecklistItem({ text }) {
    return (
        <div className="flex items-center gap-3">
            <CheckCircle2
                size={17}
                className="shrink-0 text-[#237A4B]"
            />

            <span>{text}</span>
        </div>
    )
}