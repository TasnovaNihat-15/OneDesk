const styles = {
    Pending: 'bg-[#FFF4D8] text-[#996600] border-[#F4D88E]',
    Approved: 'bg-[#EAF8EF] text-[#257A45] border-[#BFE7CD]',
    Rejected: 'bg-[#FDE8E8] text-[#B42318] border-[#F5B5B5]',
    'Correction Requested': 'bg-[#FCEFE3] text-[#B45309] border-[#F3CDA0]',
}

export default function ApplicationVerificationStatusBadge({ status }) {
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${styles[status] || 'bg-[#F2F4F8] text-[#5D6673] border-[#DDE2E9]'
                }`}
        >
            {status}
        </span>
    )
}