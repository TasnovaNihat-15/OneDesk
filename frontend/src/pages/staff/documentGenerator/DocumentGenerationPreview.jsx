import {
    ArrowLeft,
    CheckCircle2,
    Download,
    FileCheck2,
    Printer,
} from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import StaffLayout from '../../../layouts/StaffLayout.jsx'
import { createGeneratedDocument } from '../../../services/mockGeneratedDocuments.js'

const REQUESTS = {
    'OD-2026-0210': {
        id: 'OD-2026-0210',
        studentName: 'Nusrat Jahan Rahman',
        studentId: '2022831056',
        department: 'Software Engineering',
        program: 'B.Sc. in Software Engineering',
        document: 'Transcript',
        mode: 'Express',
    },

    'OD-2026-0209': {
        id: 'OD-2026-0209',
        studentName: 'Fahim Ahmed Rifat',
        studentId: '2022831042',
        department: 'Computer Science',
        program: 'B.Sc. in Computer Science',
        document: 'Certificate',
        mode: 'Normal',
    },

    'OD-2026-0208': {
        id: 'OD-2026-0208',
        studentName: 'Sarah Mahzabin Ivy',
        studentId: '2022831093',
        department: 'Software Engineering',
        program: 'B.Sc. in Software Engineering',
        document: 'Grade Sheet',
        mode: 'Express',
    },

    'OD-2026-0211': {
        id: 'OD-2026-0211',
        studentName: 'Nabila Tabassum',
        studentId: '2022831036',
        department: 'Software Engineering',
        program: 'B.Sc. in Software Engineering',
        document: 'Transcript',
        mode: 'Normal',
    },

    'OD-2026-0212': {
        id: 'OD-2026-0212',
        studentName: 'Rafi Hasan',
        studentId: '2022122023',
        department: 'Physics',
        program: 'B.Sc. in Physics',
        document: 'Certificate',
        mode: 'Normal',
    },

    'OD-2026-0213': {
        id: 'OD-2026-0213',
        studentName: 'Ayesha Noor',
        studentId: '2022241011',
        department: 'Economics',
        program: 'B.Sc. in Economics',
        document: 'Grade Sheet',
        mode: 'Normal',
    },

    'OD-2026-0214': {
        id: 'OD-2026-0214',
        studentName: 'Samin Hossain',
        studentId: '2022312017',
        department: 'Food Engineering & Tea Technology',
        program: 'B.Sc. in Food Engineering & Tea Technology',
        document: 'Transcript',
        mode: 'Express',
    },
}

