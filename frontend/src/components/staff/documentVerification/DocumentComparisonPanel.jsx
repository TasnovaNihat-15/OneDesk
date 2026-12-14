import { CheckCircle2 } from 'lucide-react'

const fieldLabels = {
    name: 'Student Name',
    studentId: 'Student ID',
    documentType: 'Document Type',
    session: 'Academic Session',
}

export default function DocumentComparisonPanel({ comparison }) {
    const fields = Object.keys(comparison.official)

    return (
        <section className="rounded-2xl border border-[#E2EAF5] bg-white p-5 sm:p-6">
            <h2 className="text-lg font-black text-ink">Record Comparison</h2>
            <p className="mt-1 text-sm text-muted">
                Compare the official record against the generated document before approving.
            </p>

            <div className="mt-5 rounded-xl border border-[#E2EAF5] overflow-hidden">
                <div className="grid grid-cols-[1fr_1fr_1fr] bg-[#F8FAFD] border-b border-[#E2EAF5] px-4 py-3">
                    <p className="text-[11px] font-black uppercase tracking-wide text-muted">Field</p>
                    <p className="text-[11px] font-black uppercase tracking-wide text-muted">Official Record</p>
                    <p className="text-[11px] font-black uppercase tracking-wide text-muted">Generated PDF</p>
                </div>

                {fields.map((field) => {
                    const officialValue = comparison.official[field]
                    const generatedValue = comparison.generated[field]
                    const matches = officialValue === generatedValue

                    return (
                        <div
                            key={field}
                            className="grid grid-cols-[1fr_1fr_1fr] items-center px-4 py-3 border-b border-[#EDF1F6] last:border-b-0"
                        >
                            <p className="text-sm font-bold text-ink">{fieldLabels[field] || field}</p>
                            <p className="text-sm text-[#536A84]">{officialValue}</p>
                            <div className="flex items-center gap-2">
                                <p className="text-sm text-[#536A84]">{generatedValue}</p>
                                {matches && <CheckCircle2 size={16} className="text-[#257A45]" />}
                            </div>
                        </div>
                    )
                })}
            </div>
        </section>
    )
}