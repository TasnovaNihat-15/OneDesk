import { Search } from 'lucide-react'
import StatusFilterDropdown from './StatusFilterDropdown.jsx'

export default function AdminSearchFilterBar({
    query,
    onQueryChange,
    searchPlaceholder = 'Search by request ID, student name or ID',
    filterValue,
    onFilterChange,
    filterOptions,
}) {
    return (
        <div className="rounded-2xl border border-[#E2EAF5] bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="relative w-full md:max-w-[420px]">
                    <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B99AA]" />
                    <input
                        value={query}
                        onChange={(event) => onQueryChange(event.target.value)}
                        placeholder={searchPlaceholder}
                        className="h-11 w-full rounded-xl border border-[#DDE6F3] bg-white pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                    />
                </div>

                {filterOptions?.length > 0 && (
                    <StatusFilterDropdown
                        value={filterValue}
                        onChange={onFilterChange}
                        options={filterOptions}
                    />
                )}
            </div>
        </div>
    )
}