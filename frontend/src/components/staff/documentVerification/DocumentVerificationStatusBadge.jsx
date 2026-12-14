const styles = {
    Pending: 'bg-[#FFF4D8] text-[#996600] border-[#F4D88E]',
    Completed: 'bg-[#EAF8EF] text-[#257A45] border-[#BFE7CD]',
    Rejected: 'bg-[#FFF0F0] text-[#B13A3A] border-[#F3C6C6]',
    'Sent Back': 'bg-[#F2F4F8] text-[#5D6673] border-[#DDE2E9]',
    'Edit Requested': 'bg-[#EEF4FF] text-[#2D68C4] border-[#C8D9F5]',
}

const labels = {
    Pending: 'Pending',
    Completed: 'Approved',
    Rejected: 'Rejected',
    'Sent Back': 'Sent Back',
    'Edit Requested': 'Correction Requested',
}

export default function DocumentVerificationStatusBadge({ status }) {
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${styles[status] || 'bg-[#F2F4F8] text-[#5D6673] border-[#DDE2E9]'
                }`}
        >
            {labels[status] || status}
        </span>
    )
}