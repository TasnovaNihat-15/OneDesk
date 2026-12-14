const styles = {
    'Ready for Collection': 'bg-[#FFF4D8] text-[#996600] border-[#F4D88E]',
    Collected: 'bg-[#EAF8EF] text-[#257A45] border-[#BFE7CD]',
}

export default function DocumentDeliveryStatusBadge({ status }) {
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${styles[status] || 'bg-[#F2F4F8] text-[#5D6673] border-[#DDE2E9]'
                }`}
        >
            {status}
        </span>
    )
}