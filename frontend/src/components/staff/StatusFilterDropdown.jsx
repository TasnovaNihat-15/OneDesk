import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export default function StatusFilterDropdown({ value, onChange, options, className = '' }) {
    const [open, setOpen] = useState(false)
    const rootRef = useRef(null)

    useEffect(() => {
        function handleClickOutside(event) {
            if (rootRef.current && !rootRef.current.contains(event.target)) {
                setOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const selected = options.find((option) => option.value === value) || options[0]

    return (
        <div ref={rootRef} className={`relative w-full sm:w-[220px] ${className}`}>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="flex h-11 w-full items-center justify-between rounded-xl border border-[#DDE6F3] bg-white px-3.5 text-sm font-bold text-ink outline-none transition-colors hover:border-primary/50 focus:border-primary focus:ring-4 focus:ring-primary/10"
            >
                <span>{selected?.label}</span>
                <ChevronDown
                    size={16}
                    className={`text-[#8B99AA] transition-transform ${open ? 'rotate-180' : ''}`}
                />
            </button>

            {open && (
                <div className="absolute right-0 z-20 mt-2 w-full min-w-[200px] overflow-hidden rounded-xl border border-[#E2EAF5] bg-white py-1.5 shadow-lg">
                    {options.map((option) => {
                        const isSelected = option.value === value
                        return (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                    onChange(option.value)
                                    setOpen(false)
                                }}
                                className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm font-bold transition-colors ${isSelected ? 'bg-primary/8 text-primary' : 'text-ink hover:bg-[#F7F9FC]'
                                    }`}
                            >
                                {option.label}
                                {isSelected && <Check size={15} />}
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}