export default function DocumentGenerationPreview() {
    const { requestId } = useParams()
    const navigate = useNavigate()

    const request =
        REQUESTS[requestId] || REQUESTS['OD-2026-0210']

    function goBack() {
        navigate(`/staff/document-generation/${request.id}`)
    }

    function confirmGeneration() {
        createGeneratedDocument(request)

        navigate('/staff/document-generation/generated')
    }

    function handlePrint() {
        window.print()
    }

    function handleDownload() {
        console.log(`Download PDF: ${request.id}`)
    }

    return (
        <StaffLayout
            title="Document Preview"
            eyebrow="DOCUMENT GENERATION OFFICE"
            description="Review the generated document before confirming final generation."
        >
            <div className="w-full mt-8">
                <button
                    type="button"
                    onClick={goBack}
                    className="inline-flex items-center gap-2 text-[12px] font-extrabold text-[#2D68C4] hover:text-[#1E55A6]"
                >
                    <ArrowLeft size={16} />
                    Back to Request
                </button>

                <div className="mt-5 rounded-2xl border border-[#DCE5F0] bg-white overflow-hidden shadow-[0_3px_14px_rgba(31,71,127,0.05)]">
                    {/* Header */}
                    <div className="px-6 py-5 bg-[#FBFCFE] border-b border-[#E8EEF5]">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div>
                                <p className="text-[11px] font-black uppercase tracking-[0.14em] text-primary">
                                    GENERATED DOCUMENT
                                </p>

                                <h2 className="mt-2 text-[21px] font-black tracking-[-0.02em] text-[#132238]">
                                    PDF Preview
                                </h2>

                                <p className="mt-1 text-[11px] text-[#71849A]">
                                    Request ID: {request.id}
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handlePrint}
                                    className="h-9 px-3 rounded-lg border border-[#D7E2F1] bg-white text-[#536A84] inline-flex items-center gap-1.5 text-[10.5px] font-extrabold hover:border-[#2D68C4] hover:text-[#2D68C4]"
                                >
                                    <Printer size={14} />
                                    Print
                                </button>

                                <button
                                    type="button"
                                    onClick={handleDownload}
                                    className="h-9 px-3 rounded-lg border border-[#D7E2F1] bg-white text-[#536A84] inline-flex items-center gap-1.5 text-[10.5px] font-extrabold hover:border-[#2D68C4] hover:text-[#2D68C4]"
                                >
                                    <Download size={14} />
                                    Download
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* PDF */}
                    <div className="bg-[#F2F5F9] p-5 sm:p-8">
                        <div className="mx-auto w-full max-w-[820px] min-h-[1050px] bg-white border border-[#DCE3EB] shadow-[0_5px_20px_rgba(31,71,127,0.10)] p-8 sm:p-12">
                            <div className="text-center border-b-2 border-[#1D3F6E] pb-6">
                                <div className="mx-auto w-14 h-14 rounded-full border-2 border-[#1D3F6E] flex items-center justify-center">
                                    <span className="text-[18px] font-black text-[#1D3F6E]">
                                        U
                                    </span>
                                </div>

                                <h1 className="mt-4 text-[20px] font-black uppercase tracking-wide text-[#17283D]">
                                    UNIVERSITY
                                </h1>

                                <p className="mt-1 text-[11px] font-bold text-[#536A84]">
                                    Office of the Controller of Examinations
                                </p>

                                <p className="mt-1 text-[10px] text-[#71849A]">
                                    Official Academic Document
                                </p>
                            </div>

                            <div className="text-center mt-10">
                                <h2 className="text-[19px] font-black uppercase tracking-[0.12em] text-[#17283D]">
                                    {request.document}
                                </h2>

                                <p className="mt-2 text-[10px] text-[#71849A]">
                                    Document Reference: {request.id}
                                </p>
                            </div>

                            <div className="mt-10">
                                <div className="grid grid-cols-2 border border-[#D9E1EA]">
                                    {[
                                        ['Student Name', request.studentName],
                                        ['Student ID', request.studentId],
                                        ['Department', request.department],
                                        ['Program', request.program],
                                        ['Processing Mode', request.mode],
                                        ['Issue Date', '16 Aug 2026'],
                                    ].map(([label, value], index) => (
                                        <div
                                            key={label}
                                            className={[
                                                'p-4 border-[#D9E1EA]',
                                                index % 2 === 0 ? 'border-r' : '',
                                                index < 4 ? 'border-b' : '',
                                            ].join(' ')}
                                        >
                                            <p className="text-[9px] font-black uppercase text-[#71849A]">
                                                {label}
                                            </p>

                                            <p className="mt-1 text-[12px] font-bold text-[#17283D]">
                                                {value}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="mt-10 text-[11px] leading-7 text-[#374A60]">
                                <p>
                                    This is to certify that the above-mentioned student is
                                    officially enrolled with the University and the information
                                    contained in this document has been generated from the
                                    approved academic record.
                                </p>

                                <p className="mt-5">
                                    This document has been generated through the University
                                    Document Requisition System and is subject to verification
                                    by the designated authority.
                                </p>
                            </div>

                            <div className="mt-10">
                                <table className="w-full border-collapse border border-[#D9E1EA]">
                                    <thead>
                                        <tr className="bg-[#F6F8FB]">
                                            <th className="border border-[#D9E1EA] p-2 text-left text-[9px] font-black uppercase text-[#536A84]">
                                                Code
                                            </th>
                                            <th className="border border-[#D9E1EA] p-2 text-left text-[9px] font-black uppercase text-[#536A84]">
                                                Course / Academic Record
                                            </th>
                                            <th className="border border-[#D9E1EA] p-2 text-center text-[9px] font-black uppercase text-[#536A84]">
                                                Grade
                                            </th>
                                            <th className="border border-[#D9E1EA] p-2 text-center text-[9px] font-black uppercase text-[#536A84]">
                                                Credit
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {[
                                            ['CSE-301', 'Software Engineering', 'A', '3.0'],
                                            ['CSE-305', 'Database Systems', 'A-', '3.0'],
                                            ['CSE-307', 'Operating Systems', 'B+', '3.0'],
                                            ['CSE-309', 'Web Application Development', 'A', '3.0'],
                                        ].map((row) => (
                                            <tr key={row[0]}>
                                                {row.map((cell, index) => (
                                                    <td
                                                        key={`${row[0]}-${cell}`}
                                                        className={`border border-[#D9E1EA] p-2 text-[10px] text-[#374A60] ${index > 1 ? 'text-center' : ''
                                                            }`}
                                                    >
                                                        {cell}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="mt-24 flex justify-between items-end">
                                <div>
                                    <div className="w-36 border-t border-[#71849A]" />
                                    <p className="mt-2 text-[9px] font-bold text-[#536A84]">
                                        Authorized Officer
                                    </p>
                                </div>

                                <div className="text-right">
                                    <div className="w-36 border-t border-[#71849A]" />
                                    <p className="mt-2 text-[9px] font-bold text-[#536A84]">
                                        Controller of Examinations
                                    </p>
                                </div>
                            </div>

                            <div className="mt-12 text-center">
                                <p className="text-[8px] text-[#9AA8B7]">
                                    Generated electronically through OneDesk
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Confirm */}
                    <div className="px-6 py-5 bg-[#FBFCFE] border-t border-[#E8EEF5]">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <FileCheck2
                                    size={18}
                                    className="mt-0.5 text-[#2D68C4]"
                                />

                                <div>
                                    <p className="text-[12px] font-black text-[#132238]">
                                        Ready to generate this document?
                                    </p>

                                    <p className="mt-1 text-[11px] text-[#71849A]">
                                        Confirming will mark the document as generated and move it
                                        to the verification stage.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={goBack}
                                    className="h-9 px-4 rounded-lg border border-[#D7E2F1] bg-white text-[#536A84] text-[10.5px] font-extrabold hover:border-[#2D68C4] hover:text-[#2D68C4]"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={confirmGeneration}
                                    className="h-9 px-4 rounded-lg border border-[#2D68C4] bg-[#2D68C4] text-white inline-flex items-center gap-1.5 text-[10.5px] font-extrabold hover:bg-[#255BAE]"
                                >
                                    <CheckCircle2 size={14} />
                                    Confirm Generation
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </StaffLayout>
    )
}