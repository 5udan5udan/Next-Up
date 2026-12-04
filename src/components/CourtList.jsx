import CourtCard from './CourtCard'

export default function CourtList({courts, weather, selectedId, onSelect}) {
    if (courts.length === 0) {
        return <p className="court-list-empty">No courts found nearby. Try another location.</p>
    }

    return (
        <section className="court-list">
            <h2>{courts.length} courts nearby</h2>
            <ul>
                {courts.map((court) => (
                    <CourtCard
                    key={court.id}
                    court={court}
                    weather={weather}
                    isSelected={court.id === selectedId}
                    onSelect={onSelect}
                />
                ))}
            </ul>
        </section>
    )
}