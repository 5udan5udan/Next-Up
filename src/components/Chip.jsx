export default function Chip({label, isActive, onClick, variant = 'default'}) {
    return (
        <button
            type="button"
            className={`chip chip-${variant} ${isActive ? 'is-active' : ''}`}
            aria-pressed={isActive}
            onClick={onClick}
        >
            {label}
        </button>
    )
}