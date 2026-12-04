import Chip from './Chip'

const FILTERS = [
    {value: 'all', label: 'All'},
    {value: 'outdoor', label: 'Outdoor'},
    {value: 'indoor', label: 'Indoor'},
]

export default function FilterChips({filter, counts, onFilterChange}) {
    return (
        <div className="filter-chips" role="group" aria-label="Filter courts">
            {FILTERS.map((option) =>(
                <Chip
                    key={option.value}
                    label={`${option.label} (${counts[option.value]})`}
                    variant={option.value}
                    isActive={filter === option.value}
                    onClick={() => onFilterChange(option.value)}
                />
            ))}
        </div>
    )
}