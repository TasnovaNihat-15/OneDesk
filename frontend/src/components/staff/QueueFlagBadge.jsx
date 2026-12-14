const FLAGS = {
    RETURNED: { text: 'Returned', cls: 'bg-[#FFF8EA] text-[#8A6416] border-[#F0D9A8]' },
    RESUBMITTED: { text: 'Resubmitted', cls: 'bg-[#EEF4FF] text-[#2D68C4] border-[#C8D9F5]' },
    RE_REVIEW: { text: 'Re-review', cls: 'bg-[#F2F4F8] text-[#5D6673] border-[#DDE2E9]' },
    AWAITING_STUDENT: { text: 'Awaiting student', cls: 'bg-[#FFF0F0] text-[#B13A3A] border-[#F3C6C6]' },
}

export default function QueueFlagBadge({ flag }) {
    const f = FLAGS[flag]
    if (!f) return null
    return (
        <span className={`ml-2 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${f.cls}`}>
            {f.text}
        </span>
    )
}